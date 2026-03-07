// BuildingSystem.js - Handles building entry/exit from GLB model
// Objects named enter_building_*, exit_building_* in the model become building portals
// Now supports loading separate GLB models for each building

export class BuildingSystem {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this.buildings = new Map(); // building id -> { enter, exit, config }
    this.entrances = new Map(); // entrance name -> building config
    this.exits = new Map(); // exit name -> building config
    this.playerPosition = null;
    this.callbacks = {};
    this.triggerRadius = 2; // Default trigger radius for building portals
    this.currentBuilding = null; // Track which building player is in
    this.sceneManager = null; // Reference to SceneManager for model switching
    this.isTransitioning = false; // Prevent multiple transitions
  }

  // Set the SceneManager for model loading
  setSceneManager(sceneManager) {
    this.sceneManager = sceneManager;
  }

  // Set callback functions for building actions
  setCallbacks(callbacks) {
    this.callbacks = {
      onEnterBuilding: callbacks.onEnterBuilding || ((building) => {}),
      onExitBuilding: callbacks.onExitBuilding || ((building) => {}),
      onBuildingLoaded: callbacks.onBuildingLoaded || ((building, glb) => {}),
      onMainLoaded: callbacks.onMainLoaded || ((glb) => {}),
      onPlaySound: callbacks.onPlaySound || ((sound) => {}),
      onStartMusic: callbacks.onStartMusic || ((music) => {}),
      onStopMusic: callbacks.onStopMusic || (() => {}),
      onShowSubtitle: callbacks.onShowSubtitle || ((text) => {}),
      onHideSubtitle: callbacks.onHideSubtitle || (() => {}),
      onCameraFlip: callbacks.onCameraFlip || (() => {}),
      onCameraFlip2: callbacks.onCameraFlip2 || (() => {}),
      onTeleport: callbacks.onTeleport || ((pos) => {}),
      onShowLoading: callbacks.onShowLoading || (() => {}),
      onHideLoading: callbacks.onHideLoading || (() => {}),
      ...callbacks
    };
  }

  // Scan the scene for building entry/exit objects
  scanForBuildings(glbScene) {
    const buildingConfig = this.config?.buildings || {};
    const locationConfig = this.config?.locations || {};
    
    // Map legacy names to building numbers
    const legacyNameMap = {
      'enter_mixue': '1',
      'exit_mixue': '1',
      'enter_chatime': '2',
      'exit_chatime': '2',
      'enter_mcdo': '3',
      'exit_mcdo': '3',
      'enter_mcdonalds': '3',
      'exit_mcdonalds': '3',
      'enter_building_4': '4',
      'exit_building_4': '4'
    };
    
    glbScene.traverse((child) => {
      if (!child.name) return;
      
      const nameLower = child.name.toLowerCase();
      
      // Match enter_building_* pattern (e.g., enter_building_1, enter_building_2)
      if (nameLower.startsWith('enter_building_')) {
        this.registerEntrance(child, buildingConfig);
      }
      // Match legacy enter_* patterns (enter_mixue, enter_chatime, etc.)
      else if (legacyNameMap[nameLower] && nameLower.startsWith('enter_')) {
        // Temporarily rename for registration, then restore
        const originalName = child.name;
        const buildingNum = legacyNameMap[nameLower];
        child.userData.legacyName = originalName;
        child.userData.buildingId = buildingNum;
        this.registerEntranceLegacy(child, buildingConfig, buildingNum);
      }
      // Match exit_building_* pattern
      else if (nameLower.startsWith('exit_building_')) {
        this.registerExit(child, buildingConfig);
      }
      // Match legacy exit_* patterns
      else if (legacyNameMap[nameLower] && nameLower.startsWith('exit_')) {
        const buildingNum = legacyNameMap[nameLower];
        child.userData.legacyName = child.name;
        child.userData.buildingId = buildingNum;
        this.registerExitLegacy(child, buildingConfig, buildingNum);
      }
    });
    
  }
  
  // Register entrance with legacy naming
  registerEntranceLegacy(mesh, buildingConfig, buildingId) {
    const name = mesh.name;
    const position = mesh.position.clone();
    if (mesh.parent) {
      mesh.parent.localToWorld(position);
    }
    
    const config = buildingConfig[`building_${buildingId}`] || {};
    let radius = config.radius || this.triggerRadius;
    if (mesh.geometry) {
      mesh.geometry.computeBoundingSphere();
      if (mesh.geometry.boundingSphere) {
        radius = Math.max(radius, mesh.geometry.boundingSphere.radius);
      }
    }
    
    this.entrances.set(name, {
      mesh: mesh,
      position: position,
      radius: radius,
      buildingId: buildingId,
      config: config,
      activated: false,
      cooldown: 0
    });
    
    if (config.visible !== true) {
      mesh.visible = false;
    }
    
  }
  
  // Register exit with legacy naming
  registerExitLegacy(mesh, buildingConfig, buildingId, isBuildingExit = false) {
    const name = mesh.name;
    const position = mesh.position.clone();
    if (mesh.parent) {
      mesh.parent.localToWorld(position);
    }
    
    const config = buildingConfig[`building_${buildingId}`] || {};
    let radius = config.exitRadius || this.triggerRadius;
    
    this.exits.set(name, {
      mesh: mesh,
      position: position,
      radius: radius,
      buildingId: buildingId,
      config: config,
      activated: false,
      cooldown: 0,
      isBuildingExit: isBuildingExit
    });
    
    if (config.visible !== true) {
      mesh.visible = false;
    }
    
  }

  // Re-scan for exits in a building model (called after loading building GLB)
  scanBuildingForExits(glbScene, buildingId) {
    const buildingConfig = this.config?.buildings || {};
    
    glbScene.traverse((child) => {
      if (!child.name) return;
      
      const nameLower = child.name.toLowerCase();
      
      // Match exit_building_* pattern inside the building
      if (nameLower.startsWith('exit_building_')) {
        this.registerExit(child, buildingConfig, true);
      }
    });
    
  }

  registerEntrance(mesh, buildingConfig) {
    const name = mesh.name;
    
    // Extract building identifier (e.g., "1" from "enter_building_1")
    let buildingId = name.replace(/^enter_building_/i, '');
    
    // Get position from the mesh
    const position = mesh.position.clone();
    if (mesh.parent) {
      mesh.parent.localToWorld(position);
    }
    
    // Get config from buildings section
    const config = buildingConfig[`building_${buildingId}`] || buildingConfig[name] || {};
    
    // Get radius from config or mesh bounding box
    let radius = config.radius || this.triggerRadius;
    if (mesh.geometry) {
      mesh.geometry.computeBoundingSphere();
      if (mesh.geometry.boundingSphere) {
        radius = Math.max(radius, mesh.geometry.boundingSphere.radius);
      }
    }
    
    this.entrances.set(name, {
      mesh: mesh,
      position: position,
      radius: radius,
      buildingId: buildingId,
      config: config,
      activated: false,
      cooldown: 0
    });
    
    // Hide the entrance trigger mesh
    if (config.visible !== true) {
      mesh.visible = false;
    }
    
  }

  registerExit(mesh, buildingConfig, isBuildingExit = false) {
    const name = mesh.name;
    
    // Extract building identifier
    let buildingId = name.replace(/^exit_building_/i, '');
    
    // Get position from the mesh
    const position = mesh.position.clone();
    if (mesh.parent) {
      mesh.parent.localToWorld(position);
    }
    
    // Get config
    const config = buildingConfig[`building_${buildingId}`] || buildingConfig[name] || {};
    
    // Get radius
    let radius = config.exitRadius || config.radius || this.triggerRadius;
    if (mesh.geometry) {
      mesh.geometry.computeBoundingSphere();
      if (mesh.geometry.boundingSphere) {
        radius = Math.max(radius, mesh.geometry.boundingSphere.radius);
      }
    }
    
    this.exits.set(name, {
      mesh: mesh,
      position: position,
      radius: radius,
      buildingId: buildingId,
      config: config,
      activated: false,
      cooldown: 0,
      isBuildingExit: isBuildingExit
    });
    
    // Hide the exit trigger mesh
    if (config.visible !== true) {
      mesh.visible = false;
    }
    
  }

  // Update player position and check building portals
  update(playerPosition, deltaTime = 0.016) {
    if (this.isTransitioning) return; // Skip during transitions
    
    this.playerPosition = playerPosition;
    
    // Only check entrances when in main area
    if (!this.currentBuilding) {
      this.entrances.forEach((entrance, name) => {
        if (entrance.cooldown > 0) {
          entrance.cooldown -= deltaTime;
          return;
        }
        
        const distance = playerPosition.distanceTo(entrance.position);
        const isInRange = distance < entrance.radius;
        
        if (isInRange && !entrance.activated) {
          entrance.activated = true;
          this.onEnterBuilding(name, entrance);
        } else if (!isInRange && entrance.activated) {
          entrance.activated = false;
        }
      });
    }
    
    // Only check exits when in a building
    if (this.currentBuilding) {
      this.exits.forEach((exit, name) => {
        if (exit.cooldown > 0) {
          exit.cooldown -= deltaTime;
          return;
        }
        
        // Only check exits for current building
        if (exit.buildingId !== this.currentBuilding) return;
        
        const distance = playerPosition.distanceTo(exit.position);
        const isInRange = distance < exit.radius;
        
        if (isInRange && !exit.activated) {
          exit.activated = true;
          this.onExitBuilding(name, exit);
        } else if (!isInRange && exit.activated) {
          exit.activated = false;
        }
      });
    }
  }

  // Called when player enters a building
  async onEnterBuilding(name, entrance) {
    if (this.isTransitioning) return;
    
    const config = entrance.config;
    const buildingId = entrance.buildingId;
    
    
    entrance.cooldown = config.cooldown || 1.0;
    this.isTransitioning = true;
    
    // Play entrance sound
    if (config.enterSound) {
      this.callbacks.onPlaySound(config.enterSound);
    }
    
    // Show loading if switching models
    if (this.sceneManager && config.model) {
      this.callbacks.onShowLoading();
      
      try {
        // Load the building model
        const result = await this.sceneManager.enterBuilding(buildingId, config);
        
        if (result.success) {
          this.currentBuilding = buildingId;
          
          // Scan the new building for exits
          this.scanBuildingForExits(result.model.scene, buildingId);
          
          // Notify that building is loaded
          this.callbacks.onBuildingLoaded({
            id: buildingId,
            name: config.name || `Building ${buildingId}`,
            config: config
          }, result.model);
          
          // Start building music
          if (config.music) {
            this.callbacks.onStartMusic(config.music);
          }
          
          // Show subtitle
          if (config.subtitle) {
            this.callbacks.onShowSubtitle(config.subtitle);
          }
          
          // Teleport to spawn point in building
          const spawnPos = config.spawnPosition || { x: 0, y: 0, z: 0 };
          this.callbacks.onTeleport(spawnPos);
        }
      } catch (error) {
        console.error(`[BuildingSystem] Failed to load building:`, error);
      }
      
      this.callbacks.onHideLoading();
    } else {
      // Legacy mode: just camera flip, no model switch
      this.currentBuilding = buildingId;
      
      if (config.cameraFlip !== false) {
        this.callbacks.onCameraFlip();
      }
      
      if (config.music) {
        this.callbacks.onStartMusic(config.music);
      }
      
      if (config.subtitle) {
        this.callbacks.onShowSubtitle(config.subtitle);
      }
      
      if (config.teleportTo) {
        this.callbacks.onTeleport(config.teleportTo);
      }
    }
    
    // Call the enter building callback
    this.callbacks.onEnterBuilding({
      id: buildingId,
      name: config.name || `Building ${buildingId}`,
      entrance: name,
      config: config
    });
    
    this.isTransitioning = false;
  }

  // Called when player exits a building
  async onExitBuilding(name, exit) {
    if (this.isTransitioning) return;
    
    const config = exit.config;
    const buildingId = exit.buildingId;
    
    
    exit.cooldown = config.cooldown || 1.0;
    this.isTransitioning = true;
    
    // Play exit sound
    if (config.exitSound) {
      this.callbacks.onPlaySound(config.exitSound);
    }
    
    // Stop building music
    this.callbacks.onStopMusic();
    
    // Hide subtitle
    this.callbacks.onHideSubtitle();
    
    // Switch back to main model
    if (this.sceneManager) {
      this.callbacks.onShowLoading();
      
      try {
        const result = await this.sceneManager.exitBuilding();
        
        if (result.success) {
          this.currentBuilding = null;
          
          // Notify that main area is loaded
          this.callbacks.onMainLoaded(this.sceneManager.mainModel);
          
          // Teleport to exit position in main area
          const exitPos = config.exitPosition || config.mainSpawnPosition;
          if (exitPos) {
            this.callbacks.onTeleport(exitPos);
          }
        }
      } catch (error) {
        console.error(`[BuildingSystem] Failed to exit building:`, error);
      }
      
      this.callbacks.onHideLoading();
    } else {
      // Legacy mode: just camera flip
      this.currentBuilding = null;
      
      if (config.cameraFlip !== false) {
        this.callbacks.onCameraFlip2();
      }
      
      if (config.exitTeleportTo) {
        this.callbacks.onTeleport(config.exitTeleportTo);
      }
    }
    
    // Call the exit building callback
    this.callbacks.onExitBuilding({
      id: buildingId,
      name: config.name || `Building ${buildingId}`,
      exit: name,
      config: config
    });
    
    this.isTransitioning = false;
  }

  // Check if player is in a specific building
  isInBuilding(buildingId) {
    if (buildingId) {
      return this.currentBuilding === buildingId;
    }
    return this.currentBuilding !== null;
  }

  // Get current building
  getCurrentBuilding() {
    return this.currentBuilding;
  }

  // Get entrance by name
  getEntrance(name) {
    return this.entrances.get(name);
  }

  // Get exit by name
  getExit(name) {
    return this.exits.get(name);
  }

  // Get all entrance names
  getEntranceNames() {
    return Array.from(this.entrances.keys());
  }

  // Get all exit names
  getExitNames() {
    return Array.from(this.exits.keys());
  }

  // Clear exits (called when switching scenes)
  clearExits() {
    this.exits.clear();
  }
}

