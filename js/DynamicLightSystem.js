// DynamicLightSystem.js - Creates lights from GLB model objects
// Objects named Light_* in the model become light sources

import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export class DynamicLightSystem {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this.lights = new Map(); // light name -> { mesh, light, config }
    this.initialized = false;
  }

  // Initialize RectAreaLight support
  init() {
    if (!this.initialized) {
      RectAreaLightUniformsLib.init();
      this.initialized = true;
    }
  }

  // Scan the scene for light marker objects and create lights
  scanForLights(glbScene) {
    this.init();
    
    const lightConfig = this.config?.lights || {};
    
    glbScene.traverse((child) => {
      // Match objects named Light_* or light_*
      if (child.name && child.name.toLowerCase().startsWith('light_')) {
        const lightName = child.name;
        const lightSettings = lightConfig[lightName] || {};
        
        // Get position from the mesh
        const position = child.position.clone();
        if (child.parent) {
          child.parent.localToWorld(position);
        }
        
        // Get rotation/direction from the mesh
        const quaternion = child.quaternion.clone();
        const direction = new THREE.Vector3(0, -1, 0); // Default down
        direction.applyQuaternion(quaternion);
        
        // Create the light based on config type
        const light = this.createLight(lightSettings, position, direction, child);
        
        if (light) {
          this.lights.set(lightName, {
            mesh: child,
            light: light,
            config: lightSettings,
            enabled: lightSettings.enabled !== false
          });
          
          // Add light to scene
          this.scene.add(light);
          if (light.target) {
            this.scene.add(light.target);
          }
          
        }
        
        // Hide the marker mesh
        child.visible = false;
      }
    });
    
  }

  // Create a light based on config
  createLight(config, position, direction, mesh) {
    const type = config.type || 'point';
    const color = new THREE.Color(config.color || '#ffffff');
    const intensity = config.intensity || 1;
    
    let light = null;
    
    switch (type.toLowerCase()) {
      case 'point':
        light = new THREE.PointLight(color, intensity);
        light.distance = config.distance || 50;
        light.decay = config.decay || 2;
        break;
        
      case 'spot':
        light = new THREE.SpotLight(color, intensity);
        light.distance = config.distance || 50;
        light.angle = THREE.MathUtils.degToRad(config.angle || 45);
        light.penumbra = config.penumbra || 0.5;
        light.decay = config.decay || 2;
        
        // Set target based on direction
        light.target.position.copy(position).add(direction.multiplyScalar(10));
        break;
        
      case 'directional':
        light = new THREE.DirectionalLight(color, intensity);
        light.target.position.copy(position).add(direction.multiplyScalar(10));
        break;
        
      case 'rectarea':
      case 'area':
        const width = config.width || 10;
        const height = config.height || 10;
        light = new THREE.RectAreaLight(color, intensity, width, height);
        
        // Copy rotation from mesh
        light.quaternion.copy(mesh.quaternion);
        break;
        
      case 'hemisphere':
        const groundColor = new THREE.Color(config.groundColor || '#444444');
        light = new THREE.HemisphereLight(color, groundColor, intensity);
        break;
        
      case 'ambient':
        light = new THREE.AmbientLight(color, intensity);
        break;
        
      default:
        return null;
    }
    
    // Set position
    light.position.copy(position);
    
    // Set shadow properties if enabled
    if (config.castShadow && light.castShadow !== undefined) {
      light.castShadow = true;
      
      if (light.shadow) {
        light.shadow.mapSize.width = config.shadowMapSize || 1024;
        light.shadow.mapSize.height = config.shadowMapSize || 1024;
        
        if (light.shadow.camera) {
          light.shadow.camera.near = config.shadowNear || 0.5;
          light.shadow.camera.far = config.shadowFar || 500;
          
          if (light.shadow.camera.left !== undefined) {
            const shadowSize = config.shadowSize || 50;
            light.shadow.camera.left = -shadowSize;
            light.shadow.camera.right = shadowSize;
            light.shadow.camera.top = shadowSize;
            light.shadow.camera.bottom = -shadowSize;
          }
        }
        
        light.shadow.bias = config.shadowBias || -0.0001;
      }
    }
    
    // Store original intensity for dimming
    light.userData.originalIntensity = intensity;
    light.userData.config = config;
    
    return light;
  }

  // Update a light's properties from config
  updateLight(name, newConfig) {
    const lightData = this.lights.get(name);
    if (!lightData) return false;
    
    const light = lightData.light;
    const config = { ...lightData.config, ...newConfig };
    
    // Update color
    if (newConfig.color !== undefined) {
      light.color.set(newConfig.color);
    }
    
    // Update intensity
    if (newConfig.intensity !== undefined) {
      light.intensity = newConfig.intensity;
      light.userData.originalIntensity = newConfig.intensity;
    }
    
    // Update distance (for point/spot lights)
    if (newConfig.distance !== undefined && light.distance !== undefined) {
      light.distance = newConfig.distance;
    }
    
    // Update angle (for spot lights)
    if (newConfig.angle !== undefined && light.angle !== undefined) {
      light.angle = THREE.MathUtils.degToRad(newConfig.angle);
    }
    
    // Save updated config
    lightData.config = config;
    
    return true;
  }

  // Enable/disable a light
  setLightEnabled(name, enabled) {
    const lightData = this.lights.get(name);
    if (!lightData) return;
    
    lightData.enabled = enabled;
    lightData.light.visible = enabled;
    lightData.light.intensity = enabled ? lightData.light.userData.originalIntensity : 0;
  }

  // Enable all lights
  enableAllLights() {
    this.lights.forEach((data, name) => {
      this.setLightEnabled(name, true);
    });
  }

  // Disable all lights
  disableAllLights() {
    this.lights.forEach((data, name) => {
      this.setLightEnabled(name, false);
    });
  }

  // Dim all lights (for performance mode)
  dimLights(factor = 0.5) {
    this.lights.forEach((data) => {
      if (data.enabled) {
        data.light.intensity = data.light.userData.originalIntensity * factor;
      }
    });
  }

  // Restore lights to full intensity
  restoreLights() {
    this.lights.forEach((data) => {
      if (data.enabled) {
        data.light.intensity = data.light.userData.originalIntensity;
      }
    });
  }

  // Get light by name
  getLight(name) {
    const data = this.lights.get(name);
    return data ? data.light : null;
  }

  // Get all light names
  getLightNames() {
    return Array.from(this.lights.keys());
  }

  // Dispose all lights
  dispose() {
    this.lights.forEach((data) => {
      this.scene.remove(data.light);
      if (data.light.target) {
        this.scene.remove(data.light.target);
      }
      if (data.light.dispose) {
        data.light.dispose();
      }
    });
    this.lights.clear();
  }
}
