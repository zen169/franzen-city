/**
 * PlayerMovement.js
 * Handles player physics, collisions, and movement
 */

export class PlayerMovement {
  constructor(THREE) {
    this.THREE = THREE;
    
    // Scene references
    this.scene = null;
    this.character = null;
    this.playerCollider = null;
    this.colliderOctree = null;
    
    // Physics constants
    this.GRAVITY = 70;
    this.CAPSULE_RADIUS = 1;
    this.CAPSULE_HEIGHT = 5;
    this.JUMP_HEIGHT = 20;
    this.MOVE_SPEED = 5;
    
    // State
    this.playerVelocity = new THREE.Vector3(0, 0, 0);
    this.playerOnFloor = false;
    this.targetRotation = -Math.PI / 2;
    this.isChangingDirection = false;
    
    // Timing
    this.lastJumpTime = 0;
    this.lastMoveTime = 0;
    this.JUMP_COOLDOWN = 200;
    this.MOVE_COOLDOWN = 200;
    
    // Direction tracking
    this.lastMoveDirection = new THREE.Vector2(0, 1);
    this.currentMoveDirection = new THREE.Vector2(0, 1);
    
    // External state flags (synced from main)
    this.characteronbike = false;
    this.frommixue = false;
    this.fromchatime = false;
    this.frommcdo = false;
    
    // Callbacks
    this.onCameraFlip = null;
    this.onCameraFlip2 = null;
    this.onGOmain = null;
    this.onAddSqueezeAnimation = null;
    this.onPlaySound = null;
    this.soundManager = null;
  }

  /**
   * Initialize with scene objects
   */
  init(scene, character, playerCollider, colliderOctree) {
    this.scene = scene;
    this.character = character;
    this.playerCollider = playerCollider;
    this.colliderOctree = colliderOctree;
  }

  /**
   * Set callbacks for external functions
   */
  setCallbacks({ onCameraFlip, onCameraFlip2, onGOmain, onAddSqueezeAnimation, onPlaySound, soundManager }) {
    this.onCameraFlip = onCameraFlip;
    this.onCameraFlip2 = onCameraFlip2;
    this.onGOmain = onGOmain;
    this.onAddSqueezeAnimation = onAddSqueezeAnimation;
    this.onPlaySound = onPlaySound;
    this.soundManager = soundManager;
  }

  /**
   * Player collision detection
   */
  playerCollisions() {
    const result = this.colliderOctree.capsuleIntersect(this.playerCollider);
    this.playerOnFloor = false;
    
    if (result) {
      this.playerOnFloor = result.normal.y > 0;
      
      if (this.characteronbike) {
        const slopeAngle = Math.abs(result.normal.y);
        if (slopeAngle > 0.7) {
          this.playerCollider.translate(result.normal.multiplyScalar(result.depth));
        } else {
          this.playerCollider.translate(result.normal.multiplyScalar(result.depth * 0.5));
        }
      } else {
        this.playerCollider.translate(result.normal.multiplyScalar(result.depth));
      }
      
      if (this.playerOnFloor) {
        this.character.isMoving = false;
        if (!this.characteronbike) {
          this.playerVelocity.x = 0;
          this.playerVelocity.z = 0;
        }
      }
    }
  }

  /**
   * Update player position based on physics
   */
  updatePlayer(camflip) {
    if (!this.character.instance) return;
    
    // Camera auto-flip based on position
    if (this.frommixue === false && this.fromchatime === false && this.frommcdo === false) {
      if (this.character.instance.position.z > 3 && this.character.instance.position.z < 9) {
        if (camflip === false && this.onCameraFlip) {
          this.onCameraFlip();
          return;
        }
      } else if (this.character.instance.position.z < 2 && this.character.instance.position.z > -4) {
        if (camflip === true && this.onCameraFlip2) {
          this.onCameraFlip2();
          return;
        }
      }
    }
    
    // Respawn if fallen
    if (this.character.instance.position.y < -20) {
      if (this.onGOmain) this.onGOmain();
      return;
    }
    
    // Apply gravity
    if (!this.playerOnFloor) {
      this.playerVelocity.y -= this.GRAVITY * 0.035;
    }
    
    // Move player
    this.playerCollider.translate(this.playerVelocity.clone().multiplyScalar(0.035));
    this.playerCollisions();
    
    // Update character position
    this.character.instance.position.copy(this.playerCollider.start);
    this.character.instance.position.y -= this.CAPSULE_RADIUS;
    
    // Smooth rotation
    let rotationDiff = ((((this.targetRotation - this.character.instance.rotation.y) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    let rotationSpeed = this.characteronbike && this.isChangingDirection ? 0.2 : 0.15;
    this.character.instance.rotation.y += rotationDiff * rotationSpeed;
  }

  /**
   * Handle keyboard movement input
   */
  handleMovement(keys, keyMappings, bikeState) {
    if (!this.character.instance) return { isMoving: false };
    
    const { aw, ds, wd, sa } = keyMappings;
    const currentTime = Date.now();
    const canJump = currentTime - this.lastJumpTime > this.JUMP_COOLDOWN;
    let isMoving = false;
    let soundPlayed = false;
    
    const bikeMaxSpeed = this.MOVE_SPEED * 2;
    const walkSpeed = this.MOVE_SPEED;
    
    // Jump handling (walking mode)
    if (!this.characteronbike && (keys[" "] || keys["ArrowUp"]) && this.playerOnFloor && canJump) {
      if (this.onAddSqueezeAnimation) this.onAddSqueezeAnimation();
      this.playerVelocity.y = this.JUMP_HEIGHT + 3;
      if (this.soundManager && !this.soundManager.isMuted && !soundPlayed && this.onPlaySound) {
        this.onPlaySound("jump2SFX");
        soundPlayed = true;
      }
      this.lastJumpTime = currentTime;
      keys[" "] = false;
      keys["ArrowUp"] = false;
    }
    
    // Calculate movement direction
    let forwardMovement = 0;
    let rightMovement = 0;
    
    if (keys[aw]) {
      forwardMovement += 1;
      isMoving = true;
    }
    if (keys[ds]) {
      forwardMovement -= 1;
      isMoving = true;
    }
    if (keys[wd]) {
      rightMovement -= 1;
      isMoving = true;
    }
    if (keys[sa]) {
      rightMovement += 1;
      isMoving = true;
    }
    
    // Update direction vectors
    const prevMoveDirection = new this.THREE.Vector2(this.currentMoveDirection.x, this.currentMoveDirection.y);
    if (isMoving) {
      let moveVectorLength = Math.sqrt(forwardMovement * forwardMovement + rightMovement * rightMovement);
      if (moveVectorLength > 0) {
        this.currentMoveDirection.x = rightMovement / moveVectorLength;
        this.currentMoveDirection.y = forwardMovement / moveVectorLength;
        const dotProduct = prevMoveDirection.x * this.currentMoveDirection.x +
                          prevMoveDirection.y * this.currentMoveDirection.y;
        this.isChangingDirection = dotProduct < 0.8;
      }
    }
    
    // Apply movement based on mode (bike or walk)
    if (this.characteronbike) {
      // Bike movement handled by BikePhysics
      return {
        isMoving,
        forwardMovement,
        rightMovement,
        currentMoveDirection: this.currentMoveDirection.clone(),
        lastMoveDirection: this.lastMoveDirection.clone(),
        isChangingDirection: this.isChangingDirection
      };
    } else {
      // Walking movement
      if (isMoving) {
        const currentSpeed = walkSpeed;
        this.playerVelocity.z = this.currentMoveDirection.y * currentSpeed;
        this.playerVelocity.x = this.currentMoveDirection.x * currentSpeed;
        this.targetRotation = Math.atan2(this.playerVelocity.z, -this.playerVelocity.x);
        
        // Hop while walking
        if (this.playerOnFloor && currentTime - this.lastMoveTime > this.MOVE_COOLDOWN) {
          if (this.onAddSqueezeAnimation) this.onAddSqueezeAnimation();
          this.playerVelocity.y = this.JUMP_HEIGHT;
          if (this.soundManager && !this.soundManager.isMuted && !soundPlayed && this.onPlaySound) {
            this.onPlaySound("jump2SFX");
          }
          this.lastMoveTime = currentTime;
        }
      }
      
      // Save last direction
      if (isMoving) {
        this.lastMoveDirection.copy(this.currentMoveDirection);
      }
    }
    
    return { isMoving };
  }

  /**
   * Apply bike velocity from BikePhysics
   */
  applyBikeVelocity(velocity, targetRotation) {
    this.playerVelocity.copy(velocity);
    this.targetRotation = targetRotation;
  }

  /**
   * Sync external state
   */
  syncState({ characteronbike, frommixue, fromchatime, frommcdo }) {
    if (characteronbike !== undefined) this.characteronbike = characteronbike;
    if (frommixue !== undefined) this.frommixue = frommixue;
    if (fromchatime !== undefined) this.fromchatime = fromchatime;
    if (frommcdo !== undefined) this.frommcdo = frommcdo;
  }

  /**
   * Get current state
   */
  getState() {
    return {
      playerVelocity: this.playerVelocity.clone(),
      playerOnFloor: this.playerOnFloor,
      targetRotation: this.targetRotation,
      isChangingDirection: this.isChangingDirection,
      currentMoveDirection: this.currentMoveDirection.clone(),
      lastMoveDirection: this.lastMoveDirection.clone()
    };
  }

  /**
   * Reset player velocity
   */
  resetVelocity() {
    this.playerVelocity.set(0, 0, 0);
  }
}
