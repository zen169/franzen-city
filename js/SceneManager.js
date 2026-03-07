// SceneManager.js - Handles loading/unloading of scene models
// Loads main model or building models based on player location

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class SceneManager {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this.loader = new GLTFLoader();
    
    // Currently loaded models
    this.mainModel = null;
    this.currentBuildingModel = null;
    this.currentLocation = 'main'; // 'main' or 'building_1', 'building_2', etc.
    
    // Model cache to avoid reloading
    this.modelCache = new Map();
    
    // Callbacks
    this.callbacks = {
      onModelLoaded: () => {},
      onModelUnloaded: () => {},
      onLoadProgress: () => {},
      onLoadError: () => {}
    };
    
    // Content pack path for resolving model paths
    this.contentPackPath = '';
    
    // Objects to preserve when switching scenes (character, lights, etc.)
    this.persistentObjects = new Set();
  }

  setCallbacks(callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  setContentPackPath(path) {
    this.contentPackPath = path;
  }

  // Mark objects that should not be removed when switching scenes
  addPersistentObject(object) {
    this.persistentObjects.add(object);
  }

  removePersistentObject(object) {
    this.persistentObjects.delete(object);
  }

  // Get full model path
  getModelPath(modelFile) {
    if (!modelFile) return null;
    
    // If already absolute or starts with ./, use as-is with content pack path
    if (modelFile.startsWith('./') || modelFile.startsWith('/')) {
      return this.contentPackPath ? `${this.contentPackPath}/${modelFile.replace(/^\.\//, '')}` : modelFile;
    }
    
    // Otherwise, assume it's in the models folder or root
    return this.contentPackPath ? `${this.contentPackPath}/${modelFile}` : modelFile;
  }

  // Load the main area model
  async loadMainModel(modelPath, onProgress) {
    const fullPath = this.getModelPath(modelPath);
    
    return new Promise((resolve, reject) => {
      this.loader.load(
        fullPath,
        (glb) => {
          this.mainModel = glb;
          this.currentLocation = 'main';
          this.callbacks.onModelLoaded('main', glb);
          resolve(glb);
        },
        (progress) => {
          if (onProgress) onProgress(progress);
          this.callbacks.onLoadProgress('main', progress);
        },
        (error) => {
          console.error(`[SceneManager] Failed to load main model:`, error);
          this.callbacks.onLoadError('main', error);
          reject(error);
        }
      );
    });
  }

  // Load a building model
  async loadBuildingModel(buildingId, modelPath, onProgress) {
    const fullPath = this.getModelPath(modelPath);
    
    // Check cache first
    if (this.modelCache.has(buildingId)) {
      return this.modelCache.get(buildingId);
    }
    
    return new Promise((resolve, reject) => {
      this.loader.load(
        fullPath,
        (glb) => {
          // Cache the model
          this.modelCache.set(buildingId, glb);
          this.callbacks.onModelLoaded(buildingId, glb);
          resolve(glb);
        },
        (progress) => {
          if (onProgress) onProgress(progress);
          this.callbacks.onLoadProgress(buildingId, progress);
        },
        (error) => {
          console.error(`[SceneManager] Failed to load building model ${buildingId}:`, error);
          this.callbacks.onLoadError(buildingId, error);
          reject(error);
        }
      );
    });
  }

  // Switch from main area to a building
  async enterBuilding(buildingId, buildingConfig) {
    
    const modelPath = buildingConfig?.model || `building_${buildingId}.glb`;
    
    try {
      // Load the building model
      const buildingGlb = await this.loadBuildingModel(buildingId, modelPath);
      
      // Hide/remove main model from scene
      if (this.mainModel && this.mainModel.scene) {
        this.hideMainModel();
      }
      
      // Add building model to scene
      this.currentBuildingModel = buildingGlb;
      this.scene.add(buildingGlb.scene);
      this.currentLocation = buildingId;
      
      return {
        success: true,
        model: buildingGlb,
        buildingId: buildingId
      };
    } catch (error) {
      console.error(`[SceneManager] Failed to enter building:`, error);
      return {
        success: false,
        error: error
      };
    }
  }

  // Switch from building back to main area
  async exitBuilding() {
    
    const previousBuilding = this.currentLocation;
    
    // Remove current building model from scene
    if (this.currentBuildingModel && this.currentBuildingModel.scene) {
      this.scene.remove(this.currentBuildingModel.scene);
      this.currentBuildingModel = null;
    }
    
    // Show main model again
    if (this.mainModel && this.mainModel.scene) {
      this.showMainModel();
    }
    
    this.currentLocation = 'main';
    this.callbacks.onModelUnloaded(previousBuilding);
    
    return {
      success: true,
      previousBuilding: previousBuilding
    };
  }

  // Hide main model (but keep in memory)
  hideMainModel() {
    if (this.mainModel && this.mainModel.scene) {
      this.mainModel.scene.visible = false;
      // Optionally remove from scene for better performance
      // this.scene.remove(this.mainModel.scene);
    }
  }

  // Show main model
  showMainModel() {
    if (this.mainModel && this.mainModel.scene) {
      this.mainModel.scene.visible = true;
      // If removed, add back
      if (!this.scene.children.includes(this.mainModel.scene)) {
        this.scene.add(this.mainModel.scene);
      }
    }
  }

  // Get current location
  getCurrentLocation() {
    return this.currentLocation;
  }

  // Check if in a building
  isInBuilding() {
    return this.currentLocation !== 'main';
  }

  // Get current building ID (if in a building)
  getCurrentBuildingId() {
    return this.isInBuilding() ? this.currentLocation : null;
  }

  // Get the currently active GLB scene
  getActiveScene() {
    if (this.isInBuilding() && this.currentBuildingModel) {
      return this.currentBuildingModel.scene;
    }
    return this.mainModel?.scene || null;
  }

  // Get the currently active GLB (with animations)
  getActiveGLB() {
    if (this.isInBuilding() && this.currentBuildingModel) {
      return this.currentBuildingModel;
    }
    return this.mainModel;
  }

  // Clear model cache (free memory)
  clearCache() {
    this.modelCache.clear();
  }

  // Preload building models for faster transitions
  async preloadBuildings(buildingConfigs) {
    const promises = [];
    
    for (const [buildingId, config] of Object.entries(buildingConfigs)) {
      if (config.model) {
        promises.push(
          this.loadBuildingModel(buildingId, config.model)
            .catch(() => {})
        );
      }
    }
    
    await Promise.all(promises);
  }

  // Dispose of all models and free memory
  dispose() {
    // Dispose main model
    if (this.mainModel) {
      this.disposeModel(this.mainModel);
      this.mainModel = null;
    }
    
    // Dispose current building model
    if (this.currentBuildingModel) {
      this.disposeModel(this.currentBuildingModel);
      this.currentBuildingModel = null;
    }
    
    // Dispose cached models
    for (const [id, model] of this.modelCache) {
      this.disposeModel(model);
    }
    this.modelCache.clear();
    
  }

  // Helper to dispose a GLB model
  disposeModel(glb) {
    if (!glb || !glb.scene) return;
    
    glb.scene.traverse((child) => {
      if (child.geometry) {
        child.geometry.dispose();
      }
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(mat => this.disposeMaterial(mat));
        } else {
          this.disposeMaterial(child.material);
        }
      }
    });
  }

  // Helper to dispose a material
  disposeMaterial(material) {
    if (!material) return;
    
    if (material.map) material.map.dispose();
    if (material.lightMap) material.lightMap.dispose();
    if (material.bumpMap) material.bumpMap.dispose();
    if (material.normalMap) material.normalMap.dispose();
    if (material.specularMap) material.specularMap.dispose();
    if (material.envMap) material.envMap.dispose();
    material.dispose();
  }
}
