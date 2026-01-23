// Sound Manager Module - ES6 Export
class SoundManager {
  constructor() {
    this.sounds = {};
    this.isMuted = false;
    this.activeSounds = new Set();
    this.masterVolume = 1.0;
    
    // Sound groups for organization and batch operations
    this.soundGroups = {
      essential: ['ambientSFX', 'clickSFX', 'jumpSFX', 'teleportSFX', 'paperSFX', 'collectSFX'],
      environment: ['nightambientSFX', 'windSFX', 'birdSFX', 'crowSFX', 'frogSFX', 'roosterSFX', 'duckSFX'],
      music: ['mixuemusicSFX', 'chatimemusicSFX', 'mcdomusicSFX'],
      effects: ['magicSFX', 'jump2SFX', 'phoneSFX', 'flapSFX', 'moneySFX', 'bellSFX', 'chimeSFX', 'tapeSFX', 'bikebellSFX'],
      ambient: ['vr1SFX', 'vr2SFX', 'vr3SFX', 'machineSFX', 'wolfSFX', 'switchSFX', 'flipSFX', 'electricSFX', 'errorSFX'],
      misc: ['bushSFX', 'closeSFX', 'garageSFX', 'click3SFX']
    };
    
    // Default volumes for different sound types
    this.defaultVolumes = {
      music: 0.15,
      ambient: 0.25,
      effects: 0.3,
      essential: 0.35,
      environment: 0.3,
      misc: 0.3
    };
  }

  init() {
    // Sounds are lazy-loaded on demand
  }

  // Get the group a sound belongs to
  getSoundGroup(soundId) {
    for (const [group, sounds] of Object.entries(this.soundGroups)) {
      if (sounds.includes(soundId)) {
        return group;
      }
    }
    return 'misc';
  }

  // Get default volume based on sound group
  getDefaultVolume(soundId) {
    const group = this.getSoundGroup(soundId);
    return this.defaultVolumes[group] || 0.1;
  }

  play(soundId, options = {}) {
    if (this.isMuted) return null;
    
    // Lazy-load sound on first play
    if (!this.sounds[soundId]) {
      const soundName = soundId.replace('SFX', '').toLowerCase();
      const soundPath = `./sfx/${soundName}.ogg`;
      const defaultVolume = this.getDefaultVolume(soundId);
      
      this.sounds[soundId] = new Howl({
        src: [soundPath],
        volume: defaultVolume
      });
    }
    
    const sound = this.sounds[soundId];
    if (!sound) return null;
    
    const id = sound.play();
    
    // Apply custom volume if provided
    if (options.volume !== undefined) {
      sound.volume(options.volume * this.masterVolume, id);
    }
    
    // Apply loop if provided
    if (options.loop !== undefined) {
      sound.loop(options.loop, id);
    }
    
    // Track active sounds
    this.activeSounds.add(id);
    sound.once('end', () => {
      this.activeSounds.delete(id);
    }, id);
    
    return id;
  }

  playWithFade(soundId, options = {}) {
    const { fadeIn = 1000, maxVolume = 0.1 } = options;
    if (this.isMuted) return null;
    
    const playOptions = { ...options, volume: 0 };
    const id = this.play(soundId, playOptions);
    
    if (id !== null && this.sounds[soundId]) {
      this.sounds[soundId].fade(0, maxVolume * this.masterVolume, fadeIn, id);
    }
    return id;
  }

  stop(soundId) {
    if (this.sounds[soundId]) {
      this.sounds[soundId].stop();
    }
  }

  stopWithFade(soundId, fadeOut = 1000) {
    if (this.sounds[soundId]) {
      const sound = this.sounds[soundId];
      sound.fade(sound.volume(), 0, fadeOut);
      setTimeout(() => sound.stop(), fadeOut);
    }
  }

  // Stop all sounds in a group
  stopGroup(groupName) {
    const group = this.soundGroups[groupName];
    if (group) {
      group.forEach(soundId => this.stop(soundId));
    }
  }

  // Stop all sounds
  stopAll() {
    Object.keys(this.sounds).forEach(soundId => this.stop(soundId));
    Howler.stop();
  }

  pause(soundId) {
    if (this.sounds[soundId]) {
      this.sounds[soundId].pause();
    }
  }

  resume(soundId) {
    if (this.sounds[soundId]) {
      this.sounds[soundId].play();
    }
  }

  setVolume(soundId, volume) {
    if (this.sounds[soundId]) {
      this.sounds[soundId].volume(volume * this.masterVolume);
    }
  }

  setMasterVolume(volume) {
    this.masterVolume = volume;
    Howler.volume(volume);
  }

  getMasterVolume() {
    return this.masterVolume;
  }

  mute() {
    this.isMuted = true;
    Howler.mute(true);
  }

  unmute() {
    this.isMuted = false;
    Howler.mute(false);
  }

  toggleMute() {
    if (this.isMuted) {
      this.unmute();
    } else {
      this.mute();
    }
    return this.isMuted;
  }

  getSound(soundId) {
    return this.sounds[soundId];
  }

  isPlaying(soundId) {
    const sound = this.sounds[soundId];
    return sound ? sound.playing() : false;
  }

  // Preload sounds for a specific group
  preloadGroup(groupName) {
    const group = this.soundGroups[groupName];
    if (group) {
      group.forEach(soundId => {
        if (!this.sounds[soundId]) {
          const soundName = soundId.replace('SFX', '').toLowerCase();
          const soundPath = `./sfx/${soundName}.ogg`;
          const defaultVolume = this.getDefaultVolume(soundId);
          
          this.sounds[soundId] = new Howl({
            src: [soundPath],
            volume: defaultVolume,
            preload: true
          });
        }
      });
    }
  }

  // Unload sounds from a specific group to free memory
  unloadGroup(groupName) {
    const group = this.soundGroups[groupName];
    if (group) {
      group.forEach(soundId => {
        if (this.sounds[soundId]) {
          this.sounds[soundId].unload();
          delete this.sounds[soundId];
        }
      });
    }
  }

  // Unload a single sound
  unload(soundId) {
    if (this.sounds[soundId]) {
      this.sounds[soundId].unload();
      delete this.sounds[soundId];
    }
  }

  // Load sounds for a location, unload others
  loadLocationSounds(location) {
    // Define which sounds belong to which location
    const locationSounds = {
      mixue: ['mixuemusicSFX', 'machineSFX'],
      chatime: ['chatimemusicSFX'],
      mcdo: ['mcdomusicSFX', 'vr3SFX'],
      city: ['nightambientSFX', 'windSFX', 'birdSFX', 'crowSFX', 'frogSFX', 'roosterSFX', 'duckSFX']
    };

    // Always keep essential sounds loaded
    const keepLoaded = ['ambientSFX', 'clickSFX', 'jumpSFX', 'teleportSFX', 'collectSFX', 'errorSFX'];

    // Unload all location-specific sounds first
    Object.values(locationSounds).flat().forEach(soundId => {
      if (!keepLoaded.includes(soundId) && !locationSounds[location]?.includes(soundId)) {
        this.unload(soundId);
      }
    });

    // Load sounds for current location
    if (locationSounds[location]) {
      locationSounds[location].forEach(soundId => {
        if (!this.sounds[soundId]) {
          // Preload by playing at 0 volume then stopping
          const soundName = soundId.replace('SFX', '').toLowerCase();
          const soundPath = `./sfx/${soundName}.ogg`;
          const defaultVolume = this.getDefaultVolume(soundId);
          
          this.sounds[soundId] = new Howl({
            src: [soundPath],
            volume: defaultVolume,
            preload: true
          });
        }
      });
    }
  }

  // Get memory usage estimate
  getLoadedSoundCount() {
    return Object.keys(this.sounds).length;
  }

  // Get count of active sounds
  getActiveSoundCount() {
    return this.activeSounds.size;
  }
}

// Export singleton instance
export const soundManager = new SoundManager();

// Export proxy for backward compatibility with sounds.soundId.playing() etc
export const sounds = new Proxy({}, {
  get(target, prop) {
    return soundManager.getSound(prop);
  }
});

// Also export the class for testing/extension
export { SoundManager };
