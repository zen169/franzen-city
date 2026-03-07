// InteractiveSystem.js - Handles interactive objects from GLB model
// Generic naming: int_item_*, int_animal_*, int_secret_*, etc.

export class InteractiveSystem {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this.interactives = new Map(); // object name -> { mesh, config, type }
    this.hoveredObject = null;
    this.callbacks = {};
    this.interactionRadius = 3; // Default interaction radius
    this.enabled = true;
  }

  // Set callback functions for interactive actions
  setCallbacks(callbacks) {
    this.callbacks = {
      onShowNote: callbacks.onShowNote || ((noteId) => {}),
      onShowPhone: callbacks.onShowPhone || ((phoneId) => {}),
      onPlayTape: callbacks.onPlayTape || ((tapeId) => {}),
      onCollectSecret: callbacks.onCollectSecret || ((secretId) => {}),
      onToggleSwitch: callbacks.onToggleSwitch || ((switchId, state) => {}),
      onRingBell: callbacks.onRingBell || ((bellId) => {}),
      onInteract: callbacks.onInteract || ((objectId, config) => {}),
      onInteractAnimal: callbacks.onInteractAnimal || ((animalId, config) => {}),
      onPlaySound: callbacks.onPlaySound || ((sound) => {}),
      onShowSubtitle: callbacks.onShowSubtitle || ((text) => {}),
      onHideSubtitle: callbacks.onHideSubtitle || (() => {}),
      onShowModal: callbacks.onShowModal || ((modalId) => {}),
      onCustomAction: callbacks.onCustomAction || ((action, config) => {}),
      ...callbacks
    };
  }

  // Scan the scene for interactive objects
  scanForInteractives(glbScene) {
    const interactiveConfig = this.config?.interactives || {};
    
    glbScene.traverse((child) => {
      if (!child.name) return;
      
      const nameLower = child.name.toLowerCase();
      
      // Match generic patterns: int_*, interactive_*
      if (nameLower.startsWith('int_') || nameLower.startsWith('interactive_')) {
        this.registerInteractive(child, interactiveConfig);
      }
    });
    
  }

  registerInteractive(mesh, config) {
    const name = mesh.name;
    
    // Determine the type of interactive based on name pattern
    const type = this.determineType(name);
    
    // Get config for this object (by full name or by type)
    const objectConfig = config[name] || config[type] || this.getDefaultConfig(type);
    
    // Get position from the mesh
    const position = mesh.position.clone();
    if (mesh.parent) {
      mesh.parent.localToWorld(position);
    }
    
    // Get radius
    let radius = objectConfig.radius || this.interactionRadius;
    if (mesh.geometry) {
      mesh.geometry.computeBoundingSphere();
      if (mesh.geometry.boundingSphere) {
        radius = Math.max(radius, mesh.geometry.boundingSphere.radius * 2);
      }
    }
    
    this.interactives.set(name, {
      mesh: mesh,
      position: position,
      radius: radius,
      type: type,
      config: objectConfig,
      inRange: false,
      state: objectConfig.defaultState || 'off'
    });
    
  }

  // Determine interactive type from name
  // Generic naming: int_item_1, int_animal_1, int_note_1, int_secret_1, etc.
  determineType(name) {
    const nameLower = name.toLowerCase();
    
    // Remove prefix
    const withoutPrefix = nameLower.replace(/^int_/, '').replace(/^interactive_/, '');
    
    // Check for type keywords
    if (withoutPrefix.startsWith('note_') || withoutPrefix.startsWith('note')) return 'note';
    if (withoutPrefix.startsWith('phone_') || withoutPrefix.startsWith('phone')) return 'phone';
    if (withoutPrefix.startsWith('tape_') || withoutPrefix.startsWith('tape')) return 'tape';
    if (withoutPrefix.startsWith('secret_') || withoutPrefix.startsWith('secret')) return 'secret';
    if (withoutPrefix.startsWith('switch_') || withoutPrefix.startsWith('switch')) return 'switch';
    if (withoutPrefix.startsWith('bell_') || withoutPrefix.startsWith('bell')) return 'bell';
    if (withoutPrefix.startsWith('register_') || withoutPrefix.startsWith('register')) return 'register';
    if (withoutPrefix.startsWith('speaker_') || withoutPrefix.startsWith('speaker')) return 'speaker';
    if (withoutPrefix.startsWith('door_') || withoutPrefix.startsWith('door')) return 'door';
    if (withoutPrefix.startsWith('animal_') || withoutPrefix.startsWith('animal')) return 'animal';
    if (withoutPrefix.startsWith('item_') || withoutPrefix.startsWith('item')) return 'item';
    if (withoutPrefix.startsWith('object_') || withoutPrefix.startsWith('object')) return 'object';
    
    // Default to generic item
    return 'item';
  }

  // Get default config based on type
  getDefaultConfig(type) {
    const defaults = {
      note: { action: 'showNote', sound: 'paperSFX' },
      phone: { action: 'showPhone', sound: 'phoneSFX' },
      tape: { action: 'playTape', sound: 'tapeSFX' },
      secret: { action: 'collectSecret', sound: 'magicSFX' },
      switch: { action: 'toggleSwitch', sound: 'clickSFX' },
      bell: { action: 'ringBell', sound: 'bellSFX' },
      register: { action: 'ringBell', sound: 'registerSFX' },
      speaker: { action: 'interact', sound: 'clickSFX' },
      door: { action: 'interact', sound: 'doorSFX' },
      animal: { action: 'interactAnimal', sound: 'animalSFX' },
      item: { action: 'interact', sound: 'clickSFX' },
      object: { action: 'interact', sound: 'clickSFX' }
    };
    
    return defaults[type] || { action: 'interact', sound: 'clickSFX' };
  }

  // Update proximity detection
  update(playerPosition) {
    if (!this.enabled) return [];
    
    const inRangeObjects = [];
    
    this.interactives.forEach((interactive, name) => {
      const distance = playerPosition.distanceTo(interactive.position);
      const wasInRange = interactive.inRange;
      interactive.inRange = distance < interactive.radius;
      
      if (interactive.inRange) {
        inRangeObjects.push({ name, ...interactive });
      }
      
      // Optional: auto-highlight when in range
      if (interactive.inRange && !wasInRange && interactive.config.highlightOnApproach) {
        this.highlightObject(interactive.mesh);
      } else if (!interactive.inRange && wasInRange) {
        this.unhighlightObject(interactive.mesh);
      }
    });
    
    return inRangeObjects;
  }

  // Called when player interacts with an object
  interact(objectName, context = {}) {
    const interactive = this.interactives.get(objectName);
    if (!interactive) {
      return false;
    }
    
    if (!interactive.inRange && !context.forceInteract) {
      return false;
    }
    
    const config = interactive.config;
    const type = interactive.type;
    
    
    // Play interaction sound
    if (config.sound) {
      this.callbacks.onPlaySound(config.sound);
    }
    
    // Execute action based on type
    switch (config.action || type) {
      case 'showNote':
      case 'note':
        this.callbacks.onShowNote(objectName);
        break;
        
      case 'showPhone':
      case 'phone':
        this.callbacks.onShowPhone(objectName);
        break;
        
      case 'playTape':
      case 'tape':
        this.callbacks.onPlayTape(objectName);
        break;
        
      case 'collectSecret':
      case 'secret':
        this.callbacks.onCollectSecret(objectName);
        break;
        
      case 'toggleSwitch':
      case 'switch':
        interactive.state = interactive.state === 'on' ? 'off' : 'on';
        this.callbacks.onToggleSwitch(objectName, interactive.state);
        break;
        
      case 'ringBell':
      case 'bell':
        this.callbacks.onRingBell(objectName);
        break;
        
      case 'interactAnimal':
      case 'animal':
        this.callbacks.onInteractAnimal(objectName, config);
        break;
        
      case 'showModal':
        this.callbacks.onShowModal(config.modal || objectName);
        break;
        
      case 'showSubtitle':
        this.callbacks.onShowSubtitle(config.subtitle);
        if (config.subtitleDuration) {
          setTimeout(() => this.callbacks.onHideSubtitle(), config.subtitleDuration);
        }
        break;
        
      case 'custom':
        this.callbacks.onCustomAction(config.customAction, config);
        break;
        
      default:
        this.callbacks.onInteract(objectName, config);
    }
    
    return true;
  }

  // Highlight object (visual feedback)
  highlightObject(mesh) {
    if (mesh.userData.originalEmissive === undefined && mesh.material) {
      mesh.userData.originalEmissive = mesh.material.emissive?.clone();
      if (mesh.material.emissive) {
        mesh.material.emissive.setHex(0x333333);
      }
    }
  }

  // Remove highlight
  unhighlightObject(mesh) {
    if (mesh.userData.originalEmissive && mesh.material?.emissive) {
      mesh.material.emissive.copy(mesh.userData.originalEmissive);
      delete mesh.userData.originalEmissive;
    }
  }

  // Get interactive by name
  getInteractive(name) {
    return this.interactives.get(name);
  }

  // Check if object is in range
  isInRange(name) {
    const interactive = this.interactives.get(name);
    return interactive ? interactive.inRange : false;
  }

  // Get all objects currently in range
  getObjectsInRange() {
    const inRange = [];
    this.interactives.forEach((interactive, name) => {
      if (interactive.inRange) {
        inRange.push({ name, ...interactive });
      }
    });
    return inRange;
  }

  // Get all interactive names
  getInteractiveNames() {
    return Array.from(this.interactives.keys());
  }

  // Get all interactives by type
  getInteractivesByType(type) {
    const result = [];
    this.interactives.forEach((interactive, name) => {
      if (interactive.type === type) {
        result.push({ name, ...interactive });
      }
    });
    return result;
  }

  // Enable/disable the system
  setEnabled(enabled) {
    this.enabled = enabled;
  }

  // Clear all interactives (when switching scenes)
  clear() {
    this.interactives.clear();
  }
}
