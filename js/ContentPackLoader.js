// ContentPackLoader.js - Handles loading content packs from user-selected folders

class ContentPackLoader {
  constructor() {
    this.contentPath = null;
    this.config = null;
    this.loaded = false;
    this.isElectron = typeof window !== 'undefined' && window.electronAPI;
  }

  // Get saved content pack path from localStorage
  getSavedPath() {
    return localStorage.getItem('contentPackPath');
  }

  // Save content pack path to localStorage
  savePath(path) {
    localStorage.setItem('contentPackPath', path);
    this.contentPath = path;
  }

  // Clear saved path (for switching content packs)
  clearSavedPath() {
    localStorage.removeItem('contentPackPath');
    this.contentPath = null;
    this.config = null;
    this.loaded = false;
  }

  // Check if a content pack is already selected
  hasContentPack() {
    return !!this.getSavedPath();
  }

  // Open folder picker dialog (Electron only)
  async selectContentPack() {
    if (this.isElectron && window.electronAPI.selectFolder) {
      const result = await window.electronAPI.selectFolder();
      if (result && !result.canceled && result.filePaths && result.filePaths[0]) {
        return result.filePaths[0];
      }
    } else {
      // Fallback for web - use file input
      return this.selectContentPackWeb();
    }
    return null;
  }

  // Web fallback - select folder via file input
  selectContentPackWeb() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.webkitdirectory = true;
      input.multiple = true;
      
      input.onchange = (e) => {
        const files = e.target.files;
        if (files.length > 0) {
          // Get the folder path from the first file
          const path = files[0].webkitRelativePath.split('/')[0];
          resolve(path);
        } else {
          resolve(null);
        }
      };
      
      input.click();
    });
  }

  // Validate content pack has required files
  async validateContentPack(path) {
    const requiredFiles = ['config.json'];
    const errors = [];

    try {
      // Try to load config.json
      const configPath = this.resolvePath(path, 'config.json');
      const response = await fetch(configPath);
      
      if (!response.ok) {
        errors.push('Missing config.json');
        return { valid: false, errors };
      }

      const config = await response.json();
      
      // Check required config fields
      if (!config.game) errors.push('Missing game info in config');
      if (!config.model || !config.model.main) errors.push('Missing main model path');
      
      if (errors.length === 0) {
        return { valid: true, config };
      }
    } catch (e) {
      errors.push(`Failed to load config: ${e.message}`);
    }

    return { valid: false, errors };
  }

  // Resolve path relative to content pack
  resolvePath(basePath, relativePath) {
    if (this.isElectron) {
      // For Electron, use file:// protocol
      const cleanBase = basePath.replace(/\\/g, '/');
      const cleanRelative = relativePath.replace(/^\.\//, '');
      return `file:///${cleanBase}/${cleanRelative}`;
    } else {
      // For web, use relative path
      return `${basePath}/${relativePath}`;
    }
  }

  // Get asset path (model, image, sound)
  getAssetPath(relativePath) {
    if (!this.contentPath) {
      // No external content pack - use relative path (current folder)
      return relativePath;
    }
    return this.resolvePath(this.contentPath, relativePath);
  }

  // Try to load embedded config (from current folder)
  async loadEmbedded() {
    // In Electron, content packs are always loaded via explicit paths, skip probe
    if (this.isElectron) return null;
    try {
      const response = await fetch('./config.json');
      
      if (response.ok) {
        this.config = await response.json();
        this.contentPath = null; // null means use current folder
        this.loaded = true;
        return this.config;
      }
    } catch (e) {
    }
    return null;
  }

  // Load the content pack
  async load(path = null) {
    try {
      // Use provided path, saved path, or default
      const loadPath = path || this.getSavedPath();
      
      if (!loadPath) {
        // Try loading embedded config first
        const embedded = await this.loadEmbedded();
        if (embedded) return embedded;
        
        return null;
      }

      const configPath = this.resolvePath(loadPath, 'config.json');

      const response = await fetch(configPath);
      
      if (!response.ok) {
        throw new Error(`Failed to load config.json: ${response.status}`);
      }

      this.config = await response.json();
      this.contentPath = loadPath;
      this.loaded = true;
      
      // Save the path for future sessions
      this.savePath(loadPath);

      return this.config;
    } catch (error) {
      console.error('[ContentPack] Load error:', error);
      this.clearSavedPath();
      return null;
    }
  }

  // Get raw config object
  getConfig() {
    return this.config;
  }

  // Get base path for resolving relative paths
  getBasePath() {
    if (this.contentPath) {
      // External content pack
      if (this.isElectron) {
        return `file:///${this.contentPath.replace(/\\/g, '/')}`;
      }
      return this.contentPath;
    }
    // Embedded content pack - use contentpacks folder
    return './contentpacks/franzencity_pack';
  }

  // Config getters (same as ConfigLoader)
  getGameInfo() {
    return this.config?.game || { name: 'Memory City', title: 'Memory City', version: '1.0.0' };
  }

  getUsers() {
    return this.config?.users || {};
  }

  validateLogin(username, password) {
    const users = this.getUsers();
    let userId = 1;
    
    for (const [key, user] of Object.entries(users)) {
      if (user.username?.toLowerCase() === username.toLowerCase() && user.password === password) {
        return { ...user, id: `user_${userId}`, key };
      }
      userId++;
    }
    return null;
  }

  getMainModel() {
    // Support both "model" and "models" (plural) for backwards compatibility
    const modelPath = this.config?.models?.main || this.config?.model?.main || './models/main.glb';
    return this.getAssetPath(modelPath);
  }

  // Get character model path (character_1.glb, character_2.glb, etc.)
  getCharacterModel(characterNum = 1) {
    // New format: models.character = "contentpacks/.../character_1.glb"
    if (this.config?.models?.character) {
      const basePath = this.config.models.character;
      if (characterNum > 1) {
        return this.getAssetPath(basePath.replace(/_1\.glb$/, `_${characterNum}.glb`));
      }
      return this.getAssetPath(basePath);
    }
    
    // Alternative: models.characters.main can be a string or an object { model: 'models/character_1.glb', image: 'media/..', name: '...' }
    const charactersConfig = this.config?.models?.characters || {};

    // Helper to extract path from either string or object
    const extractPath = (val) => {
      if (!val) return null;
      if (typeof val === 'string') return val;
      if (typeof val === 'object') return val.model || val.path || null;
      return null;
    };

    const mainPath = extractPath(charactersConfig.main);
    if (mainPath && typeof mainPath === 'string' && mainPath.endsWith('.glb')) {
      if (characterNum > 1) {
        return this.getAssetPath(mainPath.replace(/_1\.glb$/, `_${characterNum}.glb`));
      }
      return this.getAssetPath(mainPath);
    }
    
    // Fallback to old format
    const key = characterNum === 1 ? 'character1' : `character${characterNum}`;
    const modelPath = this.config?.model?.[key] || null;
    return modelPath ? this.getAssetPath(modelPath) : null;
  }

  // Get character mesh names for the numbered character GLB
  // character_1.glb contains: character_1, character_1_dance, character_1_sit, character_1_dance_head
  getCharacterMeshNames(characterNum = 1) {
    return {
      base: `character_${characterNum}`,
      sitting: `character_${characterNum}_sit`,
      dancing: `character_${characterNum}_dance`,
      biking: `character_${characterNum}_bike`,
      danceHead: `character_${characterNum}_dance_head`
    };
  }

  // Get pet mesh names for the numbered character GLB
  // pet_on_character_1, pet_on_character_1_dance, pet_on_character_1_sit
  getPetMeshNames(characterNum = 1) {
    return {
      normal: `pet_on_character_${characterNum}`,
      sitting: `pet_on_character_${characterNum}_sit`,
      dancing: `pet_on_character_${characterNum}_dance`,
      biking: `pet_on_character_${characterNum}_bike`
    };
  }

  // Get building model path (building_1.glb, building_2.glb, etc.)
  getBuildingModel(buildingNum) {
    const buildingKey = `building_${buildingNum}`;
    
    // Check root-level buildings config first (where building configs are stored)
    const rootBuildingsConfig = this.config?.buildings || {};
    if (rootBuildingsConfig[buildingKey]?.model) {
      return this.getAssetPath(rootBuildingsConfig[buildingKey].model);
    }
    
    // Check models.buildings second
    const modelsBuildingsConfig = this.config?.models?.buildings || {};
    if (modelsBuildingsConfig[buildingKey]) {
      return this.getAssetPath(modelsBuildingsConfig[buildingKey]);
    }
    
    // Check locations config
    const location = this.config?.locations?.[buildingKey];
    if (location?.model) {
      return this.getAssetPath(location.model);
    }
    
    // Return null if no building model found (don't assume a default path)
    return null;
  }

  // Get all building models configured
  getAllBuildingModels() {
    const buildings = {};
    const buildingsConfig = this.config?.models?.buildings || {};
    
    for (const [key, path] of Object.entries(buildingsConfig)) {
      // Extract number from "building_1" -> "1"
      const match = key.match(/^building_(\d+)$/);
      if (match) {
        buildings[match[1]] = this.getAssetPath(path);
      }
    }
    
    // Also check locations for any buildings not in models.buildings
    const locations = this.config?.locations || {};
    for (const [key, location] of Object.entries(locations)) {
      const match = key.match(/^building_(\d+)$/);
      if (match && !buildings[match[1]] && location.model) {
        buildings[match[1]] = this.getAssetPath(location.model);
      }
    }
    
    return buildings;
  }

  // Get building mesh names for inside a building GLB
  // building_1.glb contains: building_1, building_1_wall, b1_collider, b1_exit, b1_note_1, etc.
  getBuildingMeshNames(buildingNum) {
    return {
      root: `building_${buildingNum}`,
      xrayWall: `building_${buildingNum}_wall`,
      collider: `b${buildingNum}_collider`,
      exit: `b${buildingNum}_exit`
    };
  }

  getNotes() {
    return this.config?.notes || {};
  }

  getPhones() {
    // Update photo paths to use content pack path
    const phones = this.config?.phones || {};
    const updated = {};
    
    for (const [key, phone] of Object.entries(phones)) {
      updated[key] = {
        ...phone,
        photos: phone.photos?.map(p => ({
          src: this.getAssetPath(p.src),
          fullsize: this.getAssetPath(p.fullsize)
        }))
      };
    }
    
    return updated;
  }

  getSubtitles() {
    return this.config?.subtitles || {};
  }

  getLocations() {
    return this.config?.locations || {};
  }

  // Get location config by building number (1, 2, 3, etc.)
  getBuildingLocation(buildingNum) {
    const key = `building_${buildingNum}`;
    return this.config?.locations?.[key] || null;
  }

  // Get main area location config
  getMainLocation() {
    return this.config?.locations?.main || {
      id: 'main',
      name: 'Main',
      subtitle: 'Main',
      spawnPosition: { x: 0, y: 13, z: 0 }
    };
  }

  // Get main area spawn position from config (overrides GLB mesh position)
  getMainSpawnPosition() {
    // Check config.spawnPosition first (top-level)
    if (this.config?.spawnPosition) {
      return this.config.spawnPosition;
    }
    // Then check locations.main.spawnPosition
    const mainLoc = this.config?.locations?.main;
    if (mainLoc?.spawnPosition) {
      return mainLoc.spawnPosition;
    }
    return null; // No config override, use GLB position
  }

  // Get background sounds for a location from config
  // Returns { day: ["ambientSFX", ...], night: ["nightambientSFX", ...] }
  getLocationSounds(location) {
    return this.config?.locationSounds?.[location] || null;
  }

  // Get all location sound IDs (for stopping all bg sounds)
  getAllLocationSoundIds() {
    const locationSounds = this.config?.locationSounds;
    if (!locationSounds) return [];
    const ids = new Set();
    for (const loc of Object.values(locationSounds)) {
      if (loc.day) loc.day.forEach(s => ids.add(s));
      if (loc.night) loc.night.forEach(s => ids.add(s));
    }
    return Array.from(ids);
  }

  // Get all building numbers from config
  getBuildingNumbers() {
    const locations = this.config?.locations || {};
    const numbers = [];
    
    for (const key of Object.keys(locations)) {
      const match = key.match(/^building_(\d+)$/);
      if (match) {
        numbers.push(parseInt(match[1]));
      }
    }
    
    return numbers.sort((a, b) => a - b);
  }

  // Get enter/exit trigger names for a building
  getBuildingTriggers(buildingNum) {
    const location = this.getBuildingLocation(buildingNum);
    return {
      enter: location?.enter || `enter_building_${buildingNum}`,
      exit: location?.exit || `exit_building_${buildingNum}`
    };
  }

  getSounds() {
    // Update sound paths to use content pack path
    const sounds = this.config?.sounds || {};
    const updated = {};
    
    for (const [key, sound] of Object.entries(sounds)) {
      updated[key] = {
        ...sound,
        file: this.getAssetPath(`./sfx/${sound.file}`)
      };
    }
    
    return updated;
  }

  getWhatsNew() {
    return this.config?.whatsNew || [];
  }

  // Get trigger configurations
  getTriggers() {
    return this.config?.triggers || {};
  }

  // Get light configurations
  getLights() {
    return this.config?.lights || {};
  }

  // Get interactable objects config
  getInteractables() {
    return this.config?.interactables || {};
  }

  // Get building-specific config from buildings section
  // buildings: { building_1: { note_1: {...}, phone_1: {...} } }
  getBuildingConfig(buildingNum) {
    const key = `building_${buildingNum}`;
    return this.config?.buildings?.[key] || {};
  }

  // Get all buildings config
  getBuildings() {
    return this.config?.buildings || {};
  }

  // Get object config for a specific object in a building
  // e.g., getBuildingObjectConfig(1, 'note_1') -> { title: "...", content: "..." }
  getBuildingObjectConfig(buildingNum, objectKey) {
    const buildingConfig = this.getBuildingConfig(buildingNum);
    return buildingConfig[objectKey] || null;
  }

  // Get full config (for systems that need everything)
  getFullConfig() {
    return this.config;
  }
}

// Export singleton instance
export const contentPackLoader = new ContentPackLoader();
export { ContentPackLoader };
