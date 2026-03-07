// LightManager.js - Generic Light Manager Module (Config-Driven)
// Note: THREE and gsap are globals loaded via CDN
// Lights can be defined in config.json or scanned from GLB using b{n}_light_{i} pattern

export class LightManager {
  constructor(THREE) {
    this.THREE = THREE;
    this.scene = null;
    this.config = null;
    
    // Generic light storage by location
    this.mainLights = [];
    this.buildingLights = {}; // { "1": [], "2": [], "3": [] }
    
    // Screen/emissive mesh storage by location
    this.mainScreens = [];
    this.buildingScreens = {}; // { "1": [], "2": [], "3": [] }
    
    // Original materials storage for screen meshes
    this.originalMaterials = {}; // { "b1_screen_1": {...}, ... }
    
    // Current building (for light switch)
    this.currentBuilding = null;
    
    // Day/night state
    this.isNight = false;
  }

  // Set scene reference
  setScene(scene) {
    this.scene = scene;
  }

  // Set config reference
  setConfig(config) {
    this.config = config;
  }

  // Initialize lights from config (for programmatic lights)
  initializeLightsFromConfig(scene) {
    if (!this.config?.lights) return;
    
    const lightsConfig = this.config.lights;
    
    // Main area lights from config
    if (lightsConfig.main) {
      for (const [lightId, lightDef] of Object.entries(lightsConfig.main)) {
        const light = this.createLightFromConfig(lightDef);
        if (light) {
          scene.add(light);
          this.mainLights.push(light);
        }
      }
    }
    
    // Building lights from config
    for (const [buildingId, buildingLights] of Object.entries(lightsConfig)) {
      if (buildingId === 'main' || buildingId === '_comment') continue;
      
      // Extract building number from key (e.g., "building_1" -> "1")
      const match = buildingId.match(/building_(\d+)/);
      const buildingNum = match ? match[1] : buildingId;
      
      if (!this.buildingLights[buildingNum]) {
        this.buildingLights[buildingNum] = [];
      }
      
      for (const [lightId, lightDef] of Object.entries(buildingLights)) {
        if (lightId === '_comment') continue;
        const light = this.createLightFromConfig(lightDef);
        if (light) {
          scene.add(light);
          this.buildingLights[buildingNum].push(light);
        }
      }
    }
    
  }

  // Create a light from config definition
  createLightFromConfig(lightDef) {
    const THREE = this.THREE;
    let light = null;
    
    const color = lightDef.color ? new THREE.Color(lightDef.color) : new THREE.Color(0xffffff);
    const intensity = lightDef.intensity || 1;
    
    switch (lightDef.type) {
      case 'rect':
      case 'RectAreaLight':
        light = new THREE.RectAreaLight(
          color,
          intensity,
          lightDef.width || 10,
          lightDef.height || 10
        );
        break;
        
      case 'spot':
      case 'SpotLight':
        light = new THREE.SpotLight(
          color,
          intensity,
          lightDef.distance || 50,
          lightDef.angle || Math.PI / 4,
          lightDef.penumbra || 0.5,
          lightDef.decay || 2
        );
        if (lightDef.target && this.scene) {
          light.target.position.set(
            lightDef.target.x || 0,
            lightDef.target.y || 0,
            lightDef.target.z || 0
          );
          this.scene.add(light.target);
        }
        light.castShadow = lightDef.castShadow || false;
        break;
        
      case 'point':
      case 'PointLight':
        light = new THREE.PointLight(
          color,
          intensity,
          lightDef.distance || 0,
          lightDef.decay || 2
        );
        break;
        
      default:
        return null;
    }
    
    if (light && lightDef.position) {
      light.position.set(
        lightDef.position.x || 0,
        lightDef.position.y || 0,
        lightDef.position.z || 0
      );
    }
    
    if (light && lightDef.lookAt) {
      light.lookAt(
        lightDef.lookAt.x || 0,
        lightDef.lookAt.y || 0,
        lightDef.lookAt.z || 0
      );
    }
    
    // Store original intensity for restoration
    if (light) {
      light.userData.originalIntensity = intensity;
      light.userData.lightId = lightDef.id || 'unknown';
    }
    
    return light;
  }

  // Scan GLB for light marker objects (b{n}_light_{i} pattern)
  scanForLightMarkers(glbScene, buildingNum = null) {
    const pattern = buildingNum 
      ? new RegExp(`^b${buildingNum}_light_(\\d+)$`, 'i')
      : /^main_light_(\d+)$/i;
    
    const lightsConfig = this.config?.lights || {};
    const buildingLightsConfig = buildingNum 
      ? (lightsConfig[`building_${buildingNum}`] || {})
      : (lightsConfig.main || {});
    
    glbScene.traverse((child) => {
      if (!child.name) return;
      
      const match = child.name.match(pattern);
      if (match) {
        const lightIndex = match[1];
        const configKey = buildingNum ? `b${buildingNum}_light_${lightIndex}` : `main_light_${lightIndex}`;
        const lightConfig = buildingLightsConfig[configKey] || this.getDefaultLightConfig();
        
        // Create light at marker position
        const light = this.createLightFromConfig({
          ...lightConfig,
          position: {
            x: child.position.x,
            y: child.position.y,
            z: child.position.z
          }
        });
        
        if (light) {
          this.scene.add(light);
          
          if (buildingNum) {
            if (!this.buildingLights[buildingNum]) {
              this.buildingLights[buildingNum] = [];
            }
            this.buildingLights[buildingNum].push(light);
          } else {
            this.mainLights.push(light);
          }
          
        }
        
        // Hide the marker mesh
        child.visible = false;
      }
    });
  }

  // Scan GLB for screen/emissive objects (b{n}_screen_{i} pattern)
  scanForScreens(glbScene, buildingNum = null) {
    const pattern = buildingNum 
      ? new RegExp(`^b${buildingNum}_screen_(\\d+)$`, 'i')
      : /^main_screen_(\d+)$/i;
    
    glbScene.traverse((child) => {
      if (!child.name || !child.material) return;
      
      const match = child.name.match(pattern);
      if (match) {
        // Store original material properties
        this.storeOriginalMaterial(child);
        
        if (buildingNum) {
          if (!this.buildingScreens[buildingNum]) {
            this.buildingScreens[buildingNum] = [];
          }
          this.buildingScreens[buildingNum].push(child);
        } else {
          this.mainScreens.push(child);
        }
        
      }
    });
  }

  // Store original material for a mesh
  storeOriginalMaterial(mesh) {
    if (!mesh.material) return;
    
    if (Array.isArray(mesh.material)) {
      this.originalMaterials[mesh.name] = mesh.material.map(mat => ({
        color: mat.color?.clone() || new this.THREE.Color(0xffffff),
        emissive: mat.emissive?.clone() || new this.THREE.Color(0x000000),
        emissiveIntensity: mat.emissiveIntensity || 0,
        map: mat.map,
        transparent: mat.transparent,
        opacity: mat.opacity
      }));
    } else {
      this.originalMaterials[mesh.name] = {
        color: mesh.material.color?.clone() || new this.THREE.Color(0xffffff),
        emissive: mesh.material.emissive?.clone() || new this.THREE.Color(0x000000),
        emissiveIntensity: mesh.material.emissiveIntensity || 0,
        map: mesh.material.map,
        transparent: mesh.material.transparent,
        opacity: mesh.material.opacity
      };
    }
  }

  // Get default light config
  getDefaultLightConfig() {
    return {
      type: 'RectAreaLight',
      color: '#ffffff',
      intensity: 1.5,
      width: 5,
      height: 5
    };
  }

  // === GENERIC LIGHT CONTROL METHODS ===

  // Turn on lights for a specific building
  turnOnBuildingLights(buildingNum) {
    const lights = this.buildingLights[buildingNum] || [];
    lights.forEach(light => {
      light.intensity = light.userData.originalIntensity || 1;
    });
  }

  // Turn off lights for a specific building
  turnOffBuildingLights(buildingNum) {
    const lights = this.buildingLights[buildingNum] || [];
    lights.forEach(light => {
      light.intensity = 0;
    });
  }

  // Turn on building lights with fade
  turnOnBuildingLightsFade(buildingNum, duration = 1.0) {
    const lights = this.buildingLights[buildingNum] || [];
    lights.forEach(light => {
      gsap.killTweensOf(light);
      gsap.to(light, {
        intensity: light.userData.originalIntensity || 1,
        duration: duration,
        ease: "power2.inOut"
      });
    });
  }

  // Turn off building lights with fade
  turnOffBuildingLightsFade(buildingNum, duration = 1.0) {
    const lights = this.buildingLights[buildingNum] || [];
    lights.forEach(light => {
      gsap.killTweensOf(light);
      gsap.to(light, {
        intensity: 0,
        duration: duration,
        ease: "power2.inOut"
      });
    });
  }

  // Turn on main area lights
  turnOnMainLights() {
    this.mainLights.forEach(light => {
      light.intensity = light.userData.originalIntensity || 1;
    });
  }

  // Turn off main area lights
  turnOffMainLights() {
    this.mainLights.forEach(light => {
      light.intensity = 0;
    });
  }

  // Turn on main area lights with fade
  turnOnMainLightsFade(duration = 1.0) {
    this.mainLights.forEach(light => {
      gsap.killTweensOf(light);
      gsap.to(light, {
        intensity: light.userData.originalIntensity || 1,
        duration: duration,
        ease: "power2.inOut"
      });
    });
  }

  // Turn off main area lights with fade
  turnOffMainLightsFade(duration = 1.0) {
    this.mainLights.forEach(light => {
      gsap.killTweensOf(light);
      gsap.to(light, {
        intensity: 0,
        duration: duration,
        ease: "power2.inOut"
      });
    });
  }

  // Turn on all lights
  turnOnAllLights() {
    this.turnOnMainLights();
    for (const buildingNum of Object.keys(this.buildingLights)) {
      this.turnOnBuildingLights(buildingNum);
    }
  }

  // Turn off all lights
  turnOffAllLights() {
    this.turnOffMainLights();
    for (const buildingNum of Object.keys(this.buildingLights)) {
      this.turnOffBuildingLights(buildingNum);
    }
  }

  // === SCREEN/EMISSIVE MESH CONTROL ===

  // Turn on screens for a building
  turnOnBuildingScreens(buildingNum) {
    const screens = this.buildingScreens[buildingNum] || [];
    screens.forEach(screen => {
      this.restoreScreenMaterial(screen);
    });
  }

  // Turn off screens for a building (make them black)
  turnOffBuildingScreens(buildingNum) {
    const screens = this.buildingScreens[buildingNum] || [];
    screens.forEach(screen => {
      this.setMeshToBlack(screen);
    });
  }

  // Turn on main area screens
  turnOnMainScreens() {
    this.mainScreens.forEach(screen => {
      this.restoreScreenMaterial(screen);
    });
  }

  // Turn off main area screens
  turnOffMainScreens() {
    this.mainScreens.forEach(screen => {
      this.setMeshToBlack(screen);
    });
  }

  // Set mesh materials to black
  setMeshToBlack(mesh) {
    if (!mesh.material) return;
    
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach(mat => {
        mat.color.setRGB(0, 0, 0);
        if (mat.emissive) mat.emissive.setRGB(0, 0, 0);
        mat.emissiveIntensity = 0;
        mat.needsUpdate = true;
      });
    } else {
      mesh.material.color.setRGB(0, 0, 0);
      if (mesh.material.emissive) mesh.material.emissive.setRGB(0, 0, 0);
      mesh.material.emissiveIntensity = 0;
      mesh.material.needsUpdate = true;
    }
  }

  // Restore screen material to original
  restoreScreenMaterial(mesh) {
    const original = this.originalMaterials[mesh.name];
    if (!original || !mesh.material) return;
    
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((mat, index) => {
        if (original[index]) {
          mat.color.copy(original[index].color);
          if (mat.emissive && original[index].emissive) {
            mat.emissive.copy(original[index].emissive);
          }
          mat.emissiveIntensity = original[index].emissiveIntensity;
          mat.needsUpdate = true;
        }
      });
    } else {
      mesh.material.color.copy(original.color);
      if (mesh.material.emissive && original.emissive) {
        mesh.material.emissive.copy(original.emissive);
      }
      mesh.material.emissiveIntensity = original.emissiveIntensity;
      mesh.material.needsUpdate = true;
    }
  }

  // === COMBINED LIGHT + SCREEN CONTROL ===

  // Master light on for a building (lights + screens)
  lightOnBuilding(buildingNum) {
    this.turnOnBuildingLights(buildingNum);
    this.turnOnBuildingScreens(buildingNum);
  }

  // Master light off for a building (lights + screens)
  lightOffBuilding(buildingNum) {
    this.turnOffBuildingLights(buildingNum);
    this.turnOffBuildingScreens(buildingNum);
  }

  // Light switch toggle for current building
  toggleBuildingLights(buildingNum) {
    const lights = this.buildingLights[buildingNum] || [];
    if (lights.length === 0) return false;
    
    // Check if any light is on
    const anyOn = lights.some(light => light.intensity > 0);
    
    if (anyOn) {
      this.lightOffBuilding(buildingNum);
      return false; // Now off
    } else {
      this.lightOnBuilding(buildingNum);
      return true; // Now on
    }
  }

  // === UTILITY METHODS ===

  // Get all lights (for performance mode)
  getAllLights() {
    const allLights = [...this.mainLights];
    for (const lights of Object.values(this.buildingLights)) {
      allLights.push(...lights);
    }
    return allLights;
  }

  // Disable all area lights (performance mode)
  disableAreaLights() {
    this.getAllLights().forEach(light => {
      light.visible = false;
    });
  }

  // Enable all area lights
  enableAreaLights() {
    this.getAllLights().forEach(light => {
      light.visible = true;
    });
  }

  // Clear building lights (when unloading building)
  clearBuildingLights(buildingNum) {
    const lights = this.buildingLights[buildingNum] || [];
    lights.forEach(light => {
      if (this.scene) {
        this.scene.remove(light);
      }
      if (light.dispose) light.dispose();
    });
    delete this.buildingLights[buildingNum];
    
    // Clear screens
    const screens = this.buildingScreens[buildingNum] || [];
    screens.forEach(screen => {
      delete this.originalMaterials[screen.name];
    });
    delete this.buildingScreens[buildingNum];
    
  }

  // Set day/night mode
  setNightMode(isNight) {
    this.isNight = isNight;
    
    if (isNight) {
      this.turnOnMainLights();
    } else {
      this.turnOffMainLights();
    }
  }

  // === LEGACY COMPATIBILITY METHODS ===
  // These maintain backward compatibility with old code

  // Store original intensities
  storeOriginalIntensities() {
    this.getAllLights().forEach(light => {
      if (!light.userData.originalIntensity) {
        light.userData.originalIntensity = light.intensity;
      }
    });
  }

  // Legacy: setLightObjects (now handled by scanning)
  setLightObjects(lightObjects, lightObjects2, lightObjects3) {
    // Store for backward compatibility
    this._legacyLightObjects = { 
      building1: lightObjects, 
      building2: lightObjects2, 
      building3: lightObjects3 
    };
  }

  // Legacy compatibility: turnOnMixueLights -> turnOnBuildingLights("1")
  turnOnMixueLights() { this.turnOnBuildingLights("1"); }
  turnOffMixueLights() { this.turnOffBuildingLights("1"); }
  turnOnMixueLightsFade() { this.turnOnBuildingLightsFade("1"); }
  turnOffMixueLightsFade() { this.turnOffBuildingLightsFade("1"); }

  // Legacy compatibility: turnOnChatimeLights -> turnOnBuildingLights("2")
  turnOnChatimeLights() { this.turnOnBuildingLights("2"); }
  turnOffChatimeLights() { this.turnOffBuildingLights("2"); }
  turnOnChatimeLightsFade() { this.turnOnBuildingLightsFade("2"); }
  turnOffChatimeLightsFade() { this.turnOffBuildingLightsFade("2"); }

  // Legacy compatibility: turnOnMcdoLights -> turnOnBuildingLights("3")
  turnOnMcdoLights() { this.turnOnBuildingLights("3"); }
  turnOffMcdoLights() { this.turnOffBuildingLights("3"); }
  turnOnMcdoLightsFade() { this.turnOnBuildingLightsFade("3"); }
  turnOffMcdoLightsFade() { this.turnOffBuildingLightsFade("3"); }

  // Generic lightOn/lightOff using currentBuildingId
  lightOn(day, currentBuildingId) {
    if (currentBuildingId) {
      this.lightOnBuilding(currentBuildingId);
    }
    
    if (!day && currentBuildingId) {
      // Night mode - turn on building lights
      this.turnOnBuildingLights(currentBuildingId);
    }
  }

  lightOff(currentBuildingId) {
    if (currentBuildingId) {
      this.lightOffBuilding(currentBuildingId);
    } else {
      this.turnOffMainLights();
    }
  }

  // Legacy: forceLightObjectsRestore (screens)
  forceLightObjectsRestore() {
    // Restore screens for all buildings
    for (const buildingNum of Object.keys(this.buildingScreens)) {
      this.turnOnBuildingScreens(buildingNum);
    }
  }

  forceLightObjectsRestore3() {
    // Legacy alias - now just restores all
    this.forceLightObjectsRestore();
  }

  // Initialize lights (legacy - now scans from GLB)
  initializeLights(scene) {
    // This will be called for backward compatibility
    // Actual lights should be created from config or GLB scanning
  }

  storeOriginalMaterials(scene, lightObjects) {
    // Scan and store materials for legacy light object arrays
    if (!lightObjects) return;
    
    lightObjects.forEach(lightName => {
      const mesh = scene.getObjectByName(lightName);
      if (mesh) {
        this.storeOriginalMaterial(mesh);
        
        // Also store for children
        mesh.traverse(child => {
          if (child !== mesh && child.material) {
            this.storeOriginalMaterial(child);
          }
        });
      }
    });
  }

  storeOriginalMaterials2(scene, lightObjects) {
    this.storeOriginalMaterials(scene, lightObjects);
  }

  storeOriginalMaterials3(scene, lightObjects) {
    this.storeOriginalMaterials(scene, lightObjects);
  }
}
