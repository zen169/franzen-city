// Animation Manager Module
// gsap and THREE are loaded as globals via script tags in index.html

export class AnimationManager {
  constructor(scene, soundManager) {
    this.scene = scene;
    this.soundManager = soundManager;
    this.isCharacterReady = true;
    this.dancing = false;
  }

  playSound(soundName) {
    if (this.soundManager && !this.soundManager.isMuted) {
      this.soundManager.play(soundName);
    }
  }

  jumpCharacter(meshID) {
    const mesh = this.scene.getObjectByName(meshID);
    const jumpDuration = 0.5;
    const t1 = gsap.timeline();
    t1.to(mesh.position, {
      y: mesh.position.y + 7,
      duration: jumpDuration * 0.5,
      ease: "power2.out",
    });
    t1.to(mesh.rotation, {
      y: mesh.rotation.y + Math.PI * 2,
      duration: jumpDuration * 1.5,
      ease: "power2.inout",
    }, "<");
    t1.to(mesh.scale, {
      y: 5.15,
      duration: jumpDuration * 0.25,
      ease: "power2.out",
    }, "<");
    t1.to(mesh.scale, {
      y: 2.4,
      duration: jumpDuration * 0.45,
      ease: "power2.in",
    }, jumpDuration * 0.25);
    t1.to(mesh.position, {
      y: 12.8,
      duration: jumpDuration * 0.5,
      ease: "power2.in",
    }, "<");
  }

  jumpCharacter2(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
    const jumpDuration = 0.8;
    const originalScale = {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    this.isCharacterReady = false;
    const t1 = gsap.timeline();
    t1.to(mesh.position, {
      y: mesh.position.y * 1.1,
      ease: "power2.out",
    });
    t1.to(mesh.scale, {
      y: originalScale.y * 2.0,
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
      y: originalScale.y * 0.8,
      x: originalScale.x * 1.3,
      z: originalScale.z * 1.3,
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

  jumpCharacter3(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
    const jumpDuration = 0.8;
    const originalScale = {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    const originalPosition = {
      x: mesh.position.x,
      y: mesh.position.y,
      z: mesh.position.z
    };
    const originalRotation = {
      x: mesh.rotation.x,
    };
    this.isCharacterReady = false;
    const t1 = gsap.timeline();
    t1.to(mesh.scale, {
      y: originalScale.y * 0.6,
      x: originalScale.x * 1.2,
      z: originalScale.z * 1.2,
      duration: jumpDuration * 0.4,
      ease: "power2.out",
    });
    t1.to(mesh.rotation, {
      x: originalRotation.x - Math.PI * 0.1,
      duration: jumpDuration * 0.3,
      ease: "power2.out",
    }, "<");
    t1.to(mesh.position, {
      y: originalPosition.y + 5,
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
      y: originalScale.y * 0.8,
      x: originalScale.x * 1.3,
      z: originalScale.z * 1.3,
      duration: jumpDuration * 0.2,
      ease: "power2.out",
    });
    t1.to(mesh.scale, {
      y: originalScale.y,
      x: originalScale.x,
      z: originalScale.z,
      duration: jumpDuration * 0.1,
      ease: "power2.inout",
      onComplete: () => {
        this.isCharacterReady = true;
      }
    });
  }

  shake(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
    const jumpDuration = 0.8;
    const originalScale = {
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
    const jumpDuration = 1.0;
    const originalScale = {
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

  secretrevealmilktea(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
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

  secretrevealburger(meshID) {
    if (!this.isCharacterReady) return;
    const mesh = this.scene.getObjectByName(meshID);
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
    const head = this.scene.getObjectByName("Character_dance_head");
    const mesh = this.scene.getObjectByName("Character_dance");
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
    const head = this.scene.getObjectByName("Character_dance_head");
    const mesh = this.scene.getObjectByName("Character_dance");
    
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
    const objectNames = ["panda","mixue", "Character", "dove", "frog", "crow", "grimace", "duck", "Character_sit", "pet_on_character", "pet_on_character_sit", "Character_dance", "pet_on_character_dance", "Character_bike", "pet_on_character_bike"];
    objectNames.forEach(name => {
      const object = this.scene.getObjectByName(name);
      if (object) {
        const originalScale = {
          x: object.scale.x,
          y: object.scale.y,
          z: object.scale.z
        };
        const duration = 1.2 + Math.random() * 0.6;
        const objectTimeline = gsap.timeline({
          repeat: -1,
          yoyo: true,
          onStart: () => {
            object.scale.set(originalScale.x, originalScale.y, originalScale.z);
          }
        });
        objectTimeline.to(object.scale, {
          y: originalScale.y * 1.2,
          x: originalScale.x * 0.95,
          z: originalScale.z * 0.95,
          duration: duration,
          ease: "sine.inOut"
        });
      }
    });
  }

  chaseCharacter() {
    if (!this.isCharacterReady) return;
    let delay = 0;
    const delayIncrement = 1200;
    this.isCharacterReady = false;
    setTimeout(() => {
      this.playSound("jumpSFX");
      this.chase("frog");
    }, delay);
    delay += delayIncrement;
    setTimeout(() => {
      this.playSound("jumpSFX");
      this.chase("frog");
    }, delay);
    delay += delayIncrement;
    setTimeout(() => {
      this.playSound("jumpSFX");
      this.chase("frog");
    }, delay);
    delay += delayIncrement;
    setTimeout(() => {
      this.playSound("frogSFX");
      this.jumpCharacterHigh("frog");
    }, delay);
    delay += delayIncrement;
    setTimeout(() => {
      this.playSound("frogSFX");
      this.frogback("frog");
      setTimeout(() => {
        this.isCharacterReady = true;
      }, 1000);
    }, delay);
  }

  frogback(meshID) {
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
    const charac = this.scene.getObjectByName("Character");
    const jumpDuration = 1.0;
    const originalScale = {
      x: mesh.scale.x,
      y: mesh.scale.y,
      z: mesh.scale.z
    };
    const t1 = gsap.timeline({
      onUpdate: () => {
        // Make the frog look at the character while chasing
        // The model's forward is opposite, so look away to face forward
        const awayX = mesh.position.x - (charac.position.x - mesh.position.x);
        const awayZ = mesh.position.z - (charac.position.z - mesh.position.z);
        mesh.lookAt(awayX, mesh.position.y, awayZ);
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
      y: 13,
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
    const jumpDuration = 0.4;
    const t1 = gsap.timeline();
    t1.to(character.instance.scale, {
      x: 0.75,
      y: 0.60,
      z: 0.95,
      duration: jumpDuration * 0.1,
      ease: "power2.out",
    });
    t1.to(character.instance.scale, {
      x: 0.55,
      y: 0.80,
      z: 0.75,
      duration: jumpDuration * 0.3,
      ease: "power2.inout",
    });
    t1.to(character.instance.scale, {
      x: 0.65,
      y: 0.65,
      z: 0.87,
      duration: jumpDuration * 0.3,
      ease: "power1.in",
    });
  }
}
