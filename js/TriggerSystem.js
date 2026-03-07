// TriggerSystem.js - Handles collision triggers from GLB model
// Objects named Trigger_* in the model become action triggers

export class TriggerSystem {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this.triggers = new Map(); // trigger name -> { mesh, config, activated }
    this.playerPosition = null;
    this.callbacks = {};
    this.triggerRadius = 2; // Default trigger radius
  }

  // Set callback functions for trigger actions
  setCallbacks(callbacks) {
    this.callbacks = {
      onCameraFlip: callbacks.onCameraFlip || (() => {}),
      onCameraFlip2: callbacks.onCameraFlip2 || (() => {}),
      onPlaySound: callbacks.onPlaySound || (() => {}),
      onStopSound: callbacks.onStopSound || (() => {}),
      onShowSubtitle: callbacks.onShowSubtitle || (() => {}),
      onHideSubtitle: callbacks.onHideSubtitle || (() => {}),
      onTeleport: callbacks.onTeleport || (() => {}),
      onStartMusic: callbacks.onStartMusic || (() => {}),
      onStopMusic: callbacks.onStopMusic || (() => {}),
      onShowModal: callbacks.onShowModal || (() => {}),
      onCustomAction: callbacks.onCustomAction || (() => {}),
      ...callbacks
    };
  }

  // Scan the scene for trigger objects and register them
  scanForTriggers(glbScene) {
    const triggerConfig = this.config?.triggers || {};
    
    glbScene.traverse((child) => {
      // Match objects named Trigger_* or trigger_*
      if (child.name && child.name.toLowerCase().startsWith('trigger_')) {
        const triggerName = child.name;
        const triggerSettings = triggerConfig[triggerName] || {};
        
        // Get position from the mesh
        const position = child.position.clone();
        if (child.parent) {
          child.parent.localToWorld(position);
        }
        
        // Get radius from config or use mesh bounding box
        let radius = triggerSettings.radius || this.triggerRadius;
        if (child.geometry) {
          child.geometry.computeBoundingSphere();
          if (child.geometry.boundingSphere) {
            radius = Math.max(radius, child.geometry.boundingSphere.radius);
          }
        }
        
        this.triggers.set(triggerName, {
          mesh: child,
          position: position,
          radius: radius,
          config: triggerSettings,
          activated: false,
          cooldown: 0
        });
        
        // Hide trigger mesh (it's just for positioning)
        if (triggerSettings.visible === false || triggerSettings.visible === undefined) {
          child.visible = false;
        }
        
      }
    });
    
  }

  // Update player position and check triggers
  update(playerPosition, deltaTime = 0.016) {
    this.playerPosition = playerPosition;
    
    this.triggers.forEach((trigger, name) => {
      // Update cooldown
      if (trigger.cooldown > 0) {
        trigger.cooldown -= deltaTime;
        return;
      }
      
      // Check distance to trigger
      const distance = playerPosition.distanceTo(trigger.position);
      const isInRange = distance < trigger.radius;
      
      // Trigger enter
      if (isInRange && !trigger.activated) {
        trigger.activated = true;
        this.onTriggerEnter(name, trigger);
      }
      // Trigger exit
      else if (!isInRange && trigger.activated) {
        trigger.activated = false;
        this.onTriggerExit(name, trigger);
      }
    });
  }

  // Called when player enters a trigger zone
  onTriggerEnter(name, trigger) {
    const config = trigger.config;
    const action = config.action;
    
    
    // Set cooldown to prevent rapid re-triggering
    trigger.cooldown = config.cooldown || 0.5;
    
    switch (action) {
      case 'cameraFlip':
        this.callbacks.onCameraFlip();
        break;
        
      case 'cameraFlip2':
        this.callbacks.onCameraFlip2();
        break;
        
      case 'playSound':
        if (config.sound) {
          this.callbacks.onPlaySound(config.sound);
        }
        break;
        
      case 'stopSound':
        if (config.sound) {
          this.callbacks.onStopSound(config.sound);
        }
        break;
        
      case 'showSubtitle':
        if (config.subtitle) {
          this.callbacks.onShowSubtitle(config.subtitle);
        }
        break;
        
      case 'hideSubtitle':
        this.callbacks.onHideSubtitle();
        break;
        
      case 'teleport':
        if (config.destination) {
          this.callbacks.onTeleport(config.destination);
        }
        break;
        
      case 'startMusic':
        if (config.music) {
          this.callbacks.onStartMusic(config.music);
        }
        break;
        
      case 'stopMusic':
        this.callbacks.onStopMusic();
        break;
        
      case 'showModal':
        if (config.modal) {
          this.callbacks.onShowModal(config.modal);
        }
        break;
        
      case 'sequence':
        // Execute multiple actions in sequence
        if (config.actions && Array.isArray(config.actions)) {
          config.actions.forEach((actionConfig, index) => {
            setTimeout(() => {
              this.executeAction(actionConfig);
            }, (actionConfig.delay || 0) * 1000);
          });
        }
        break;
        
      case 'custom':
        this.callbacks.onCustomAction(name, config);
        break;
        
      default:
    }
    
    // Execute onEnter callback if defined
    if (config.onEnter) {
      this.executeAction(config.onEnter);
    }
  }

  // Called when player exits a trigger zone
  onTriggerExit(name, trigger) {
    const config = trigger.config;
    
    
    // Execute onExit callback if defined
    if (config.onExit) {
      this.executeAction(config.onExit);
    }
    
    // Auto-hide subtitle when leaving
    if (config.action === 'showSubtitle' && config.autoHide !== false) {
      this.callbacks.onHideSubtitle();
    }
  }

  // Execute a single action config
  executeAction(actionConfig) {
    if (!actionConfig) return;
    
    const action = actionConfig.action || actionConfig;
    
    switch (action) {
      case 'cameraFlip':
        this.callbacks.onCameraFlip();
        break;
      case 'cameraFlip2':
        this.callbacks.onCameraFlip2();
        break;
      case 'playSound':
        if (actionConfig.sound) this.callbacks.onPlaySound(actionConfig.sound);
        break;
      case 'stopSound':
        if (actionConfig.sound) this.callbacks.onStopSound(actionConfig.sound);
        break;
      case 'showSubtitle':
        if (actionConfig.subtitle) this.callbacks.onShowSubtitle(actionConfig.subtitle);
        break;
      case 'hideSubtitle':
        this.callbacks.onHideSubtitle();
        break;
      default:
        this.callbacks.onCustomAction(action, actionConfig);
    }
  }

  // Get trigger by name
  getTrigger(name) {
    return this.triggers.get(name);
  }

  // Check if a specific trigger is activated
  isTriggerActive(name) {
    const trigger = this.triggers.get(name);
    return trigger ? trigger.activated : false;
  }

  // Manually activate a trigger
  activateTrigger(name) {
    const trigger = this.triggers.get(name);
    if (trigger && !trigger.activated) {
      trigger.activated = true;
      this.onTriggerEnter(name, trigger);
    }
  }

  // Get all trigger names
  getTriggerNames() {
    return Array.from(this.triggers.keys());
  }
}
