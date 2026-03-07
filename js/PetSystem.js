// PetSystem.js - Handles dynamic pets/animals from GLB model
// Generic naming: int_animal_1, int_animal_2, pet_1, pet_2, etc.

import * as THREE from 'three';

export class PetSystem {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this.pets = new Map(); // pet name -> { mesh, config, animations }
    this.spawnPoints = new Map(); // spawn point name -> { position, petConfig }
    this.activePets = new Map(); // active pets with their states
    this.playerPosition = null;
    this.callbacks = {};
    this.followDistance = 5; // Distance at which pet follows player
    this.interactionRadius = 2; // Distance for pet interaction
  }

  // Set callback functions for pet actions
  setCallbacks(callbacks) {
    this.callbacks = {
      onPetInteract: callbacks.onPetInteract || ((petId) => {}),
      onPetFollow: callbacks.onPetFollow || ((petId) => {}),
      onPetStopFollow: callbacks.onPetStopFollow || ((petId) => {}),
      onPlaySound: callbacks.onPlaySound || ((sound) => {}),
      onShowSubtitle: callbacks.onShowSubtitle || ((text) => {}),
      ...callbacks
    };
  }

  // Scan the scene for pet objects and spawn points
  // Generic naming: int_animal_*, pet_*, animal_*
  scanForPets(glbScene) {
    const petConfig = this.config?.animals || this.config?.pets || {};
    
    glbScene.traverse((child) => {
      if (!child.name) return;
      
      const nameLower = child.name.toLowerCase();
      
      // Match generic patterns: int_animal_*, pet_*, animal_*
      if (nameLower.startsWith('int_animal_') || 
          nameLower.startsWith('pet_') || 
          nameLower.startsWith('animal_')) {
        this.registerPet(child, petConfig);
      }
      // Spawn points for placing pets at specific locations
      else if (nameLower.startsWith('spawn_pet_') || 
               nameLower.startsWith('spawn_animal_') ||
               nameLower.startsWith('spawn_int_animal_')) {
        this.registerSpawnPoint(child, petConfig);
      }
    });
    
  }

  registerPet(mesh, petConfig) {
    const name = mesh.name;
    
    // Extract pet ID from name (e.g., "1" from "int_animal_1" or "pet_1")
    let petId = name.replace(/^int_animal_/i, '')
                    .replace(/^pet_/i, '')
                    .replace(/^animal_/i, '');
    
    // Get position from the mesh
    const position = mesh.position.clone();
    if (mesh.parent) {
      mesh.parent.localToWorld(position);
    }
    
    // Get config by full name or by ID
    const config = petConfig[name] || petConfig[`animal_${petId}`] || petConfig[petId] || {};
    
    this.pets.set(name, {
      mesh: mesh,
      position: position,
      originalPosition: position.clone(),
      id: petId,
      config: config,
      state: config.defaultState || 'idle',
      isFollowing: false,
      inRange: false,
      animations: this.findAnimations(mesh, config)
    });
    
    // Initialize active pet state
    this.activePets.set(name, {
      targetPosition: position.clone(),
      velocity: new THREE.Vector3(),
      isMoving: false
    });
    
  }

  registerSpawnPoint(mesh, petConfig) {
    const name = mesh.name;
    
    // Extract pet ID to spawn
    let petId = name.replace(/^spawn_int_animal_/i, '')
                    .replace(/^spawn_pet_/i, '')
                    .replace(/^spawn_animal_/i, '');
    
    // Get position
    const position = mesh.position.clone();
    if (mesh.parent) {
      mesh.parent.localToWorld(position);
    }
    
    // Get config
    const config = petConfig[petId] || {};
    
    this.spawnPoints.set(name, {
      mesh: mesh,
      position: position,
      petId: petId,
      config: config,
      spawned: false
    });
    
    // Hide spawn point mesh
    mesh.visible = false;
    
  }

  // Find animations for a pet mesh
  findAnimations(mesh, config) {
    const animations = {
      idle: null,
      walk: null,
      run: null,
      interact: null,
      special: null
    };
    
    // Look for animation clips in the mesh or its parent
    if (mesh.animations && mesh.animations.length > 0) {
      mesh.animations.forEach(clip => {
        const clipName = clip.name.toLowerCase();
        if (clipName.includes('idle')) animations.idle = clip;
        else if (clipName.includes('walk')) animations.walk = clip;
        else if (clipName.includes('run')) animations.run = clip;
        else if (clipName.includes('interact') || clipName.includes('action')) animations.interact = clip;
        else if (clipName.includes('special')) animations.special = clip;
      });
    }
    
    // Override with config animations if specified
    if (config.animations) {
      Object.assign(animations, config.animations);
    }
    
    return animations;
  }

  // Update pets based on player position
  update(playerPosition, deltaTime = 0.016) {
    this.playerPosition = playerPosition;
    
    this.pets.forEach((pet, name) => {
      const distance = playerPosition.distanceTo(pet.position);
      const wasInRange = pet.inRange;
      pet.inRange = distance < this.interactionRadius;
      
      // Update following behavior
      if (pet.isFollowing) {
        this.updateFollowing(pet, name, playerPosition, deltaTime);
      }
      
      // Check for auto-follow trigger
      if (pet.config.autoFollow && distance < this.followDistance && !pet.isFollowing) {
        this.startFollowing(name);
      }
      
      // Update pet state
      const activeState = this.activePets.get(name);
      if (activeState && activeState.isMoving) {
        this.updatePetMovement(pet, activeState, deltaTime);
      }
    });
  }

  // Update pet following the player
  updateFollowing(pet, name, playerPosition, deltaTime) {
    const activeState = this.activePets.get(name);
    if (!activeState) return;
    
    const distance = playerPosition.distanceTo(pet.position);
    const followConfig = pet.config.follow || {};
    const minDistance = followConfig.minDistance || 2;
    const maxDistance = followConfig.maxDistance || 8;
    const speed = followConfig.speed || 3;
    
    // Only move if outside min distance
    if (distance > minDistance) {
      // Calculate direction to player
      const direction = new THREE.Vector3()
        .subVectors(playerPosition, pet.position)
        .normalize();
      
      // Move towards player
      const moveSpeed = Math.min(speed * deltaTime, distance - minDistance);
      pet.position.add(direction.multiplyScalar(moveSpeed));
      pet.mesh.position.copy(pet.position);
      
      // Face the player
      if (pet.mesh.lookAt) {
        const lookTarget = playerPosition.clone();
        lookTarget.y = pet.position.y;
        pet.mesh.lookAt(lookTarget);
      }
      
      pet.state = 'walk';
      activeState.isMoving = true;
    } else {
      pet.state = 'idle';
      activeState.isMoving = false;
    }
    
    // Stop following if too far
    if (distance > maxDistance) {
      this.stopFollowing(name);
    }
  }

  // Update pet movement animation
  updatePetMovement(pet, activeState, deltaTime) {
    // Smoothly interpolate position
    if (activeState.targetPosition) {
      pet.position.lerp(activeState.targetPosition, deltaTime * 5);
      pet.mesh.position.copy(pet.position);
    }
  }

  // Called when player interacts with a pet
  interact(petName) {
    const pet = this.pets.get(petName);
    if (!pet) {
      return false;
    }
    
    if (!pet.inRange) {
      return false;
    }
    
    
    const config = pet.config;
    
    // Play interaction sound
    if (config.sound) {
      this.callbacks.onPlaySound(config.sound);
    }
    
    // Show pet subtitle/reaction
    if (config.subtitle) {
      this.callbacks.onShowSubtitle(config.subtitle);
    }
    
    // Toggle following
    if (config.canFollow !== false) {
      if (pet.isFollowing) {
        this.stopFollowing(petName);
      } else {
        this.startFollowing(petName);
      }
    }
    
    // Trigger animation
    pet.state = 'interact';
    
    // Call callback
    this.callbacks.onPetInteract(petName, pet);
    
    return true;
  }

  // Start pet following player
  startFollowing(petName) {
    const pet = this.pets.get(petName);
    if (!pet) return;
    
    pet.isFollowing = true;
    this.callbacks.onPetFollow(petName, pet);
  }

  // Stop pet following
  stopFollowing(petName) {
    const pet = this.pets.get(petName);
    if (!pet) return;
    
    pet.isFollowing = false;
    this.callbacks.onPetStopFollow(petName, pet);
  }

  // Return pet to original position
  returnToOrigin(petName) {
    const pet = this.pets.get(petName);
    if (!pet) return;
    
    pet.isFollowing = false;
    pet.position.copy(pet.originalPosition);
    pet.mesh.position.copy(pet.originalPosition);
    pet.state = 'idle';
  }

  // Get pet by name
  getPet(name) {
    return this.pets.get(name);
  }

  // Check if pet is in range
  isPetInRange(name) {
    const pet = this.pets.get(name);
    return pet ? pet.inRange : false;
  }

  // Get all pets in range
  getPetsInRange() {
    const inRange = [];
    this.pets.forEach((pet, name) => {
      if (pet.inRange) {
        inRange.push({ name, ...pet });
      }
    });
    return inRange;
  }

  // Get all pet names
  getPetNames() {
    return Array.from(this.pets.keys());
  }

  // Set pet visibility
  setPetVisible(name, visible) {
    const pet = this.pets.get(name);
    if (pet && pet.mesh) {
      pet.mesh.visible = visible;
    }
  }
}
