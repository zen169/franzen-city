// Animation Manager Module
// gsap and THREE are loaded as globals via script tags in index.html

export class AnimationManager {
  constructor(scene, soundManager, contentPackLoader = null) {
    this.scene = scene;
    this.soundManager = soundManager;
    this.contentPackLoader = contentPackLoader;
    this.isCharacterReady = true;
    this.dancing = false;
    // Store idle animation timelines for cleanup
    this.idleAnimations = [];
    this.idleAnimationsEnabled = true;  // Enabled by default
    
    // Per-mesh animation tracking to prevent spam clicks
    // Maps meshID -> { timeline, originalPosition, originalScale }
    this.activeAnimations = new Map();
    
    // DIRECT mesh references (not names) - set by main.js after loading
    this.characterMeshes = {
      base: null,
      sitting: null,
      dancing: null,
      biking: null,
      danceHead: null
    };
    
    // Character mesh names - dynamically set based on character number
    this.charNames = contentPackLoader?.getCharacterMeshNames(1) || {
      base: 'character_1',
      sitting: 'character_1_sit',
      dancing: 'character_1_dance',
      biking: 'character_1_bike',
      danceHead: 'character_1_dance_head'
    };
  }
  
  // Check if a mesh is currently animating (prevents spam clicks)
  isMeshAnimating(meshID) {
    return this.activeAnimations.has(meshID);
  }
  
  // Start tracking an animation for a mesh - stores original state to restore properly
  startMeshAnimation(meshID, mesh, timeline) {
    // If already animating, kill old animation and restore state first
    if (this.activeAnimations.has(meshID)) {
      const prev = this.activeAnimations.get(meshID);
      if (prev.timeline) prev.timeline.kill();
      // Restore to ORIGINAL values (not mid-animation values)
      mesh.position.set(prev.originalPosition.x, prev.originalPosition.y, prev.originalPosition.z);
      mesh.scale.set(prev.originalScale.x, prev.originalScale.y, prev.originalScale.z);
    }
    const originalScale = mesh.userData?.originalScale || {
      x: mesh.scale.x, y: mesh.scale.y, z: mesh.scale.z
    };
    this.activeAnimations.set(meshID, {
      timeline,
      originalPosition: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z },
      originalScale: { ...originalScale }
    });
  }
  
  // End tracking for a mesh animation
  endMeshAnimation(meshID) {
    this.activeAnimations.delete(meshID);
  }
  
  // Get stored original position for a mesh (safe from mid-animation capture)
  getOriginalState(meshID) {
    return this.activeAnimations.get(meshID) || null;
  }
  
  // Set DIRECT mesh references (critical for avoiding duplicate mesh issues)
  setCharacterMeshes(meshes) {
    this.characterMeshes = { ...this.characterMeshes, ...meshes };
  }
  
  // Helper to get mesh by name from scene
  getMesh(name) {
    // First check direct references
    for (const [key, mesh] of Object.entries(this.characterMeshes)) {
      if (mesh && mesh.name === name) {
        return mesh;
      }
    }
    // Fallback to scene search
    return this.scene.getObjectByName(name);
  }
  
  // Get character mesh by type (uses direct reference)
  getCharacterMesh(type) {
    return this.characterMeshes[type] || null;
  }

  // Set content pack loader if not provided in constructor
  setContentPackLoader(loader) {
    this.contentPackLoader = loader;
    this.charNames = loader?.getCharacterMeshNames(1) || this.charNames;
  }

  // Update character names for a different character number
  setCharacterNumber(charNum) {
    this.charNames = {
      base: `character_${charNum}`,
      sitting: `character_${charNum}_sit`,
      dancing: `character_${charNum}_dance`,
      biking: `character_${charNum}_bike`,
      danceHead: `character_${charNum}_dance_head`
    };
  }

  // Set the ACTUAL mesh names found in the loaded GLB
  // This is critical because character_2.glb might have meshes named character_1
  setActualCharacterNames(foundNames) {
    if (foundNames.base) this.charNames.base = foundNames.base;
    if (foundNames.sitting) this.charNames.sitting = foundNames.sitting;
    if (foundNames.dancing) this.charNames.dancing = foundNames.dancing;
    if (foundNames.biking) this.charNames.biking = foundNames.biking;
    if (foundNames.danceHead) this.charNames.danceHead = foundNames.danceHead;
  }

  // Toggle idle animations for performance
  setIdleAnimationsEnabled(enabled) {
    this.idleAnimationsEnabled = enabled;
    this.idleAnimations.forEach(tl => {
      if (enabled) {
        tl.resume();
      } else {
        tl.pause();
      }
    });
  }

  playSound(soundName) {
    if (this.soundManager && !this.soundManager.isMuted) {
      this.soundManager.play(soundName);
    }
  }

  jumpCharacter(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return false;
    // Prevent spam - if this mesh is already animating, ignore
    if (this.isMeshAnimating(meshID)) return false;
    
    const jumpDuration = 0.5;
    const originalScale = mesh.userData?.originalScale || {
      x: mesh.scale.x, y: mesh.scale.y, z: mesh.scale.z
    };
    const originalY = mesh.position.y;
    // Jump height based on model height (1.8x the model's scale.y)
    const jumpHeight = originalScale.y * 1.8;
    // Dynamic stretch intensity based on model height
    const heightRef = 2.4;
    const intensityFactor = Math.min(1.0, heightRef / Math.max(originalScale.y, 0.1));
    const stretchMult = 1.0 + (1.0 * intensityFactor);
    const squashMult = 1.0 - (0.2 * intensityFactor);
    
    // Restore to clean original state before starting
    mesh.position.y = originalY;
    mesh.scale.set(originalScale.x, originalScale.y, originalScale.z);
    
    const t1 = gsap.timeline({
      onComplete: () => { this.endMeshAnimation(meshID); }
    });
    this.startMeshAnimation(meshID, mesh, t1);
    
    t1.to(mesh.position, {
      y: originalY + jumpHeight,
      duration: jumpDuration * 0.5,
      ease: "power2.out",
    });
    t1.to(mesh.rotation, {
      y: mesh.rotation.y + Math.PI * 2,
      duration: jumpDuration * 1.5,
      ease: "power2.inout",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y * stretchMult,
      x: originalScale.x * squashMult,
      z: originalScale.z * squashMult,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.45,
      ease: "power2.in",
    }, jumpDuration * 0.25);
    t1.to(mesh.position, {
      y: originalY,
      duration: jumpDuration * 0.5,
      ease: "power2.in",
    }, "<");
    return true;
  }

  jumpCharacter2(meshID) {
    if (!this.isCharacterReady) return false;
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return false;
    // Prevent spam
    if (this.isMeshAnimating(meshID)) return false;
    
    const jumpDuration = 0.8;
    const originalScale = mesh.userData?.originalScale || {
      x: mesh.scale.x, y: mesh.scale.y, z: mesh.scale.z
    };
    // Dynamic stretch intensity based on model height
    const heightRef = 2.4;
    const intensityFactor = Math.min(1.0, heightRef / Math.max(originalScale.y, 0.1));
    const stretchMult = 1.0 + (1.0 * intensityFactor);
    const squashMult = 1.0 - (0.2 * intensityFactor);
    const widenMult = 1.0 + (0.3 * intensityFactor);
    
    this.isCharacterReady = false;
    // Restore to clean original state
    const originalY = mesh.position.y;
    mesh.scale.set(originalScale.x, originalScale.y, originalScale.z);
    // Jump height based on model height (1.8x)
    const jumpHeight = originalScale.y * 1.8;
    
    const t1 = gsap.timeline({
      onComplete: () => {
        this.isCharacterReady = true;
        this.endMeshAnimation(meshID);
      }
    });
    this.startMeshAnimation(meshID, mesh, t1);
    
    t1.to(mesh.position, {
      y: originalY + jumpHeight,
      ease: "power2.out",
    });
    t1.to(mesh.scale, {
      y: originalScale.y * stretchMult,
      x: originalScale.x * squashMult,
      z: originalScale.z * squashMult,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.45,
      ease: "power2.in",
    }, jumpDuration * 0.25);
    t1.to(mesh.position, {
      y: originalY,
      duration: jumpDuration * 0.40,
      ease: "power2.in",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y * squashMult,
      x: originalScale.x * widenMult,
      z: originalScale.z * widenMult,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, jumpDuration * 0.60);
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.25,
      ease: "power2.inout",
    }, jumpDuration * 0.85);
    return true;
  }

  jumpCharacter3(meshID) {
    if (!this.isCharacterReady) return false;
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return false;
    // Prevent spam
    if (this.isMeshAnimating(meshID)) return false;
    
    const jumpDuration = 0.8;
    const originalScale = mesh.userData?.originalScale || {
      x: mesh.scale.x, y: mesh.scale.y, z: mesh.scale.z
    };
    // Restore to clean original state
    mesh.scale.set(originalScale.x, originalScale.y, originalScale.z);
    const originalPosition = {
      x: mesh.position.x, y: mesh.position.y, z: mesh.position.z
    };
    const originalRotation = { x: mesh.rotation.x };
    // Jump height based on model height (1.8x)
    const jumpHeight = originalScale.y * 1.8;
    // Dynamic stretch intensity based on model height
    const heightRef = 2.4;
    const intensityFactor = Math.min(1.0, heightRef / Math.max(originalScale.y, 0.1));
    const squashDown = 1.0 - (0.4 * intensityFactor);
    const squashWiden = 1.0 + (0.2 * intensityFactor);
    const landSquash = 1.0 - (0.2 * intensityFactor);
    const landWiden = 1.0 + (0.3 * intensityFactor);
    
    this.isCharacterReady = false;
    const t1 = gsap.timeline({
      onComplete: () => {
        this.isCharacterReady = true;
        this.endMeshAnimation(meshID);
      }
    });
    this.startMeshAnimation(meshID, mesh, t1);
    
    t1.to(mesh.scale, {
      y: originalScale.y * squashDown,
      x: originalScale.x * squashWiden,
      z: originalScale.z * squashWiden,
      duration: jumpDuration * 0.4,
      ease: "power2.out",
    });
    t1.to(mesh.rotation, {
      x: originalRotation.x - Math.PI * 0.1,
      duration: jumpDuration * 0.3,
      ease: "power2.out",
    }, "<");
    t1.to(mesh.position, {
      y: originalPosition.y + jumpHeight,
      duration: jumpDuration,
      ease: "power2.out",
    });
    t1.to(mesh.rotation, {
      x: originalRotation.x + Math.PI * 2,
      duration: jumpDuration * 0.8,
      ease: "power2.out",
    }, jumpDuration * 0.50);
    t1.to(mesh.position, {
      y: originalPosition.y,
      duration: jumpDuration * 0.3,
      ease: "power2.in",
    });
    t1.to(mesh.scale, {
      y: originalScale.y * landSquash,
      x: originalScale.x * landWiden,
      z: originalScale.z * landWiden,
      duration: jumpDuration * 0.2,
      ease: "power2.out",
    });
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.1,
      ease: "power2.inout",
    });
    return true;
  }

  shake(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
    const jumpDuration = 0.8;
    // Use stored original scale if available (prevents squoosh from animation conflicts)
    const originalScale = mesh.userData?.originalScale || {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    this.isCharacterReady = false;
    const t1 = gsap.timeline();
    t1.to(mesh.rotation, {
      y: mesh.rotation.y + Math.PI * 2,
      duration: jumpDuration * 0.45,
      ease: "power2.in",
    });
    t1.to(mesh.scale, {
      y: originalScale.y * 0.8,
      x: originalScale.x * 0.8,
      z: originalScale.z * 0.8,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.45,
      ease: "power2.in",
    }, jumpDuration * 0.25);
    t1.to(mesh.position, {
      y: mesh.position.y,
      duration: jumpDuration * 0.40,
      ease: "power2.in",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y * 1.1,
      x: originalScale.x * 1.1,
      z: originalScale.z * 1.1,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, jumpDuration * 0.60);
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.25,
      ease: "power2.inout",
      onComplete: () => {
        this.isCharacterReady = true;
      }
    }, jumpDuration * 0.85);
  }

  gocharacter(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    const charac = this.scene.getObjectByName("Character");
    const jumpDuration = 1.0;
    const originalScale = {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    const t1 = gsap.timeline({
      onUpdate: () => {
        const direction = new THREE.Vector3();
        direction.set(
          charac.position.x - mesh.position.x, 
          0,
          charac.position.z - mesh.position.z
        ).normalize();
        const targetPosition = new THREE.Vector3();
        targetPosition.copy(mesh.position).sub(direction);
        targetPosition.y = mesh.position.y;
        mesh.lookAt(targetPosition);
      }
    });
    t1.to(mesh.position, {
      y: mesh.position.y * 1.4,
      x: mesh.position.x + (charac.position.x - mesh.position.x) * 0.5,
      z: mesh.position.z + (charac.position.z - mesh.position.z) * 0.5,
      ease: "power2.out",
    });
    t1.to(mesh.scale, {
      y: originalScale.y * 2.0,
      x: originalScale.x * 0.6,
      z: originalScale.z * 0.6,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.45,
      ease: "power2.in",
    }, jumpDuration * 0.25);
    t1.to(mesh.position, {
      y: 22,
      x: charac.position.x,
      z: charac.position.z,
      duration: jumpDuration * 0.40,
      ease: "power2.in",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y * 0.5,
      x: originalScale.x * 1.6,
      z: originalScale.z * 1.6,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, jumpDuration * 0.60);
    t1.to(mesh.scale, {
      y: originalScale.y * 0,
      x: originalScale.x * 0,
      z: originalScale.z * 0,
      duration: jumpDuration * 0.25,
      ease: "power2.inout",
    }, jumpDuration * 0.85);
  }

  jumpCharacterHigh(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return;
    const jumpDuration = 1.0;
    const originalScale = mesh.userData?.originalScale || {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    this.isCharacterReady = false;
    const t1 = gsap.timeline();
    t1.to(mesh.scale, {
      y: originalScale.y * 2.0,
      x: originalScale.x * 0.6,
      z: originalScale.z * 0.6,
      duration: jumpDuration * 0.75,
      ease: "power2.inout",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y * 0.5,
      x: originalScale.x * 1.6,
      z: originalScale.z * 1.6,
      duration: jumpDuration * 0.25,
      ease: "power2.inout",
    }, jumpDuration * 0.75);
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.25,
      ease: "power2.inout",
    }, jumpDuration * 1.00);
  }

  secretreveal(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    const jumpDuration = 0.8;
    const t1 = gsap.timeline();
    t1.to(mesh.position, {
      y: mesh.position.y + 7,
    }, {
      duration: jumpDuration * 0.8,
    },"<");
    t1.to(mesh.rotation, {
      y: mesh.rotation.y + Math.PI * 2,
      duration: jumpDuration * 2.0,
      ease: "power2.inout",
    },"<");
    t1.to(mesh.scale, {
      x: mesh.scale.x * 2.8,
      y: mesh.scale.y * 2.8,
      z: mesh.scale.z * 2.8,
      duration: jumpDuration * 2.0,
      ease: "power2.inout",
    },"<");
    t1.to(mesh.scale, {
      x: 0,
      y: 0,
      z: 0,
      duration: jumpDuration * 1.0,
      ease: "bounce.out",
    }, jumpDuration * 2.0);
    setTimeout(() => {
      this.soundManager.play("collectSFX");
    }, 1700);
  }

  // Generic secret reveal animation - rotates object (like opening a lid)
  // Alias: secretrevealmilktea for backward compatibility
  secretRevealRotate(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return;
    const jumpDuration = 0.8;
    const originalRotation = mesh.rotation.x;
    this.isCharacterReady = false;
    const t1 = gsap.timeline();
    t1.to(mesh.rotation, {
      x: mesh.rotation.x - 2,
      duration: jumpDuration * 0.7,
      ease: "bounce.out",
    });
    t1.to(mesh.rotation, {
      x: originalRotation,
      duration: jumpDuration * 1.0,
      ease: "bounce.out",
      onComplete: () => {
        this.isCharacterReady = true;
      }
    }, jumpDuration * 2.0);
  }
  
  // Legacy alias
  secretrevealmilktea(meshID) { this.secretRevealRotate(meshID); }

  // Generic secret reveal animation - slides object (like drawer)
  // Alias: secretrevealburger for backward compatibility
  secretRevealSlide(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return;
    const jumpDuration = 0.8;
    const originalPosition = mesh.position.z;
    this.isCharacterReady = false;
    const t1 = gsap.timeline();
    t1.to(mesh.position, {
      z: mesh.position.z + 0.01,
      duration: jumpDuration * 0.7,
      ease: "bounce.out",
    });
    t1.to(mesh.position, {
      z: originalPosition,
      duration: jumpDuration * 1.0,
      ease: "power2.out",
      onComplete: () => {
        this.isCharacterReady = true;
      }
    }, jumpDuration * 2.0);
  }
  
  // Legacy alias
  secretrevealburger(meshID) { this.secretRevealSlide(meshID); }

  binopen(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
    const jumpDuration = 0.8;
    const originalRotation = mesh.rotation.z;
    this.isCharacterReady = false;
    const t1 = gsap.timeline();
    t1.to(mesh.rotation, {
      z: mesh.rotation.z - Math.PI/2,
      duration: jumpDuration * 0.7,
      ease: "bounce.out",
    });
    t1.to(mesh.rotation, {
      z: originalRotation,
      duration: jumpDuration * 1.0,
      ease: "bounce.out",
      onComplete: () => {
        this.isCharacterReady = true;
      }
    }, jumpDuration * 3.0);
  }

  // Opens and stays open (no closing animation)
  binopenStay(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return;
    const jumpDuration = 0.8;
    this.isCharacterReady = false;
    const t1 = gsap.timeline();
    t1.to(mesh.rotation, {
      z: mesh.rotation.z - Math.PI/2,
      duration: jumpDuration * 0.7,
      ease: "bounce.out",
      onComplete: () => {
        this.isCharacterReady = true;
      }
    });
  }

  garageopen(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
    const jumpDuration = 0.8;
    const originalPosition = mesh.position.y;
    this.isCharacterReady = false;
    const t1 = gsap.timeline();
    t1.to(mesh.position, {
      y: mesh.position.y + 8,
      duration: jumpDuration * 2.0,
      ease: "sine.out",
    });
    t1.to(mesh.position, {
      y: originalPosition,
      duration: jumpDuration * 1.0,
      ease: "bounce.out",
      onComplete: () => {
        this.isCharacterReady = true;
      }
    }, jumpDuration * 3.0);
  }

  // --- openBreak: explodes outward, scales up huge, then fades away ---
  openBreak(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return;
    const originalScale = {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    const t1 = gsap.timeline();
    // Set up materials for fade
    const mats = [];
    if (mesh.material) {
      const matArr = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      matArr.forEach(mat => {
        mat.transparent = true;
        mats.push(mat);
      });
    }
    // Also handle child meshes (for groups)
    mesh.traverse(child => {
      if (child.isMesh && child !== mesh && child.material) {
        const childMats = Array.isArray(child.material) ? child.material : [child.material];
        childMats.forEach(mat => {
          mat.transparent = true;
          mats.push(mat);
        });
      }
    });
    // Quick shake
    t1.to(mesh.rotation, {
      y: mesh.rotation.y + 0.3,
      duration: 0.08,
      ease: "power2.inOut",
      yoyo: true,
      repeat: 3
    });
    // Explode outward + fade out at the same time
    t1.to(mesh.scale, {
      x: originalScale.x * 2,
      y: originalScale.y * 2,
      z: originalScale.z * 2,
      duration: 0.6,
      ease: "back.out(2)",
    });
    if (mats.length > 0) {
      mats.forEach(mat => {
        t1.to(mat, {
          opacity: 0,
          duration: 0.6,
          ease: "power2.in",
        }, "<");
      });
    }
    // After fade, hide mesh and reset
    t1.call(() => {
      mesh.visible = false;
      mesh.scale.set(originalScale.x, originalScale.y, originalScale.z);
      mats.forEach(mat => { mat.opacity = 1; });
    });
  }

  // --- collectToPlayer: item spins toward the player position and shrinks to disappear ---
  collectToPlayer(meshID, playerPosition, onCollect) {
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return;
    if (!playerPosition) {
      mesh.visible = false;
      if (onCollect) onCollect();
      return;
    }
    const duration = 0.6;
    const t1 = gsap.timeline({
      onComplete: () => {
        mesh.visible = false;
        if (onCollect) onCollect();
      }
    });
    // Move toward player position
    t1.to(mesh.position, {
      x: playerPosition.x,
      y: playerPosition.y + 1.5,
      z: playerPosition.z,
      duration: duration,
      ease: "power2.in",
    });
    // Spin rapidly while moving
    t1.to(mesh.rotation, {
      y: mesh.rotation.y + Math.PI * 6,
      duration: duration,
      ease: "power2.in",
    }, "<");
    // Shrink to 0 as it arrives
    t1.to(mesh.scale, {
      x: 0,
      y: 0,
      z: 0,
      duration: duration * 0.8,
      ease: "power2.in",
    }, "<0.15");
  }

  // --- floatUp: spins while floating up, stays at height ---
  floatUp(meshID, height) {
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return;
    const floatHeight = height != null ? height : 10;
    const duration = 1.5;
    const t1 = gsap.timeline();
    // Float upward
    t1.to(mesh.position, {
      y: mesh.position.y + floatHeight,
      duration: duration,
      ease: "power2.out",
    });
    // Spin while floating
    t1.to(mesh.rotation, {
      y: mesh.rotation.y + Math.PI * 4,
      duration: duration,
      ease: "power2.out",
    }, "<");
  }

  // --- shake2: gentle rotate left-right wobble, no spinning ---
  shake2(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return;
    // Prevent spamming — wait until animation finishes
    if (this.isMeshAnimating(meshID)) return;
    const originalRotZ = mesh.rotation.z;
    const wobble = 0.15; // radians (~8.5 degrees)
    const t1 = gsap.timeline({
      onComplete: () => this.endMeshAnimation(meshID)
    });
    this.startMeshAnimation(meshID, mesh, t1);
    t1.to(mesh.rotation, {
      z: originalRotZ + wobble,
      duration: 0.1,
      ease: "power2.inOut",
    });
    t1.to(mesh.rotation, {
      z: originalRotZ - wobble,
      duration: 0.15,
      ease: "power2.inOut",
    });
    t1.to(mesh.rotation, {
      z: originalRotZ + wobble * 0.6,
      duration: 0.12,
      ease: "power2.inOut",
    });
    t1.to(mesh.rotation, {
      z: originalRotZ - wobble * 0.3,
      duration: 0.1,
      ease: "power2.inOut",
    });
    t1.to(mesh.rotation, {
      z: originalRotZ,
      duration: 0.1,
      ease: "power2.out",
    });
  }

  // --- fallDown: drops down with configurable depth and bounce ---
  fallDown(meshID, depth) {
    const mesh = this.scene.getObjectByName(meshID);
    if (!mesh) return;
    const fallDepth = depth != null ? depth : 5;
    const duration = 0.8;
    const t1 = gsap.timeline();
    // Fall down
    t1.to(mesh.position, {
      y: mesh.position.y - fallDepth,
      duration: duration,
      ease: "bounce.out",
    });
    // Slight squash on landing
    const origScale = { x: mesh.scale.x, y: mesh.scale.y, z: mesh.scale.z };
    t1.to(mesh.scale, {
      y: origScale.y * 0.7,
      x: origScale.x * 1.2,
      z: origScale.z * 1.2,
      duration: 0.15,
      ease: "power2.out",
    }, `-=${duration * 0.15}`);
    t1.to(mesh.scale, {
      y: origScale.y,
      x: origScale.x,
      z: origScale.z,
      duration: 0.2,
      ease: "elastic.out(1, 0.5)",
    });
  }

  movebike(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    const jumpDuration = 0.8;
    const t1 = gsap.timeline();
    t1.to(mesh.position, {
      z: mesh.position.z + 15,
      duration: jumpDuration * 1.5,
      ease: "sine.out",
    });
  }

  dancing1(scene) {
    // Use direct mesh references first (avoids duplicate mesh issues)
    const head = this.characterMeshes.danceHead || this.getMesh(this.charNames.danceHead);
    const mesh = this.characterMeshes.dancing || this.getMesh(this.charNames.dancing);
    
    if (!head || !mesh) {
      return;
    }
    
    
    const t1 = gsap.timeline();
    const bodyTimeline = gsap.timeline({repeat: -1, yoyo: true});
    bodyTimeline.to(mesh.rotation, {
      x: mesh.rotation.x + 0.15,
      duration: 0.7,
      ease: "sine.inOut"
    });
    const headTimeline = gsap.timeline({repeat: -1, yoyo: true});
    headTimeline.to(head.rotation, {
      z: head.rotation.z + (Math.PI / 12),
      duration: 0.7,
      ease: "sine.inOut"
    });
    const headSideTimeline = gsap.timeline({repeat: -1, yoyo: true});
    headSideTimeline.to(head.rotation, {
      y: head.rotation.y + (Math.PI / 12),
      duration: 1.2,
      ease: "sine.inOut"
    });
    headSideTimeline.to(head.rotation, {
      y: head.rotation.y - (Math.PI / 12),
      duration: 1.2,
      ease: "sine.inOut"
    });
  }

  danceback() {
    // Use direct mesh references first (avoids duplicate mesh issues)
    const head = this.characterMeshes.danceHead || this.getMesh(this.charNames.danceHead);
    const mesh = this.characterMeshes.dancing || this.getMesh(this.charNames.dancing);
    
    // Kill and reset head animations
    if (head) {
      gsap.killTweensOf(head.rotation);
      gsap.to(head.rotation, {
        x: 0,
        y: 0,
        z: 0,
        duration: 0.5,
        ease: "power2.inOut"
      });
    }
    
    // Kill and reset body animations (this was missing - causing the glitch!)
    if (mesh) {
      gsap.killTweensOf(mesh.rotation);
      gsap.to(mesh.rotation, {
        x: 0,
        y: 0,
        z: 0,
        duration: 0.5,
        ease: "power2.inOut"
      });
    }
    
    // Reset dancing state
    this.dancing = false;
  }

  setupIdleAnimations() {
    // Get config from content pack
    const config = this.contentPackLoader?.getConfig() || {};
    const playableConfig = config.playableCharacters?.idle || { enabled: true, duration: 1.4, scaleY: 1.15, scaleXZ: 0.97 };
    const animalsConfig = config.animals || {};
    const npcsConfig = config.npcs || {};
    
    // === PLAYABLE CHARACTER IDLE ANIMATIONS ===
    if (playableConfig.enabled !== false) {
      const characterMeshTypes = ['base', 'sitting', 'dancing', 'biking'];
      const duration = playableConfig.duration || 1.4;
      const scaleY = playableConfig.scaleY || 1.15;
      const scaleXZ = playableConfig.scaleXZ || 0.97;
      
      characterMeshTypes.forEach((meshType) => {
        // Get mesh from direct reference first, then fallback
        let object = this.characterMeshes[meshType];
        
        // Fallback to name search if no direct reference
        if (!object) {
          const newName = this.charNames[meshType];
          object = this.scene.getObjectByName(newName);
        }
        
        if (object) {
          const originalScale = object.userData?.originalScale || {
            x: object.scale.x, y: object.scale.y, z: object.scale.z
          };
          
          object.scale.set(originalScale.x, originalScale.y, originalScale.z);
          
          const objectTimeline = gsap.timeline({
            repeat: -1,
            yoyo: true,
            paused: !this.idleAnimationsEnabled,
            onStart: () => { object.scale.set(originalScale.x, originalScale.y, originalScale.z); }
          });
          objectTimeline.to(object.scale, {
            y: originalScale.y * scaleY,
            x: originalScale.x * scaleXZ,
            z: originalScale.z * scaleXZ,
            duration: duration,
            ease: "sine.inOut"
          });
          this.idleAnimations.push(objectTimeline);
        }
      });
    }
    
    // === NPC IDLE ANIMATIONS (from config) ===
    let npcIndex = 0;
    for (const [key, npcData] of Object.entries(npcsConfig)) {
      if (key.startsWith('_')) continue; // Skip comments
      if (npcData.idle === false) continue; // Skip if idle disabled
      
      const meshName = npcData.meshName || key;
      const object = this.scene.getObjectByName(meshName);
      
      if (object) {
        const originalScale = { x: object.scale.x, y: object.scale.y, z: object.scale.z };
        const duration = npcData.idleDuration || 1.8;
        const intensity = npcData.idleIntensity || 0.06;
        
        const objectTimeline = gsap.timeline({
          repeat: -1,
          yoyo: true,
          delay: npcIndex * 0.3,
          paused: !this.idleAnimationsEnabled,
          onStart: () => { object.scale.set(originalScale.x, originalScale.y, originalScale.z); }
        });
        objectTimeline.to(object.scale, {
          y: originalScale.y * (1 + intensity),
          x: originalScale.x * (1 - intensity * 0.5),
          z: originalScale.z * (1 - intensity * 0.5),
          duration: duration,
          ease: "sine.inOut"
        });
        this.idleAnimations.push(objectTimeline);
        npcIndex++;
      }
    }
    
    // === ANIMAL IDLE ANIMATIONS (from config) ===
    let animalIndex = 0;
    for (const [key, animalData] of Object.entries(animalsConfig)) {
      if (key.startsWith('_')) continue; // Skip comments
      if (animalData.idle === false) continue; // Skip if idle disabled
      
      const meshName = animalData.meshName || key;
      const object = this.scene.getObjectByName(meshName);
      
      if (object) {
        const originalScale = { x: object.scale.x, y: object.scale.y, z: object.scale.z };
        const duration = 2.0 + (animalIndex * 0.2);
        const intensity = animalData.idleIntensity || 0.05;
        
        const objectTimeline = gsap.timeline({
          repeat: -1,
          yoyo: true,
          delay: animalIndex * 0.3,
          paused: !this.idleAnimationsEnabled,
          onStart: () => { object.scale.set(originalScale.x, originalScale.y, originalScale.z); }
        });
        objectTimeline.to(object.scale, {
          y: originalScale.y * (1 + intensity),
          x: originalScale.x * (1 - intensity * 0.5),
          z: originalScale.z * (1 - intensity * 0.5),
          duration: duration,
          ease: "sine.inOut"
        });
        this.idleAnimations.push(objectTimeline);
        animalIndex++;
      }
    }
    
    // === AUTO-DETECT animals, NPCs, and main_character meshes from the scene ===
    // Collect names already handled by config-driven sections above
    const handledNames = new Set();
    // Playable character meshes (already handled above)
    Object.values(this.characterMeshes).forEach(m => { if (m) handledNames.add(m.name); });
    // Config-driven NPCs
    for (const [key, npcData] of Object.entries(npcsConfig)) {
      if (!key.startsWith('_')) handledNames.add(npcData.meshName || key);
    }
    // Config-driven animals
    for (const [key, animalData] of Object.entries(animalsConfig)) {
      if (!key.startsWith('_')) handledNames.add(animalData.meshName || key);
    }
    // Also exclude pet_on_character variants and playable character variants
    const charNum = this.charNames?.base?.match(/\d+/)?.[0] || '1';
    const excludePatterns = [
      new RegExp(`^character_${charNum}(_sit|_dance|_bike|_dance_head)?$`, 'i'),
      new RegExp(`^pet_on_character_${charNum}(_sit|_dance|_bike)?$`, 'i'),
      /^the_bike$/i,
      /collider|trigger|ground|floor|road|grass|water|sky|light|decal|particle|helper/i,
      /^location_|^enter_|^exit_|^building_|^b\d+_/i,
      /^note_|^phone_|^tape_|^secret_|^switch_|^screen_|^item_/i,
      /^subtitle_|^spawn/i
    ];

    // Patterns that identify animals/NPCs/characters that should get idle animations
    const idleTargetPatterns = [
      /^(frog|crow|dove|duck|panda|grimace|cat|dog|bird|fish|rabbit|bunny|owl|fox|bear|deer|squirrel|butterfly|bee|turtle|penguin|chicken|pig|cow|horse|sheep|goat|monkey|elephant|lion|tiger|whale|dolphin|octopus|crab|snail|mouse|rat|bat|snake|wolf|hamster)_?\d*$/i,
      /^animal_\d+$/i,
      /^main_animal_\d+$/i,
      /^(npc|companion|villager|merchant|guard|wizard|knight|farmer|fisher)_?\d*$/i,
      /^main_character_\d+$/i,
      /^main_npc_\d+$/i,
      /^pet_\d+$/i
    ];

    // Also gather animal names from interactables config
    const interactableAnimals = config.interactables?.animals || {};
    const interactableAnimalNames = new Set();
    for (const [key, val] of Object.entries(interactableAnimals)) {
      // val could be a string (mesh name) or object
      const name = typeof val === 'string' ? val : (val.meshName || key);
      interactableAnimalNames.add(name.toLowerCase());
    }

    // Scan the scene for auto-detection
    const autoDetected = [];
    this.scene.traverse((obj) => {
      if (!obj.name || handledNames.has(obj.name)) return;
      const nameLower = obj.name.toLowerCase();

      // Skip excluded patterns
      if (excludePatterns.some(p => p.test(obj.name))) return;
      // Skip if it's not a visible object
      if (!obj.visible) return;

      // Check if matches idle target patterns or interactable animal names
      const isIdleTarget = idleTargetPatterns.some(p => p.test(obj.name)) ||
                           interactableAnimalNames.has(nameLower);

      if (isIdleTarget) {
        autoDetected.push(obj);
        handledNames.add(obj.name); // Prevent duplicates from children
      }
    });

    // Apply idle animations to auto-detected meshes
    let autoIndex = 0;
    for (const object of autoDetected) {
      const originalScale = { x: object.scale.x, y: object.scale.y, z: object.scale.z };
      const duration = 1.8 + (autoIndex * 0.15);
      const intensity = 0.06;

      const objectTimeline = gsap.timeline({
        repeat: -1,
        yoyo: true,
        delay: autoIndex * 0.25,
        paused: !this.idleAnimationsEnabled,
        onStart: () => { object.scale.set(originalScale.x, originalScale.y, originalScale.z); }
      });
      objectTimeline.to(object.scale, {
        y: originalScale.y * (1 + intensity),
        x: originalScale.x * (1 - intensity * 0.5),
        z: originalScale.z * (1 - intensity * 0.5),
        duration: duration,
        ease: "sine.inOut"
      });
      this.idleAnimations.push(objectTimeline);
      autoIndex++;
    }

  }

  // Generic chase animation - can be used for any companion/animal
  // meshName: the mesh to animate (from config)
  // soundOnJump: sound to play on each jump
  // soundOnHigh: sound for high jump
  chaseAnimal(meshName, soundOnJump = "jumpSFX", soundOnHigh = null) {
    if (!this.isCharacterReady) return;
    let delay = 0;
    const delayIncrement = 1200;
    this.isCharacterReady = false;
    
    // Chase jumps
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        this.playSound(soundOnJump);
        this.chase(meshName);
      }, delay);
      delay += delayIncrement;
    }
    
    // High jump
    setTimeout(() => {
      this.playSound(soundOnHigh || soundOnJump);
      this.jumpCharacterHigh(meshName);
    }, delay);
    delay += delayIncrement;
    
    // Return home
    setTimeout(() => {
      this.playSound(soundOnHigh || soundOnJump);
      this.animalBack(meshName);
      setTimeout(() => {
        this.isCharacterReady = true;
      }, 1000);
    }, delay);
  }

  // Legacy method - now uses generic chaseAnimal with config lookup
  chaseCharacter() {
    // Get companion config from content pack
    const config = this.contentPackLoader?.getConfig() || {};
    const companion = config.animals?.companion_1 || { meshName: "frog", sound: "frogSFX" };
    const meshName = companion.meshName || "frog";
    const sound = companion.sound || "frogSFX";
    
    this.chaseAnimal(meshName, "jumpSFX", sound);
  }

  // Generic animal return animation (replaces frogback)
  animalBack(meshName, homeName = "bush") {
    const mesh = this.scene.getObjectByName(meshName);
    const home = this.scene.getObjectByName(homeName);
    if (!mesh) return;
    
    const jumpDuration = 1.0;
    const originalScale = {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    const t1 = gsap.timeline({
      onUpdate: () => {
        if (home) {
          // Make animal look toward home while jumping back
          const awayX = mesh.position.x - (home.position.x - mesh.position.x);
          const awayZ = mesh.position.z - (home.position.z - mesh.position.z);
          mesh.lookAt(awayX, mesh.position.y, awayZ);
        }
      }
    });
    t1.to(mesh.position, {
      y: mesh.position.y * 1.4,
      duration: jumpDuration * 0.5,
      ease: "power2.out"
    });
    if (home) {
      t1.to(mesh.position, {
        x: home.position.x,
        z: home.position.z,
        duration: jumpDuration * 0.8,
        ease: "sine.inOut"
      }, 0);
    }
    t1.to(mesh.position, {
      y: home ? home.position.y : mesh.position.y * 0.7,
      duration: jumpDuration * 0.5,
      ease: "bounce.out"
    }, jumpDuration * 0.5);
    // Squash and stretch
    t1.to(mesh.scale, {
      x: originalScale.x * 0.8,
      y: originalScale.y * 1.3,
      z: originalScale.z * 0.8,
      duration: jumpDuration * 0.2,
      ease: "power2.out"
    }, 0);
    t1.to(mesh.scale, {
      x: originalScale.x,
      y: originalScale.y,
      z: originalScale.z,
      duration: jumpDuration * 0.3,
      ease: "elastic.out(1, 0.5)"
    }, jumpDuration * 0.8);
  }

  // Legacy frogback - now redirects to generic animalBack
  frogback(meshID) {
    this.animalBack(meshID, "bush");
  }

  // Legacy frogback implementation kept for backwards compatibility with existing calls
  _legacyFrogback(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    const froghome = this.scene.getObjectByName("bush");
    const jumpDuration = 1.0;
    const originalScale = {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    const t1 = gsap.timeline({
      onUpdate: () => {
        // Make frog look toward home (bush) while jumping back
        // The model's forward is opposite, so look away to actually face forward
        const awayX = mesh.position.x - (froghome.position.x - mesh.position.x);
        const awayZ = mesh.position.z - (froghome.position.z - mesh.position.z);
        mesh.lookAt(awayX, mesh.position.y, awayZ);
      }
    });
    t1.to(mesh.position, {
      y: mesh.position.y * 1.4,
      x: mesh.position.x + (froghome.position.x - mesh.position.x) * 0.5,
      z: mesh.position.z + (froghome.position.z - mesh.position.z) * 0.5,
      ease: "power2.out",
    });
    t1.to(mesh.scale, {
      y: originalScale.y * 2.0,
      x: originalScale.x * 0.6,
      z: originalScale.z * 0.6,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.45,
      ease: "power2.in",
    }, jumpDuration * 0.25);
    t1.to(mesh.position, {
      y: froghome.position.y,
      x: froghome.position.x,
      z: froghome.position.z,
      duration: jumpDuration * 0.40,
      ease: "power2.in",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y * 0.5,
      x: originalScale.x * 1.6,
      z: originalScale.z * 1.6,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, jumpDuration * 0.60);
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.25,
      ease: "power2.inout",
    }, jumpDuration * 0.85);
  }

  chase(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    // Find active character mesh dynamically
    const charac = this.characterMeshes?.base || this.scene.getObjectByName(this.charNames?.base || "character_1") || this.scene.getObjectByName("Character");
    if (!mesh || !charac) return;
    const jumpDuration = 1.0;
    const originalScale = mesh.userData?.originalScale || {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    const originalY = mesh.position.y;
    const t1 = gsap.timeline({
      onUpdate: () => {
        // Make the animal look at the character while chasing
        const awayX = mesh.position.x - (charac.position.x - mesh.position.x);
        const awayZ = mesh.position.z - (charac.position.z - mesh.position.z);
        mesh.lookAt(awayX, mesh.position.y, awayZ);
      }
    });
    t1.to(mesh.position, {
      y: mesh.position.y + (mesh.position.y * 0.4),
      x: mesh.position.x + (charac.position.x - mesh.position.x) * 0.5,
      z: mesh.position.z + (charac.position.z - mesh.position.z) * 0.5,
      ease: "power2.out",
    });
    t1.to(mesh.scale, {
      y: originalScale.y * 2.0,
      x: originalScale.x * 0.6,
      z: originalScale.z * 0.6,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.45,
      ease: "power2.in",
    }, jumpDuration * 0.25);
    t1.to(mesh.position, {
      y: charac.position.y,
      x: charac.position.x,
      z: charac.position.z,
      duration: jumpDuration * 0.40,
      ease: "power2.in",
    }, "<");
    t1.to(mesh.scale, {
      y: originalScale.y * 0.5,
      x: originalScale.x * 1.6,
      z: originalScale.z * 1.6,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, jumpDuration * 0.60);
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.25,
      ease: "power2.inout",
    }, jumpDuration * 0.85);
  }

  addSqueezeAnimation(character) {
    if (!character.instance) return;
    
    // Use stored original scale if available, otherwise use current scale
    const originalScale = character.instance.userData?.originalScale || {
      x: character.instance.scale.x,
      y: character.instance.scale.y,
      z: character.instance.scale.z
    };
    
    // Dynamic stretch intensity based on model height
    // Smaller models (scale.y < 2) get more stretch, taller models get less
    // Base reference: scaleY=2.4 was the original model, maps to intensity 1.0
    const heightRef = 2.4; // reference height where intensity = 1.0
    const intensityFactor = Math.min(1.0, heightRef / Math.max(originalScale.y, 0.1));
    const stretchY = 1.0 + (0.20 * intensityFactor);   // 1.20 for small, less for tall
    const squishY = 1.0 - (0.30 * intensityFactor);     // 0.70 for small, less for tall
    const squishWiden = 1.0 + (0.15 * intensityFactor);  // 1.15 for small
    const stretchNarrow = 1.0 - (0.15 * intensityFactor); // 0.85 for small
    
    const jumpDuration = 0.4;
    const t1 = gsap.timeline();
    
    // Squish down (use ratios of original scale)
    t1.to(character.instance.scale, {
      x: originalScale.x * squishWiden,
      y: originalScale.y * squishY,
      z: originalScale.z * (squishWiden - 0.05),
      duration: jumpDuration * 0.1,
      ease: "power2.out",
    });
    
    // Stretch up (jump)
    t1.to(character.instance.scale, {
      x: originalScale.x * stretchNarrow,
      y: originalScale.y * stretchY,
      z: originalScale.z * (stretchNarrow + 0.05),
      duration: jumpDuration * 0.3,
      ease: "power2.inout",
    });
    
    // Return to original
    t1.to(character.instance.scale, {
      x: originalScale.x,
      y: originalScale.y,
      z: originalScale.z,
      duration: jumpDuration * 0.3,
      ease: "power1.in",
    });
  }
}
