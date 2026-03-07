// Game Logic Module
// Handles core game mechanics: player movement, collisions, and game state
// Note: THREE is passed in constructor since this is an ES module

export class GameLogic {
  constructor(THREE) {
    this.THREE = THREE;
    
    // Scene references (set via init)
    this.scene = null;
    this.camera = null;
    this.character = null;
    this.playerCollider = null;
    this.colliderOctree = null;
    
    // Physics constants
    this.GRAVITY = 70;
    this.CAPSULE_RADIUS = 1;
    this.CAPSULE_HEIGHT = 5;
    this.JUMP_HEIGHT = 20;
    this.MOVE_SPEED = 5;
    this.JUMP_COOLDOWN = 200;
    this.MOVE_COOLDOWN = 200;
    
    // Player state
    this.playerVelocity = new THREE.Vector3();
    this.playerOnFloor = false;
    this.targetRotation = 0;
    this.lastJumpTime = 0;
    this.lastMoveTime = 0;
    
    // Bike state
    this.bikeCurrentSpeed = 0;
    this.bikeAccelerating = false;
    this.bikeDecelerating = false;
    this.bikeBraking = false;
    this.bikeLastMoving = false;
    this.bikeAcceleration = 0;
    this.bikeSoundPlaying = false;
    this.lastMoveDirection = new THREE.Vector2(0, 1);
    this.currentMoveDirection = new THREE.Vector2(0, 1);
    this.isChangingDirection = false;
    
    // Game state flags (synced from main.js)
    this.characteronbike = false;
    this.currentBuildingId = null; // New generic building state (null = main area)
    this.isInMain = true;
    this.camflip = false;
    
    // Collectible tracking - generic system
    // Tracks collected items by name (e.g., "collectible_1", "collectible_2")
    this.collectedItems = new Set();
    this.requiredCollectibles = []; // Populated from config
    this.secretfound = false;
    
    // Legacy item states (for backward compatibility)
    // These are now computed properties based on collectedItems
    this._legacyItems = {
      itemapple: false,
      itemicecream: false,
      itemmilktea: false,
      itemburger: false
    };
    
    // Callbacks
    this.onCameraFlip = null;
    this.onCameraFlip2 = null;
    this.onGOmain = null;
    this.onAddSqueezeAnimation = null;
    this.onPlaySound = null;
    this.onStopSound = null;
    this.onShowSubtitle = null;
    this.onHideSubtitle = null;
    this.soundManager = null;
  }

  // Initialize with scene objects
  init(scene, camera, character, playerCollider, colliderOctree) {
    this.scene = scene;
    this.camera = camera;
    this.character = character;
    this.playerCollider = playerCollider;
    this.colliderOctree = colliderOctree;
  }

  // Set callbacks
  setCallbacks(callbacks) {
    this.onCameraFlip = callbacks.onCameraFlip;
    this.onCameraFlip2 = callbacks.onCameraFlip2;
    this.onGOmain = callbacks.onGOmain;
    this.onAddSqueezeAnimation = callbacks.onAddSqueezeAnimation;
    this.onPlaySound = callbacks.onPlaySound;
    this.onStopSound = callbacks.onStopSound;
    this.onShowSubtitle = callbacks.onShowSubtitle;
    this.onHideSubtitle = callbacks.onHideSubtitle;
    this.soundManager = callbacks.soundManager;
  }

  // Set required collectibles from config
  setRequiredCollectibles(collectibles) {
    this.requiredCollectibles = collectibles || [];
  }

  // Collect an item
  collectItem(itemName) {
    if (!this.collectedItems.has(itemName)) {
      this.collectedItems.add(itemName);
      
      // Check if all required collectibles are found
      this.checkAllCollected();
      return true;
    }
    return false;
  }

  // Check if all required collectibles are found
  checkAllCollected() {
    if (this.secretfound) return; // Already found
    
    const allCollected = this.requiredCollectibles.every(
      item => this.collectedItems.has(item)
    );
    
    if (allCollected && this.requiredCollectibles.length > 0) {
      this.secretfound = true;
      return true;
    }
    return false;
  }

  // Get collection progress
  getCollectionProgress() {
    const collected = this.requiredCollectibles.filter(
      item => this.collectedItems.has(item)
    ).length;
    return {
      collected,
      total: this.requiredCollectibles.length,
      percentage: this.requiredCollectibles.length > 0 
        ? Math.round((collected / this.requiredCollectibles.length) * 100) 
        : 0
    };
  }

  // Sync state from main.js
  syncState(state) {
    if (state.characteronbike !== undefined) this.characteronbike = state.characteronbike;
    if (state.currentBuildingId !== undefined) this.currentBuildingId = state.currentBuildingId;
    if (state.isInMain !== undefined) this.isInMain = state.isInMain;
    if (state.camflip !== undefined) this.camflip = state.camflip;
    
    // Legacy item sync - convert to collectible system
    if (state.itemapple !== undefined && state.itemapple) this.collectedItems.add('collectible_1');
    if (state.itemicecream !== undefined && state.itemicecream) this.collectedItems.add('collectible_2');
    if (state.itemmilktea !== undefined && state.itemmilktea) this.collectedItems.add('collectible_3');
    if (state.itemburger !== undefined && state.itemburger) this.collectedItems.add('collectible_4');
  }

  // Get current state
  getState() {
    return {
      playerOnFloor: this.playerOnFloor,
      targetRotation: this.targetRotation,
      bikeCurrentSpeed: this.bikeCurrentSpeed,
      bikeAcceleration: this.bikeAcceleration,
      isChangingDirection: this.isChangingDirection,
      secretfound: this.secretfound
    };
  }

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

  updatePlayer() {
    if (!this.character.instance) return;
    
    // Camera flip logic - only when in main area
    if (this.isInMain) {
      if (this.character.instance.position.z > 3 && this.character.instance.position.z < 9) {
        if (!this.camflip && this.onCameraFlip) {
          this.onCameraFlip();
          return;
        }
      } else if (this.character.instance.position.z < 2 && this.character.instance.position.z > -4) {
        if (this.camflip && this.onCameraFlip2) {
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

  handleMovement(inputManager, characterSitMesh) {
    if (!this.character.instance) return;
    
    const currentTime = Date.now();
    const canJump = currentTime - this.lastJumpTime > this.JUMP_COOLDOWN;
    let isMoving = false;
    let soundPlayed = false;
    
    const bikeMaxSpeed = this.MOVE_SPEED * 2;
    const walkSpeed = this.MOVE_SPEED;
    
    // Jump handling
    if (!this.characteronbike && inputManager.isJumpPressed() && this.playerOnFloor && canJump) {
      if (this.onAddSqueezeAnimation) this.onAddSqueezeAnimation();
      this.playerVelocity.y = this.JUMP_HEIGHT + 3;
      if (this.soundManager && !this.soundManager.isMuted && !soundPlayed) {
        if (this.onPlaySound) this.onPlaySound("jump2SFX");
        soundPlayed = true;
      }
      this.lastJumpTime = currentTime;
      inputManager.resetJumpKeys();
    } else if (this.characteronbike && inputManager.keys[" "]) {
      this.bikeBraking = true;
      this.bikeAccelerating = false;
    } else {
      this.bikeBraking = false;
    }
    
    // Get movement from input manager
    const movement = inputManager.getMovementDirection();
    let forwardMovement = movement.forward;
    let rightMovement = movement.right;
    isMoving = inputManager.isMovementKeyPressed();
    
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
    
    // Bike physics
    if (this.characteronbike) {
      if (isMoving && !this.bikeLastMoving && !this.bikeBraking) {
        this.bikeAccelerating = true;
        this.bikeDecelerating = false;
      } else if (!isMoving && this.bikeLastMoving) {
        this.bikeDecelerating = true;
        this.bikeAccelerating = false;
        this.lastMoveDirection.copy(this.currentMoveDirection);
      }
      
      this.bikeLastMoving = isMoving;
      
      if (isMoving) {
        this.lastMoveDirection.copy(this.currentMoveDirection);
      }
      
      if (isMoving && !this.bikeBraking) {
        if (this.isChangingDirection && this.bikeAcceleration > 0.5) {
          this.bikeAcceleration *= 0.98;
        } else {
          this.bikeAcceleration += 0.01;
          if (this.bikeAcceleration >= 1.0) {
            this.bikeAcceleration = 1.0;
          }
        }
        this.bikeAccelerating = this.bikeAcceleration < 1.0;
      } else if (this.bikeBraking && this.bikeAcceleration > 0) {
        this.bikeAcceleration -= 0.04;
        if (this.bikeAcceleration <= 0) {
          this.bikeAcceleration = 0;
        }
      } else if (!isMoving && this.bikeDecelerating && !this.bikeBraking) {
        this.bikeAcceleration -= 0.015;
        if (this.bikeAcceleration <= 0) {
          this.bikeAcceleration = 0;
          this.bikeDecelerating = false;
        }
      }
      
      this.bikeCurrentSpeed = bikeMaxSpeed * this.bikeAcceleration;
      
      // Bike sound handling
      if (this.soundManager && !this.soundManager.isMuted) {
        if (this.bikeCurrentSpeed > 0.5 && !this.bikeSoundPlaying) {
          if (this.onPlaySound) this.onPlaySound("bikeSFX");
          this.bikeSoundPlaying = true;
        } else if (this.bikeCurrentSpeed <= 0.5 && this.bikeSoundPlaying) {
          if (this.onStopSound) this.onStopSound("bikeSFX");
          this.bikeSoundPlaying = false;
        }
      }
    } else {
      if (this.bikeSoundPlaying && this.soundManager && !this.soundManager.isMuted) {
        if (this.onStopSound) this.onStopSound("bikeSFX");
        this.bikeSoundPlaying = false;
      }
    }
    
    // Apply movement
    if (isMoving && (!this.bikeBraking || !this.characteronbike)) {
      const currentSpeed = this.characteronbike ? this.bikeCurrentSpeed : walkSpeed;
      this.playerVelocity.z = this.currentMoveDirection.y * currentSpeed;
      this.playerVelocity.x = this.currentMoveDirection.x * currentSpeed;
      this.targetRotation = Math.atan2(this.playerVelocity.z, -this.playerVelocity.x);
      
      // Walking hop animation
      if (this.character.instance && this.playerOnFloor && !this.characteronbike && 
          currentTime - this.lastMoveTime > this.MOVE_COOLDOWN) {
        if (this.onAddSqueezeAnimation) this.onAddSqueezeAnimation();
        this.playerVelocity.y = this.JUMP_HEIGHT;
        if (this.soundManager && !this.soundManager.isMuted && !soundPlayed) {
          if (this.onPlaySound) this.onPlaySound("jump2SFX");
        }
        this.lastMoveTime = currentTime;
      }
    } else if (this.characteronbike && (this.bikeDecelerating || this.bikeBraking) && this.bikeCurrentSpeed > 0) {
      this.playerVelocity.z = this.lastMoveDirection.y * this.bikeCurrentSpeed;
      this.playerVelocity.x = this.lastMoveDirection.x * this.bikeCurrentSpeed;
    }
    
    // Bike hop when moving
    if (this.characteronbike && this.bikeCurrentSpeed > 0.1 && this.playerOnFloor) {
      this.playerVelocity.y = 0.5;
    }
    
    return {
      bikeAcceleration: this.bikeAcceleration,
      bikeBraking: this.bikeBraking
    };
  }

  checkSecretFound() {
    if (this.itemapple && this.itemicecream && this.itemmilktea && this.itemburger && !this.secretfound) {
      this.secretfound = true;
      if (this.onShowSubtitle) this.onShowSubtitle("subtitle_secretfound");
      if (this.onPlaySound) this.onPlaySound("winSFX");
      setTimeout(() => {
        if (this.onHideSubtitle) this.onHideSubtitle();
      }, 5000);
    }
  }

  // Reset velocity on axis
  resetVelocityZ() {
    this.playerVelocity.z = 0;
  }

  resetVelocityX() {
    this.playerVelocity.x = 0;
  }
}
