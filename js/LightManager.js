// Light Manager Module
// Note: THREE and gsap are globals loaded via CDN
export class LightManager {
  constructor(THREE) {
    this.THREE = THREE;
    this.mixueLights = [];
    this.mainLights = [];
    this.chatimeLights = [];
    this.mcdoLights = [];
    this.originalMaterials = {};
    this.originalMaterials2 = {};
    this.originalMaterials3 = {};
  }

  initializeLights(scene) {
    const THREE = this.THREE;
    const intensity = 0.8;
    
    // Mixue lights
    const rectLight = new THREE.RectAreaLight( 0x11A3E4, 1.5, 13, 4.5 );
    rectLight.position.set( 3, 16, -16.5 );
    rectLight.lookAt( -5000, 0, 90 );
    rectLight.userData.originalIntensity = 1.5;
    scene.add( rectLight );
    this.mixueLights.push(rectLight);

    const rectLight2 = new THREE.RectAreaLight( 0xB7FF5B, 1.5, 6.8, 6.8 );
    rectLight2.position.set( 19.3, 18.6, -2.3 );
    rectLight2.lookAt( -5000, 0, 90 );
    rectLight2.userData.originalIntensity = 1.5;
    scene.add( rectLight2 );
    this.mixueLights.push(rectLight2);

    const rectLight4 = new THREE.RectAreaLight( 0xFFFFFF, 1.5, 8, 8 );
    rectLight4.position.set( 13, 18, -79 );
    rectLight4.lookAt( 0, 0, 90 );
    rectLight4.userData.originalIntensity = 1.5;
    scene.add( rectLight4 ); 
    this.mixueLights.push(rectLight4);

    // Main area lights
    const rectLight5 = new THREE.RectAreaLight( 0x6B6BA0, intensity , 20, 7 );
    rectLight5.position.set( -97, 17.3, -26);
    rectLight5.lookAt(-97, 20, 1000);
    rectLight5.userData.originalIntensity = intensity ;
    scene.add( rectLight5 );
    this.mainLights.push(rectLight5);

    const rectLight6 = new THREE.RectAreaLight( 0x86A5A5, intensity , 20, 7 );
    rectLight6.position.set( -10, 17.3, -25);
    rectLight6.lookAt(-10, 20, 1000);
    rectLight6.userData.originalIntensity = intensity ;
    scene.add( rectLight6 );
    this.mainLights.push(rectLight6);

    const rectLight7 = new THREE.RectAreaLight( 0x6286A5, intensity , 28, 7 );
    rectLight7.position.set( 88, 17.3, -66);
    rectLight7.lookAt(88, 20, 1000);
    rectLight7.userData.originalIntensity = intensity ;
    scene.add( rectLight7 );
    this.mainLights.push(rectLight7);

    const rectLight10 = new THREE.RectAreaLight( 0xFFFFFF, intensity * 0.3 , 15, 3 );
    rectLight10.position.set( 82, 25.3, -66);
    rectLight10.lookAt(82, 20, 1000);
    rectLight10.userData.originalIntensity = intensity * 0.3 ;
    scene.add( rectLight10 );
    this.mainLights.push(rectLight10);

    const spotLight1 = new THREE.SpotLight(0xFFD897, 1, 50, Math.PI / 4, 0.5, 2);
    spotLight1.position.set(33.7, 33, 21.5);
    spotLight1.target.position.set(33.7, 0, 17.5);
    scene.add(spotLight1);
    scene.add(spotLight1.target);
    spotLight1.castShadow = false;
    spotLight1.userData.originalIntensity = 1;
    this.mainLights.push(spotLight1);

    const spotLight2 = new THREE.SpotLight(0xFFD897, 1, 50, Math.PI / 4, 0.5, 2);
    spotLight2.position.set(-25.7, 33, 21.5);
    spotLight2.target.position.set(-25.7, 0, 17.5);
    scene.add(spotLight2);
    scene.add(spotLight2.target);
    spotLight2.castShadow = false;
    spotLight2.userData.originalIntensity = 1;
    this.mainLights.push(spotLight2);

    // Chatime lights
    const rectLight11 = new THREE.RectAreaLight( 0xDA716D, 1.5, 3, 2.4 );
    rectLight11.position.set( 14.8, 19, -7.4 );
    rectLight11.lookAt( 14.8, 0, 1000 );
    rectLight11.userData.originalIntensity = intensity * 2.5;
    scene.add( rectLight11 );
    this.chatimeLights.push(rectLight11);

    const rectLight12 = new THREE.RectAreaLight( 0xDAA86D, 1.5, 3, 2.4 );
    rectLight12.position.set( 4, 19, -7.4 );
    rectLight12.lookAt( 4, -10, 1000 );
    rectLight12.userData.originalIntensity = intensity * 2.5;
    scene.add( rectLight12 );
    this.chatimeLights.push(rectLight12); 

    const rectLight14 = new THREE.RectAreaLight( 0xE4D45C, 1.5, 18, 2.4 );
    rectLight14.position.set( -11, 20, -30 );
    rectLight14.lookAt( 1000, 20, -20 );
    rectLight14.userData.originalIntensity = intensity * 2.5;
    scene.add( rectLight14 );
    this.chatimeLights.push(rectLight14);

    // Mcdo lights
    const rectLight15 = new THREE.RectAreaLight( 0xFF0000, 1, 3, 5 );
    rectLight15.position.set( 8.3, 21.5, -26.3 );
    rectLight15.lookAt( -1000, 22, -26.5 );
    rectLight15.userData.originalIntensity = intensity * 2.5;
    scene.add( rectLight15 );
    this.mcdoLights.push(rectLight15);

    const rectLight16 = new THREE.RectAreaLight( 0xFF0000, 1, 3, 5 );
    rectLight16.position.set( 8.3, 21.5, -14.3 );
    rectLight16.lookAt( -1000, 22, -14.5 );
    rectLight16.userData.originalIntensity = intensity * 2.5;
    scene.add( rectLight16 );
    this.mcdoLights.push(rectLight16);

    const rectLight17 = new THREE.RectAreaLight( 0xFFFF00, 1, 3, 5 );
    rectLight17.position.set( 8.3, 21.5, -67.1 );
    rectLight17.lookAt( -1000, 22, -14.5 );
    rectLight17.userData.originalIntensity = intensity * 2.5;
    scene.add( rectLight17 );
    this.mcdoLights.push(rectLight17);

    const rectLight18 = new THREE.RectAreaLight( 0xFFFF00, 1, 3, 5 );
    rectLight18.position.set( 8.3, 21.5, -55.2 );
    rectLight18.lookAt( -1000, 22, -14.5 );
    rectLight18.userData.originalIntensity = intensity * 2.5;
    scene.add( rectLight18 );
    this.mcdoLights.push(rectLight18);

    const rectLight19 = new THREE.RectAreaLight( 0xFFFFFF, 2, 13, 3 );
    rectLight19.position.set( -22, 21, -40 );
    rectLight19.lookAt( 1000, 21, -40 );
    rectLight19.userData.originalIntensity = intensity * 2.5;
    scene.add( rectLight19 );
    this.mcdoLights.push(rectLight19);
  }

  storeOriginalMaterials(scene, lightObjects) {
    lightObjects.forEach(lightName => {
      const lightMesh = scene.getObjectByName(lightName);
      if (lightMesh && lightMesh.material) {
        if (Array.isArray(lightMesh.material)) {
          this.originalMaterials[lightName] = lightMesh.material.map(mat => ({
            color: mat.color.clone(),
            emissive: mat.emissive ? mat.emissive.clone() : new this.THREE.Color(0x000000),
            emissiveIntensity: mat.emissiveIntensity || 0
          }));
        } else {
          this.originalMaterials[lightName] = {
            color: lightMesh.material.color.clone(),
            emissive: lightMesh.material.emissive ? lightMesh.material.emissive.clone() : new this.THREE.Color(0x000000),
            emissiveIntensity: lightMesh.material.emissiveIntensity || 0
          };
        }
      }
    });
  }

  storeOriginalMaterials2(scene, lightObjects) {
    lightObjects.forEach(lightName => {
      const obj = scene.getObjectByName(lightName);
      if (obj) {
        this.storeObjectMaterials(obj, lightName, this.originalMaterials2);
        obj.traverse(child => {
          if (child !== obj && child.material) {
            this.storeObjectMaterials(child, child.name || `${lightName}_child`, this.originalMaterials2);
          }
        });
      }
    });
  }

  storeOriginalMaterials3(scene, lightObjects) {
    lightObjects.forEach(lightName => {
      const obj = scene.getObjectByName(lightName);
      if (obj) {
        this.storeObjectMaterials(obj, lightName, this.originalMaterials3);
        obj.traverse(child => {
          if (child !== obj && child.material) {
            this.storeObjectMaterials(child, child.name || `${lightName}_child`, this.originalMaterials3);
          }
        });
      }
    });
  }

  storeObjectMaterials(object, storageKey, targetStorage) {
    if (object.material) {
      if (Array.isArray(object.material)) {
        targetStorage[storageKey] = object.material.map(mat => ({
          color: mat.color.clone(),
          emissive: mat.emissive ? mat.emissive.clone() : new this.THREE.Color(0x000000),
          emissiveIntensity: mat.emissiveIntensity || 0,
          map: mat.map,
          transparent: mat.transparent,
          opacity: mat.opacity
        }));
      } else {
        targetStorage[storageKey] = {
          color: object.material.color.clone(),
          emissive: object.material.emissive ? object.material.emissive.clone() : new this.THREE.Color(0x000000),
          emissiveIntensity: object.material.emissiveIntensity || 0,
          map: object.material.map,
          transparent: object.material.transparent,
          opacity: object.material.opacity
        };
      }
    }
  }

  turnOnMcdoLights() {
    this.mcdoLights.forEach(light => {
      light.intensity = light.userData.originalIntensity;
    });
  }

  turnOffMcdoLights() {
    this.mcdoLights.forEach(light => {
      light.intensity = 0;
    });
  }

  turnOnMcdoLightsFade() {
    this.mcdoLights.forEach(light => {
      gsap.to(light, {
        intensity: light.userData.originalIntensity,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  turnOffMcdoLightsFade() {
    this.mcdoLights.forEach(light => {
      gsap.to(light, {
        intensity: 0,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  turnOnChatimeLights() {
    this.chatimeLights.forEach(light => {
      light.intensity = light.userData.originalIntensity;
    });
  }

  turnOffChatimeLights() {
    this.chatimeLights.forEach(light => {
      light.intensity = 0;
    });
  }

  turnOnChatimeLightsFade() {
    this.chatimeLights.forEach(light => {
      gsap.to(light, {
        intensity: light.userData.originalIntensity,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  turnOffChatimeLightsFade() {
    this.chatimeLights.forEach(light => {
      gsap.to(light, {
        intensity: 0,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  turnOffMixueLightsFade() {
    this.mixueLights.forEach(light => {
      gsap.to(light, {
        intensity: 0,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  turnOffMainLightsFade() {
    this.mainLights.forEach(light => {
      gsap.to(light, {
        intensity: 0,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  turnOnMixueLightsFade() {
    this.mixueLights.forEach(light => {
      gsap.to(light, {
        intensity: light.userData.originalIntensity,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  turnOnMainLightsFade() {
    this.mainLights.forEach(light => {
      gsap.to(light, {
        intensity: light.userData.originalIntensity,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  turnOffMixueLights() {
    this.mixueLights.forEach(light => {
      light.intensity = 0;
    });
  }

  turnOffMainLights() {
    this.mainLights.forEach(light => {
      light.intensity = 0;
    });
  }

  turnOnMixueLights() {
    this.mixueLights.forEach(light => {
      light.intensity = light.userData.originalIntensity;
    });
  }

  turnOnMainLights() {
    this.mainLights.forEach(light => {
      light.intensity = light.userData.originalIntensity;
    });
  }

  // Light objects arrays for mesh materials (passed from main.js)
  setLightObjects(lightObjects, lightObjects2, lightObjects3) {
    this.lightObjects = lightObjects;
    this.lightObjects2 = lightObjects2;
    this.lightObjects3 = lightObjects3;
  }

  // Set scene reference for getting objects by name
  setScene(scene) {
    this.scene = scene;
  }

  // Get all rect lights combined
  getAllRectLights() {
    return [...this.mixueLights, ...this.mainLights, ...this.chatimeLights, ...this.mcdoLights];
  }

  // Store original intensities for all lights
  storeOriginalIntensities() {
    this.getAllRectLights().forEach(light => {
      light.userData.originalIntensity = light.intensity;
    });
  }

  lightOn(day, frommixue, fromchatime, frommcdo) {
    if (day === false) {
      if (frommixue === true) {
        this.turnOnMixueLights();
      } else if (fromchatime === true) {
        this.turnOnChatimeLights();
      } else if (frommcdo === true) {
        this.turnOnMcdoLights();
      }
    }
    if (frommixue === true) {
      this.lightObjects.forEach(lightName => {
        const lightMesh = this.scene.getObjectByName(lightName);
        const original = this.originalMaterials[lightName];
        if (lightMesh && lightMesh.material && original) {
          if (Array.isArray(lightMesh.material)) {
            lightMesh.material.forEach((mat, index) => {
              if (original[index]) {
                mat.color.setRGB(original[index].color.r, original[index].color.g, original[index].color.b);
                if (mat.emissive) {
                  mat.emissive.setRGB(original[index].emissive.r, original[index].emissive.g, original[index].emissive.b);
                }
                mat.emissiveIntensity = original[index].emissiveIntensity;
                mat.needsUpdate = true;
              }
            });
          } else {
            lightMesh.material.color.setRGB(original.color.r, original.color.g, original.color.b);
            if (lightMesh.material.emissive) {
              lightMesh.material.emissive.setRGB(original.emissive.r, original.emissive.g, original.emissive.b);
            }
            lightMesh.material.emissiveIntensity = original.emissiveIntensity;
            lightMesh.material.needsUpdate = true;
          }
        }
      });
    } 
    else if (fromchatime === true) {
      this.forceLightObjectsRestore();
    } else if (frommcdo === true) {
      this.forceLightObjectsRestore3();
    }
  }

  lightOff(frommixue, fromchatime, frommcdo) {
    if (frommixue === true) {
      this.turnOffMixueLights();
    } else if (fromchatime === true) {
      this.turnOffChatimeLights();
    } else if (frommcdo === true) {
      this.turnOffMcdoLights();
    } else {
      this.turnOffMainLights();
    }
    if (frommixue === true) {
      this.lightObjects.forEach(lightName => {
        const lightMesh = this.scene.getObjectByName(lightName);
        if (lightMesh && lightMesh.material) {
          if (Array.isArray(lightMesh.material)) {
            lightMesh.material.forEach(mat => {
              mat.color.setRGB(0, 0, 0);
              if (mat.emissive) {
                mat.emissive.setRGB(0, 0, 0);
              }
              mat.emissiveIntensity = 0;
              mat.needsUpdate = true;
            });
          } else {
            lightMesh.material.color.setRGB(0, 0, 0);
            if (lightMesh.material.emissive) {
              lightMesh.material.emissive.setRGB(0, 0, 0);
            }
            lightMesh.material.emissiveIntensity = 0;
            lightMesh.material.needsUpdate = true;
          }
        }
      });
    } 
    if (fromchatime === true) {
      this.forceLightObjectsBlack(fromchatime, frommcdo);
    }
    if (frommcdo === true) {
      this.forceLightObjectsBlack(fromchatime, frommcdo);
    }
  }

  forceLightObjectsBlack(fromchatime, frommcdo) {
    if (fromchatime === true) {
      this.lightObjects2.forEach(lightName => {
        const obj = this.scene.getObjectByName(lightName);
        if (obj) {
          if (obj.material) {
            this.setToBlack(obj);
          }
          obj.traverse(child => {
            if (child.material && child !== obj) {
              this.setToBlack(child);
            }
          });
        }
      });
    } else if (frommcdo === true) {
      this.lightObjects3.forEach(lightName => {
        const obj = this.scene.getObjectByName(lightName);
        if (obj) {
          if (obj.material) {
            this.setToBlack(obj);
          }
          obj.traverse(child => {
            if (child.material && child !== obj) {
              this.setToBlack(child);
            }
          });
        }
      });
    }
  }

  setToBlack(object) {
    if (Array.isArray(object.material)) {
      object.material.forEach(mat => {
        mat.color.setRGB(0, 0, 0);
        if (mat.emissive) mat.emissive.setRGB(0, 0, 0);
        mat.emissiveIntensity = 0;
        mat.needsUpdate = true;
      });
    } else {
      object.material.color.setRGB(0, 0, 0);
      if (object.material.emissive) object.material.emissive.setRGB(0, 0, 0);
      object.material.emissiveIntensity = 0;
      object.material.needsUpdate = true;
    }
  }

  forceLightObjectsRestore() {
    this.lightObjects2.forEach(lightName => {
      const obj = this.scene.getObjectByName(lightName);
      if (obj) {
        this.restoreObjectMaterials(obj, lightName, this.originalMaterials2);
        obj.traverse(child => {
          if (child !== obj && child.material) {
            this.restoreObjectMaterials(child, child.name || `${lightName}_child`, this.originalMaterials2);
          }
        });
      }
    });
  }

  forceLightObjectsRestore3() {
    this.lightObjects3.forEach(lightName => {
      const obj = this.scene.getObjectByName(lightName);
      if (obj) {
        this.restoreObjectMaterials(obj, lightName, this.originalMaterials3);
        obj.traverse(child => {
          if (child !== obj && child.material) {
            this.restoreObjectMaterials(child, child.name || `${lightName}_child`, this.originalMaterials3);
          }
        });
      }
    });
  }

  restoreObjectMaterials(object, storageKey, sourceStorage) {
    const originalMat = sourceStorage[storageKey];
    if (originalMat && object.material) {
      if (Array.isArray(object.material)) {
        object.material.forEach((mat, index) => {
          if (originalMat[index]) {
            mat.color.copy(originalMat[index].color);
            if (mat.emissive && originalMat[index].emissive) {
              mat.emissive.copy(originalMat[index].emissive);
            }
            mat.emissiveIntensity = originalMat[index].emissiveIntensity;
            mat.map = originalMat[index].map;
            mat.transparent = originalMat[index].transparent;
            mat.opacity = originalMat[index].opacity;
            mat.needsUpdate = true;
          }
        });
      } else {
        object.material.color.copy(originalMat.color);
        if (object.material.emissive && originalMat.emissive) {
          object.material.emissive.copy(originalMat.emissive);
        }
        object.material.emissiveIntensity = originalMat.emissiveIntensity;
        object.material.map = originalMat.map;
        object.material.transparent = originalMat.transparent;
        object.material.opacity = originalMat.opacity;
        object.material.needsUpdate = true;
      }
    }
  }

  // Performance Mode: Disable all area lights (they're very expensive to render)
  disableAreaLights() {
    this.getAllRectLights().forEach(light => {
      light.visible = false;
    });
  }

  // Re-enable area lights
  enableAreaLights() {
    this.getAllRectLights().forEach(light => {
      light.visible = true;
    });
  }

  // ============================================
  // GENERIC BUILDING LIGHT METHODS
  // These use building ID ("1", "2", "3", etc.) instead of hardcoded names
  // ============================================

  // Get lights array for a building by ID
  getBuildingLights(buildingId) {
    switch (buildingId) {
      case "1": return this.mixueLights;
      case "2": return this.chatimeLights;
      case "3": return this.mcdoLights;
      default: return [];
    }
  }

  // Get light objects array for a building by ID
  getBuildingLightObjects(buildingId) {
    switch (buildingId) {
      case "1": return this.lightObjects || [];
      case "2": return this.lightObjects2 || [];
      case "3": return this.lightObjects3 || [];
      default: return [];
    }
  }

  // Get original materials storage for a building by ID
  getBuildingOriginalMaterials(buildingId) {
    switch (buildingId) {
      case "1": return this.originalMaterials;
      case "2": return this.originalMaterials2;
      case "3": return this.originalMaterials3;
      default: return {};
    }
  }

  // Generic turn on building lights
  turnOnBuildingLights(buildingId) {
    const lights = this.getBuildingLights(buildingId);
    lights.forEach(light => {
      light.intensity = light.userData.originalIntensity;
    });
  }

  // Generic turn off building lights
  turnOffBuildingLights(buildingId) {
    const lights = this.getBuildingLights(buildingId);
    lights.forEach(light => {
      light.intensity = 0;
    });
  }

  // Generic turn on building lights with fade
  turnOnBuildingLightsFade(buildingId) {
    const lights = this.getBuildingLights(buildingId);
    lights.forEach(light => {
      gsap.to(light, {
        intensity: light.userData.originalIntensity,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  // Generic turn off building lights with fade
  turnOffBuildingLightsFade(buildingId) {
    const lights = this.getBuildingLights(buildingId);
    lights.forEach(light => {
      gsap.to(light, {
        intensity: 0,
        duration: 1.0,
        ease: "power2.inOut"
      });
    });
  }

  // Generic light on for building (replaces lightOn with boolean flags)
  lightOnForBuilding(day, buildingId) {
    if (day === false) {
      this.turnOnBuildingLights(buildingId);
    }
    
    const lightObjects = this.getBuildingLightObjects(buildingId);
    const originalMaterials = this.getBuildingOriginalMaterials(buildingId);
    
    lightObjects.forEach(lightName => {
      const lightMesh = this.scene.getObjectByName(lightName);
      const original = originalMaterials[lightName];
      if (lightMesh && lightMesh.material && original) {
        if (Array.isArray(lightMesh.material)) {
          lightMesh.material.forEach((mat, index) => {
            if (original[index]) {
              mat.color.setRGB(original[index].color.r, original[index].color.g, original[index].color.b);
              if (mat.emissive) {
                mat.emissive.setRGB(original[index].emissive.r, original[index].emissive.g, original[index].emissive.b);
              }
              mat.emissiveIntensity = original[index].emissiveIntensity;
              mat.needsUpdate = true;
            }
          });
        } else {
          lightMesh.material.color.setRGB(original.color.r, original.color.g, original.color.b);
          if (lightMesh.material.emissive) {
            lightMesh.material.emissive.setRGB(original.emissive.r, original.emissive.g, original.emissive.b);
          }
          lightMesh.material.emissiveIntensity = original.emissiveIntensity;
          lightMesh.material.needsUpdate = true;
        }
      }
    });
  }

  // Generic light off for building (replaces lightOff with boolean flags)
  lightOffForBuilding(buildingId) {
    this.turnOffBuildingLights(buildingId);
    
    const lightObjects = this.getBuildingLightObjects(buildingId);
    
    lightObjects.forEach(lightName => {
      const lightMesh = this.scene.getObjectByName(lightName);
      if (lightMesh && lightMesh.material) {
        if (Array.isArray(lightMesh.material)) {
          lightMesh.material.forEach(mat => {
            mat.color.setRGB(0, 0, 0);
            if (mat.emissive) {
              mat.emissive.setRGB(0, 0, 0);
            }
            mat.emissiveIntensity = 0;
            mat.needsUpdate = true;
          });
        } else {
          lightMesh.material.color.setRGB(0, 0, 0);
          if (lightMesh.material.emissive) {
            lightMesh.material.emissive.setRGB(0, 0, 0);
          }
          lightMesh.material.emissiveIntensity = 0;
          lightMesh.material.needsUpdate = true;
        }
      }
    });
  }
}