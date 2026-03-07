/**
 * BikePhysics.js
 * Handles bike acceleration, deceleration, braking, and wheel rotation
 */

export class BikePhysics {
  constructor(THREE) {
    this.THREE = THREE;
    
    // Scene references
    this.scene = null;
    this.thebikemesh = null;
    this.CharacterOnBike = null;
    
    // Speed settings
    this.MOVE_SPEED = 5;
    this.bikeMaxSpeed = this.MOVE_SPEED * 2;
    
    // Bike state
    this.bikeCurrentSpeed = 0;
    this.bikeAccelerating = false;
    this.bikeDecelerating = false;
    this.bikeBraking = false;
    this.bikeLastMoving = false;
    this.bikeAcceleration = 0;
    this.bikeSoundPlaying = false;
    
    // Direction tracking
    this.lastMoveDirection = new THREE.Vector2(0, 1);
    this.currentMoveDirection = new THREE.Vector2(0, 1);
    this.isChangingDirection = false;
    
    // Callbacks
    this.onPlaySound = null;
    this.onStopSound = null;
    this.soundManager = null;
    
    // Player velocity reference
    this.playerVelocity = new THREE.Vector3(0, 0, 0);
    this.targetRotation = 0;
    
    // Cached wheel mesh references (lazy-filled)
    this._wheelCache = null;
  }

  /**
   * Initialize with scene and bike mesh
   */
  init(scene, thebikemesh, CharacterOnBike) {
    this.scene = scene;
    this.thebikemesh = thebikemesh;
    this.CharacterOnBike = CharacterOnBike;
    this._wheelCache = null; // Invalidate wheel cache
  }

  /**
   * Set callbacks for sound
   */
  setCallbacks({ onPlaySound, onStopSound, soundManager }) {
    this.onPlaySound = onPlaySound;
    this.onStopSound = onStopSound;
    this.soundManager = soundManager;
  }

  /**
   * Update bike mesh reference (called after model loads)
   */
  setBikeMesh(thebikemesh, CharacterOnBike) {
    this.thebikemesh = thebikemesh;
    this.CharacterOnBike = CharacterOnBike;
    this._wheelCache = null; // Invalidate wheel cache
  }

  /**
   * Handle bike movement physics
   * @param {boolean} isMoving - Whether movement keys are pressed
   * @param {THREE.Vector2} moveDirection - Current movement direction
   * @param {boolean} spacePressed - Whether brake (space) is pressed
   * @param {boolean} isChangingDirection - Whether direction is changing
   * @param {number} dt - Delta time multiplier (1.0 at 60fps)
   */
  handleBikeMovement(isMoving, moveDirection, spacePressed, isChangingDirection, dt = 1) {
    this.isChangingDirection = isChangingDirection;
    
    // Handle braking
    if (spacePressed) {
      this.bikeBraking = true;
      this.bikeAccelerating = false;
    } else {
      this.bikeBraking = false;
    }
    
    // Detect start/stop of movement
    if (isMoving && !this.bikeLastMoving && !this.bikeBraking) {
      this.bikeAccelerating = true;
      this.bikeDecelerating = false;
    } else if (!isMoving && this.bikeLastMoving) {
      this.bikeDecelerating = true;
      this.bikeAccelerating = false;
      this.lastMoveDirection.copy(this.currentMoveDirection);
    }
    
    this.bikeLastMoving = isMoving;
    
    // Update direction
    if (isMoving) {
      this.currentMoveDirection.copy(moveDirection);
      this.lastMoveDirection.copy(moveDirection);
    }
    
    // Handle acceleration (dt-scaled for frame-rate independence)
    if (isMoving && !this.bikeBraking) {
      if (this.isChangingDirection && this.bikeAcceleration > 0.5) {
        this.bikeAcceleration *= Math.pow(0.98, dt);
      } else {
        this.bikeAcceleration += 0.01 * dt;
        if (this.bikeAcceleration >= 1.0) {
          this.bikeAcceleration = 1.0;
        }
      }
      this.bikeAccelerating = this.bikeAcceleration < 1.0;
    }
    // Handle braking
    else if (this.bikeBraking && this.bikeAcceleration > 0) {
      this.bikeAcceleration -= 0.04 * dt;
      if (this.bikeAcceleration <= 0) {
        this.bikeAcceleration = 0;
      }
    }
    // Handle deceleration (coasting)
    else if (!isMoving && this.bikeDecelerating && !this.bikeBraking) {
      this.bikeAcceleration -= 0.015 * dt;
      if (this.bikeAcceleration <= 0) {
        this.bikeAcceleration = 0;
        this.bikeDecelerating = false;
      }
    }
    
    // Calculate current speed
    this.bikeCurrentSpeed = this.bikeMaxSpeed * this.bikeAcceleration;
    
    // Handle bike sounds
    this.handleBikeSound();
    
    // Calculate velocity
    return this.calculateBikeVelocity(isMoving);
  }

  /**
   * Handle bike sound effects
   */
  handleBikeSound() {
    if (this.soundManager && !this.soundManager.isMuted) {
      if (this.bikeCurrentSpeed > 0.5 && !this.bikeSoundPlaying) {
        if (this.onPlaySound) this.onPlaySound("bikeSFX");
        this.bikeSoundPlaying = true;
      } else if (this.bikeCurrentSpeed <= 0.5 && this.bikeSoundPlaying) {
        if (this.onStopSound) this.onStopSound("bikeSFX");
        this.bikeSoundPlaying = false;
      }
    }
  }

  /**
   * Stop bike sound (when dismounting)
   */
  stopBikeSound() {
    if (this.bikeSoundPlaying && this.soundManager && !this.soundManager.isMuted) {
      if (this.onStopSound) this.onStopSound("bikeSFX");
      this.bikeSoundPlaying = false;
    }
  }

  /**
   * Calculate bike velocity based on current state
   */
  calculateBikeVelocity(isMoving) {
    const velocity = new this.THREE.Vector3(0, 0, 0);
    
    if (isMoving && (!this.bikeBraking)) {
      velocity.z = this.currentMoveDirection.y * this.bikeCurrentSpeed;
      velocity.x = this.currentMoveDirection.x * this.bikeCurrentSpeed;
      this.targetRotation = Math.atan2(velocity.z, -velocity.x);
    } else if ((this.bikeDecelerating || this.bikeBraking) && this.bikeCurrentSpeed > 0) {
      velocity.z = this.lastMoveDirection.y * this.bikeCurrentSpeed;
      velocity.x = this.lastMoveDirection.x * this.bikeCurrentSpeed;
    }
    
    // Small upward velocity to keep bike grounded
    if (this.bikeCurrentSpeed > 0.1) {
      velocity.y = 0.5;
    }
    
    return {
      velocity,
      targetRotation: this.targetRotation,
      bikeCurrentSpeed: this.bikeCurrentSpeed,
      bikeAcceleration: this.bikeAcceleration
    };
  }

  /**
   * Apply brake visual effects
   */
  applyBrakeVisuals(intensity) {
    if (!this.thebikemesh) return;
    const tiltAmount = intensity * 0.2;
    this.thebikemesh.rotation.z = tiltAmount;
  }

  /**
   * Build wheel cache from scene (lazy, one-time lookup)
   */
  _cacheWheels() {
    const names = [
      "bike_wheel", "bike_wheel2",
      "Wheel_Front", "Wheel_Back",
      "wheel_front", "wheel_back"
    ];
    this._wheelCache = [];
    for (let i = 0; i < names.length; i++) {
      const w = this.scene.getObjectByName(names[i]);
      if (w) this._wheelCache.push(w);
    }
  }

  rotateWheels(playerVelocity, dt = 1) {
    if (!this.scene) return;
    
    // Lazy-cache wheel refs (avoids 6x getObjectByName per frame)
    if (!this._wheelCache) this._cacheWheels();
    
    const speed = Math.sqrt(
      playerVelocity.x * playerVelocity.x +
      playerVelocity.z * playerVelocity.z
    );
    
    const rotationSpeed = speed * 0.025 * dt;
    
    for (let i = 0; i < this._wheelCache.length; i++) {
      this._wheelCache[i].rotation.z -= rotationSpeed;
    }
    
    // Apply brake visuals
    if (this.bikeBraking && this.bikeAcceleration > 0.1) {
      this.applyBrakeVisuals(this.bikeAcceleration);
    } else {
      if (this.CharacterOnBike) {
        this.CharacterOnBike.rotation.x = 0;
      }
    }
  }

  /**
   * Reset bike state (when dismounting)
   */
  reset() {
    this.bikeCurrentSpeed = 0;
    this.bikeAccelerating = false;
    this.bikeDecelerating = false;
    this.bikeBraking = false;
    this.bikeLastMoving = false;
    this.bikeAcceleration = 0;
    this.stopBikeSound();
  }

  /**
   * Get current bike state
   */
  getState() {
    return {
      bikeCurrentSpeed: this.bikeCurrentSpeed,
      bikeAcceleration: this.bikeAcceleration,
      bikeAccelerating: this.bikeAccelerating,
      bikeDecelerating: this.bikeDecelerating,
      bikeBraking: this.bikeBraking,
      bikeSoundPlaying: this.bikeSoundPlaying,
      isChangingDirection: this.isChangingDirection
    };
  }
}
