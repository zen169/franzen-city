// ObjectScanner.js - Scans GLB models for interactive objects using naming convention
// Patterns supported:
//   b{num}_{type}_{index}        -> b1_note_1, b1_phone_1
//   b{num}_{type}_{index}_trigger -> b1_secret_1_trigger (trigger zones)
//   b{num}_{type}                -> b1_exit, b1_collider (no index)
//   building_{num}_wall          -> building_1_wall (xray wall - toggles with X key)
//   building_{num}               -> building_1 (whole building container)
//   main_{type}_{index}          -> main_animal_1, main_trigger_1
//   enter_building_{num}         -> enter_building_1 (entrance triggers)
//
// Special objects:
//   building_X_wall = Visual wall that toggles visibility with X key (xray feature)
//   building_X      = The whole building mesh container
//   bX_collider     = Invisible collision walls/floor for physics
//   main_trigger_X  = Main area triggers (bin, garage, bush, etc. - things that trigger actions)

export class ObjectScanner {
  constructor(config) {
    this.config = config;
    
    // Object categories and their raycast behavior
    this.categories = {
      // Building interior objects (b1_note_1, b1_phone_1, etc.)
      note: { raycast: true, group: 'notes' },
      phone: { raycast: true, group: 'phones' },
      animal: { raycast: true, group: 'animals' },
      item: { raycast: true, group: 'items' },
      character: { raycast: true, group: 'characters' },
      tape: { raycast: true, group: 'tapes' },
      secret: { raycast: true, group: 'secrets' },
      switch: { raycast: true, group: 'switches' },
      screen: { raycast: false, group: 'screens' },
      light: { raycast: false, group: 'lights' },
      exit: { raycast: true, group: 'exits' },
      enter: { raycast: true, group: 'entrances' },
      wall: { raycast: false, group: 'xrayWalls' },  // Xray walls - toggle with X key
      place: { raycast: true, group: 'places' },
      collectible: { raycast: false, group: 'collectibles' },
      pet: { raycast: true, group: 'pets' },
      bike: { raycast: true, group: 'bikes' },
      special: { raycast: true, group: 'specials' },
      collider: { raycast: false, group: 'colliders' },  // Invisible collision walls/floor
      trigger: { raycast: true, group: 'triggers' }  // main_trigger_X (bin, garage, bush, etc.)
    };
    
    // Scanned objects storage
    this.mainObjects = {};
    this.buildingObjects = {}; // { "1": { notes: [], phones: [], ... }, "2": { ... } }
    
    // All raycastable objects (for click detection)
    this.raycastObjects = [];
    
    // All object names for quick lookup
    this.allObjectNames = new Set();
  }

  // Patterns for object name matching
  getBuildingPattern() {
    // Matches: b1_note_1, b2_phone_3, etc. (with index)
    return /^b(\d+)_(\w+)_(\d+)$/i;
  }

  getBuildingTriggerPattern() {
    // Matches: b1_secret_1_trigger, b1_item_2_trigger (trigger suffix)
    return /^b(\d+)_(\w+)_(\d+)_trigger$/i;
  }

  getBuildingNoIndexPattern() {
    // Matches: b1_exit, b1_collider (no index)
    return /^b(\d+)_(\w+)$/i;
  }

  getBuildingXrayWallPattern() {
    // Matches: building_1_wall (xray wall - toggles visibility with X key)
    return /^building_(\d+)_wall$/i;
  }

  getBuildingRootPattern() {
    // Matches: building_1 (whole building mesh container)
    return /^building_(\d+)$/i;
  }

  getMainPattern() {
    // Matches: main_animal_1, main_item_2, etc.
    return /^main_(\w+)_(\d+)$/i;
  }

  getEnterExitPattern() {
    // Matches: enter_building_1, exit_building_2
    return /^(enter|exit)_building_(\d+)$/i;
  }

  // ========== CHARACTER GLB PATTERNS ==========
  // For character_X.glb files (e.g., character_1.glb)
  // Objects: character_1, character_1_dance, character_1_sit, character_1_dance_head
  //          pet_on_character_1, pet_on_character_1_dance, pet_on_characte_1_sit (typo)
  
  getCharacterBasePattern() {
    // Matches: character_1, character_2 (base character with number)
    return /^character_(\d+)$/i;
  }

  getCharacterPosePattern() {
    // Matches: character_1_dance, character_1_sit
    return /^character_(\d+)_(\w+)$/i;
  }

  getCharacterPosePartPattern() {
    // Matches: character_1_dance_head (pose with body part)
    return /^character_(\d+)_(\w+)_(\w+)$/i;
  }

  getPetOnCharacterPattern() {
    // Matches: pet_on_character_1, pet_on_character_1_dance, pet_on_characte_1_sit (handles typo)
    return /^pet_on_characte?r?_(\d+)(?:_(\w+))?$/i;
  }

  // Initialize empty object storage for a building
  initBuildingStorage(buildingNum) {
    if (!this.buildingObjects[buildingNum]) {
      this.buildingObjects[buildingNum] = {};
      for (const [type, info] of Object.entries(this.categories)) {
        this.buildingObjects[buildingNum][info.group] = [];
      }
    }
  }

  // Initialize main area storage
  initMainStorage() {
    for (const [type, info] of Object.entries(this.categories)) {
      if (!this.mainObjects[info.group]) {
        this.mainObjects[info.group] = [];
      }
    }
  }

  // Scan main area GLB for objects
  scanMainModel(glbScene) {
    this.initMainStorage();
    
    const mainPattern = this.getMainPattern();
    const enterExitPattern = this.getEnterExitPattern();
    let count = 0;

    glbScene.traverse((child) => {
      if (!child.name) return;

      // Check main_type_index pattern
      let match = child.name.match(mainPattern);
      if (match) {
        const [, type, index] = match;
        const typeLower = type.toLowerCase();
        
        if (this.categories[typeLower]) {
          const info = this.categories[typeLower];
          this.mainObjects[info.group].push({
            mesh: child,
            name: child.name,
            type: typeLower,
            index: parseInt(index),
            position: child.position.clone()
          });
          
          this.allObjectNames.add(child.name);
          
          if (info.raycast) {
            this.raycastObjects.push(child);
            child.userData.clickName = child.name;
          }
          count++;
        }
        return;
      }

      // Check enter_building_X / exit_building_X pattern
      match = child.name.match(enterExitPattern);
      if (match) {
        const [, action, buildingNum] = match;
        const group = action.toLowerCase() === 'enter' ? 'entrances' : 'exits';
        
        this.mainObjects[group].push({
          mesh: child,
          name: child.name,
          type: action.toLowerCase(),
          buildingNum: buildingNum,
          position: child.position.clone()
        });
        
        this.allObjectNames.add(child.name);
        this.raycastObjects.push(child);
        child.userData.clickName = child.name;
        count++;
      }
    });

    this.logMainObjects();
    return this.mainObjects;
  }

  // Scan building GLB for objects
  scanBuildingModel(glbScene, buildingNum) {
    this.initBuildingStorage(buildingNum);
    
    // Add storage for new categories
    if (!this.buildingObjects[buildingNum].colliders) {
      this.buildingObjects[buildingNum].colliders = [];
    }
    if (!this.buildingObjects[buildingNum].triggers) {
      this.buildingObjects[buildingNum].triggers = [];
    }
    if (!this.buildingObjects[buildingNum].root) {
      this.buildingObjects[buildingNum].root = null;
    }
    
    const buildingPattern = this.getBuildingPattern();
    const triggerPattern = this.getBuildingTriggerPattern();
    const noIndexPattern = this.getBuildingNoIndexPattern();
    const xrayWallPattern = this.getBuildingXrayWallPattern();
    const rootPattern = this.getBuildingRootPattern();
    let count = 0;

    glbScene.traverse((child) => {
      if (!child.name) return;

      // Check building_X (whole building container) - e.g., building_1
      let match = child.name.match(rootPattern);
      if (match && match[1] === buildingNum.toString()) {
        this.buildingObjects[buildingNum].root = {
          mesh: child,
          name: child.name,
          type: 'root',
          buildingNum: buildingNum,
          position: child.position.clone()
        };
        this.allObjectNames.add(child.name);
        return;
      }

      // Check building_X_wall (xray wall - toggles with X key) - e.g., building_1_wall
      match = child.name.match(xrayWallPattern);
      if (match && match[1] === buildingNum.toString()) {
        this.buildingObjects[buildingNum].xrayWalls.push({
          mesh: child,
          name: child.name,
          type: 'xrayWall',
          buildingNum: buildingNum,
          position: child.position.clone()
        });
        this.allObjectNames.add(child.name);
        count++;
        return;
      }

      // Check b{n}_{type}_{index}_trigger - e.g., b1_secret_1_trigger
      match = child.name.match(triggerPattern);
      if (match) {
        const [, bNum, type, index] = match;
        if (bNum !== buildingNum.toString()) return;
        
        this.buildingObjects[buildingNum].triggers.push({
          mesh: child,
          name: child.name,
          type: 'trigger',
          targetType: type.toLowerCase(),
          index: parseInt(index),
          position: child.position.clone()
        });
        
        this.allObjectNames.add(child.name);
        this.raycastObjects.push(child);
        child.userData.clickName = child.name;
        count++;
        return;
      }

      // Check b{n}_{type}_{index} - e.g., b1_note_1
      match = child.name.match(buildingPattern);
      if (match) {
        const [, bNum, type, index] = match;
        
        // Only process objects for this building
        if (bNum !== buildingNum.toString()) return;
        
        const typeLower = type.toLowerCase();
        
        if (this.categories[typeLower]) {
          const info = this.categories[typeLower];
          this.buildingObjects[buildingNum][info.group].push({
            mesh: child,
            name: child.name,
            type: typeLower,
            index: parseInt(index),
            position: child.position.clone()
          });
          
          this.allObjectNames.add(child.name);
          
          if (info.raycast) {
            this.raycastObjects.push(child);
            child.userData.clickName = child.name;
          }
          count++;
        }
        return;
      }

      // Check b{n}_{type} (no index) - e.g., b1_exit, b1_collider
      match = child.name.match(noIndexPattern);
      if (match) {
        const [, bNum, type] = match;
        if (bNum !== buildingNum.toString()) return;
        
        const typeLower = type.toLowerCase();
        
        if (this.categories[typeLower]) {
          const info = this.categories[typeLower];
          this.buildingObjects[buildingNum][info.group].push({
            mesh: child,
            name: child.name,
            type: typeLower,
            index: null, // No index
            position: child.position.clone()
          });
          
          this.allObjectNames.add(child.name);
          
          if (info.raycast) {
            this.raycastObjects.push(child);
            child.userData.clickName = child.name;
          }
          count++;
        }
        return;
      }
    });

    this.logBuildingObjects(buildingNum);
    return this.buildingObjects[buildingNum];
  }

  // Scan character GLB for objects (character_X.glb)
  // Objects: character_1, character_1_dance, character_1_sit, character_1_dance_head
  //          pet_on_character_1, pet_on_character_1_dance, pet_on_characte_1_sit
  scanCharacterModel(glbScene, characterNum) {
    
    // Initialize storage for character objects
    if (!this.characterObjects) {
      this.characterObjects = {};
    }
    
    this.characterObjects[characterNum] = {
      base: null,           // character_1
      poses: [],            // character_1_dance, character_1_sit
      poseParts: [],        // character_1_dance_head
      pets: []              // pet_on_character_1, pet_on_character_1_dance
    };
    
    const basePattern = this.getCharacterBasePattern();
    const posePattern = this.getCharacterPosePattern();
    const posePartPattern = this.getCharacterPosePartPattern();
    const petPattern = this.getPetOnCharacterPattern();
    let count = 0;

    glbScene.traverse((child) => {
      if (!child.name) return;

      // Check character_X (base) - e.g., character_1
      let match = child.name.match(basePattern);
      if (match && match[1] === characterNum.toString()) {
        this.characterObjects[characterNum].base = {
          mesh: child,
          name: child.name,
          type: 'base',
          characterNum: characterNum,
          position: child.position.clone()
        };
        this.allObjectNames.add(child.name);
        this.raycastObjects.push(child);
        child.userData.clickName = child.name;
        count++;
        return;
      }

      // Check pet_on_character_X or pet_on_character_X_pose - e.g., pet_on_character_1_dance
      match = child.name.match(petPattern);
      if (match && match[1] === characterNum.toString()) {
        const pose = match[2] || 'default';
        this.characterObjects[characterNum].pets.push({
          mesh: child,
          name: child.name,
          type: 'pet',
          characterNum: characterNum,
          pose: pose,
          position: child.position.clone()
        });
        this.allObjectNames.add(child.name);
        count++;
        return;
      }

      // Check character_X_pose_part - e.g., character_1_dance_head
      match = child.name.match(posePartPattern);
      if (match && match[1] === characterNum.toString()) {
        const [, , pose, part] = match;
        this.characterObjects[characterNum].poseParts.push({
          mesh: child,
          name: child.name,
          type: 'posePart',
          characterNum: characterNum,
          pose: pose,
          part: part,
          position: child.position.clone()
        });
        this.allObjectNames.add(child.name);
        count++;
        return;
      }

      // Check character_X_pose - e.g., character_1_dance, character_1_sit
      match = child.name.match(posePattern);
      if (match && match[1] === characterNum.toString()) {
        const [, , pose] = match;
        this.characterObjects[characterNum].poses.push({
          mesh: child,
          name: child.name,
          type: 'pose',
          characterNum: characterNum,
          pose: pose,
          position: child.position.clone()
        });
        this.allObjectNames.add(child.name);
        this.raycastObjects.push(child);
        child.userData.clickName = child.name;
        count++;
        return;
      }
    });

    this.logCharacterObjects(characterNum);
    return this.characterObjects[characterNum];
  }

  // Log character objects for debugging
  logCharacterObjects(characterNum) {
    // Debug logging removed for production
  }

  // Get config for an object
  getObjectConfig(objectName) {
    // Try building objects config first
    const buildings = this.config?.buildings || {};
    for (const [buildingId, building] of Object.entries(buildings)) {
      if (building.objects && building.objects[objectName]) {
        return { ...building.objects[objectName], buildingId };
      }
    }
    
    // Try main area objects config
    const mainConfig = this.config?.mainObjects || {};
    if (mainConfig[objectName]) {
      return { ...mainConfig[objectName], location: 'main' };
    }
    
    // Try interactive objects by pattern
    const interactiveObjects = this.config?.interactiveObjects || {};
    
    // Parse the object name to find its category
    const buildingMatch = objectName.match(/^b(\d+)_(\w+)_(\d+)$/i);
    if (buildingMatch) {
      const [, buildingNum, type, index] = buildingMatch;
      const category = this.categories[type.toLowerCase()]?.group;
      
      if (category && interactiveObjects[category]) {
        // Look for specific config or default for category
        return interactiveObjects[category][objectName] || 
               interactiveObjects[category]._default || 
               this.getDefaultConfig(type.toLowerCase());
      }
    }
    
    // Main object pattern
    const mainMatch = objectName.match(/^main_(\w+)_(\d+)$/i);
    if (mainMatch) {
      const [, type, index] = mainMatch;
      const category = this.categories[type.toLowerCase()]?.group;
      
      if (category && interactiveObjects[category]) {
        return interactiveObjects[category][objectName] || 
               interactiveObjects[category]._default ||
               this.getDefaultConfig(type.toLowerCase());
      }
    }
    
    return null;
  }

  // Get default config for a type
  getDefaultConfig(type) {
    const defaults = {
      note: { sound: 'paperSFX' },
      phone: { sound: 'phoneSFX' },
      animal: { sound: 'birdSFX', animation: 'jumpFly' },
      item: { sound: 'clickSFX', animation: 'jumpFly' },
      character: { sound: 'jumpSFX', animation: 'jump' },
      tape: { sound: 'tapeSFX' },
      secret: { sound: 'collectSFX', animation: 'jumpFly' },
      switch: { sound: 'switchSFX' },
      pet: { sound: 'jumpSFX' },
      bike: { sound: 'bikebellSFX' },
      bin: { sound: 'clickSFX' },
      garage: { sound: 'garageSFX' }
    };
    return defaults[type] || {};
  }

  // Check if object name exists
  hasObject(objectName) {
    return this.allObjectNames.has(objectName);
  }

  // Get all raycastable objects
  getRaycastObjects() {
    return this.raycastObjects;
  }

  // Get main area objects by category
  getMainObjectsByType(type) {
    const group = this.categories[type]?.group || type;
    return this.mainObjects[group] || [];
  }

  // Get building objects by category
  getBuildingObjectsByType(buildingNum, type) {
    const group = this.categories[type]?.group || type;
    return this.buildingObjects[buildingNum]?.[group] || [];
  }

  // Get all objects that need to move when entering/exiting building
  getMainPlaceObjects() {
    const placeObjects = [];
    
    // Add entrances
    for (const obj of this.mainObjects.entrances || []) {
      placeObjects.push(obj.name);
    }
    
    // Add all main area interactive objects
    for (const [group, objects] of Object.entries(this.mainObjects)) {
      for (const obj of objects) {
        if (!placeObjects.includes(obj.name)) {
          placeObjects.push(obj.name);
        }
      }
    }
    
    return placeObjects;
  }

  // Get all objects in a building (for moving when entering/exiting)
  getBuildingPlaceObjects(buildingNum) {
    const placeObjects = [];
    const buildingObjs = this.buildingObjects[buildingNum];
    
    if (!buildingObjs) return placeObjects;
    
    for (const [group, objects] of Object.entries(buildingObjs)) {
      for (const obj of objects) {
        placeObjects.push(obj.name);
      }
    }
    
    return placeObjects;
  }

  // Clear building objects (when unloading)
  clearBuildingObjects(buildingNum) {
    // Remove from raycast list
    if (this.buildingObjects[buildingNum]) {
      for (const [group, objects] of Object.entries(this.buildingObjects[buildingNum])) {
        for (const obj of objects) {
          const index = this.raycastObjects.indexOf(obj.mesh);
          if (index > -1) {
            this.raycastObjects.splice(index, 1);
          }
          this.allObjectNames.delete(obj.name);
        }
      }
    }
    
    delete this.buildingObjects[buildingNum];
  }

  // Log main area objects for debugging
  logMainObjects() {
    for (const [group, objects] of Object.entries(this.mainObjects)) {
      if (objects.length > 0) {
      }
    }
  }

  // Log building objects for debugging
  logBuildingObjects(buildingNum) {
    const buildingObjs = this.buildingObjects[buildingNum];
    if (!buildingObjs) return;
    
    for (const [group, objects] of Object.entries(buildingObjs)) {
      if (objects.length > 0) {
      }
    }
  }

  // Parse object name to get info
  parseObjectName(objectName) {
    // Building pattern: b1_note_1
    const buildingMatch = objectName.match(/^b(\d+)_(\w+)_(\d+)$/i);
    if (buildingMatch) {
      return {
        location: 'building',
        buildingNum: buildingMatch[1],
        type: buildingMatch[2].toLowerCase(),
        index: parseInt(buildingMatch[3])
      };
    }
    
    // Main pattern: main_animal_1
    const mainMatch = objectName.match(/^main_(\w+)_(\d+)$/i);
    if (mainMatch) {
      return {
        location: 'main',
        type: mainMatch[1].toLowerCase(),
        index: parseInt(mainMatch[2])
      };
    }
    
    // Enter/exit pattern: enter_building_1
    const enterExitMatch = objectName.match(/^(enter|exit)_building_(\d+)$/i);
    if (enterExitMatch) {
      return {
        location: 'main',
        type: enterExitMatch[1].toLowerCase(),
        buildingNum: enterExitMatch[2]
      };
    }
    
    return null;
  }

  // Get category for click handling
  getObjectCategory(objectName) {
    const info = this.parseObjectName(objectName);
    if (!info) return null;
    
    return this.categories[info.type]?.group || info.type;
  }
}

// Export singleton
export const objectScanner = new ObjectScanner(null);
