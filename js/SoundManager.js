// Sound Manager Module - ES6 Export
class SoundManager {
  constructor() {
    this.sounds = {};
    this.isMuted = false;
    this.sfxMuted = false;
    this.musicMuted = false;
    this.activeSounds = new Set();
    this.masterVolume = 1.0;
    
    // Content pack path for custom sounds
    this.contentPackPath = null;
    // Embedded base path for relative content pack paths (e.g., "contentpacks/franzencity_pack")
    this.embeddedBasePath = null;
    
    // Custom sound configs from content pack (loaded from config.json)
    this.customSounds = {};
    
    // Config-driven location sounds (set via setLocationSoundsConfig)
    this.locationSoundsConfig = null;
    
    // Delayed loop timers (for sounds with loopDelay)
    this.loopDelayTimers = {};
    
    // Sound groups for organization and batch operations
    this.soundGroups = {
      essential: ['clickSFX', 'jumpSFX', 'teleportSFX', 'paperSFX', 'collectSFX'],
      environment: ['ambientSFX', 'nightambientSFX', 'windSFX', 'birdSFX', 'crowSFX', 'frogSFX', 'roosterSFX', 'duckSFX'],
      music: ['building_music_1SFX', 'building_music_2SFX', 'building_music_3SFX'],
      effects: ['winSFX','magicSFX', 'jump2SFX', 'phoneSFX', 'flapSFX', 'moneySFX', 'bellSFX', 'chimeSFX', 'tapeSFX', 'bikebellSFX', 'woodbreakSFX'],
      ambient: ['vr1SFX', 'vr2SFX', 'vr3SFX', 'machineSFX', 'wolfSFX', 'switchSFX', 'flipSFX', 'electricSFX', 'errorSFX'],
      misc: ['bushSFX', 'closeSFX', 'garageSFX', 'click3SFX', 'click2SFX']
    };
    
    // Groups considered "music" (ambience, building music, VR, environment loops)
    this.musicGroupNames = ['music', 'environment', 'ambient'];
    // Groups considered "SFX" (click effects, UI sounds, movement sounds)
    this.sfxGroupNames = ['essential', 'effects', 'misc'];
    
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
  
  // Set content pack path for loading custom sounds (external content pack)
  setContentPackPath(path) {
    this.contentPackPath = path;
  }
  
  // Set embedded base path for content packs in the game folder (e.g., "contentpacks/franzencity_pack")
  setEmbeddedBasePath(path) {
    this.embeddedBasePath = path;
  }
  
  // Set location sounds configuration from config.json
  setLocationSoundsConfig(config) {
    this.locationSoundsConfig = config;
  }
  
  // Load custom sound configurations from config.json
  loadSoundConfig(soundsConfig) {
    if (!soundsConfig) return;
    
    this.customSounds = {};
    
    // Process sound config entries
    for (const [soundName, config] of Object.entries(soundsConfig)) {
      const soundId = soundName + 'SFX';
      this.customSounds[soundId] = {
        file: config.file,
        volume: config.volume || this.getDefaultVolume(soundId),
        loop: config.loop || false,
        loopDelay: config.loopDelay || 0
      };
      
      // Add to appropriate group if custom
      if (!this.isInAnyGroup(soundId)) {
        if (config.loop) {
          this.soundGroups.music.push(soundId);
        } else {
          this.soundGroups.misc.push(soundId);
        }
      }
    }
    
  }
  
  // Register settings for built-in game sounds (e.g. wave loopDelay from config)
  registerGameSoundSettings(soundId, settings) {
    if (!settings) return;
    this.customSounds[soundId] = {
      file: null, // null means use default getSoundPath fallback
      volume: settings.volume || this.getDefaultVolume(soundId),
      loop: settings.loop !== undefined ? settings.loop : false,
      loopDelay: settings.loopDelay || 0
    };
  }

  // Check if sound is in any group
  isInAnyGroup(soundId) {
    return Object.values(this.soundGroups).some(group => group.includes(soundId));
  }
  
  // Get sound file path (supports content pack paths)
  getSoundPath(soundId) {
    // Check custom sounds first (only if they have a file path)
    if (this.customSounds[soundId] && this.customSounds[soundId].file) {
      const file = this.customSounds[soundId].file;
      if (this.contentPackPath) {
        // External content pack - use file:// protocol
        // File already contains full relative path like "sfx/building_music_1.ogg"
        return `file:///${this.contentPackPath.replace(/\\/g, '/')}/${file}`;
      }
      if (this.embeddedBasePath) {
        // Embedded content pack - use relative path
        // File already contains full relative path like "sfx/building_music_1.ogg"
        return `./${this.embeddedBasePath}/${file}`;
      }
      // Fallback - file already has sfx/ prefix
      return `./${file}`;
    }
    
    // Default sounds from game's sfx folder
    const soundName = soundId.replace('SFX', '').toLowerCase();
    const soundFile = `${soundName}.ogg`;
    return `./sfx/${soundFile}`;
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
    
    // Check category-specific muting
    const group = this.getSoundGroup(soundId);
    if (this.sfxMuted && this.sfxGroupNames.includes(group)) return null;
    if (this.musicMuted && this.musicGroupNames.includes(group)) return null;
    
    // Lazy-load sound on first play
    if (!this.sounds[soundId]) {
      const soundPath = this.getSoundPath(soundId);
      
      // Get volume from custom config or default
      let defaultVolume;
      if (this.customSounds[soundId]) {
        defaultVolume = this.customSounds[soundId].volume;
      } else {
        defaultVolume = this.getDefaultVolume(soundId);
      }
      
      this.sounds[soundId] = new Howl({
        src: [soundPath],
        volume: defaultVolume,
        pool: 3,
        onloaderror: (id, err) => {
          console.error(`[SoundManager] Failed to load ${soundId} from ${soundPath}:`, err);
        }
      });
    }
    
    const sound = this.sounds[soundId];
    if (!sound) return null;
    
    const id = sound.play();
    
    // Apply custom volume if provided
    if (options.volume !== undefined) {
      sound.volume(options.volume * this.masterVolume, id);
    }
    
    // Apply loop - check options first, then custom config, then default false
    let shouldLoop = false;
    if (options.loop !== undefined) {
      shouldLoop = options.loop;
    } else if (this.customSounds[soundId] && this.customSounds[soundId].loop) {
      shouldLoop = this.customSounds[soundId].loop;
    }
    
    // Check for loopDelay (custom delayed loop instead of native Howler loop)
    const loopDelay = this.customSounds[soundId]?.loopDelay || 0;
    if (shouldLoop && loopDelay > 0) {
      // Don't use native loop — replay after delay on end
      sound.once('end', () => {
        this.activeSounds.delete(id);
        this.loopDelayTimers[soundId] = setTimeout(() => {
          delete this.loopDelayTimers[soundId];
          // Only replay if sound hasn't been stopped
          if (this.sounds[soundId] && !this.isMuted) {
            this.play(soundId, { ...options, loop: true });
          }
        }, loopDelay * 1000);
      }, id);
    } else if (shouldLoop) {
      sound.loop(true, id);
    }
    
    // Track active sounds
    this.activeSounds.add(id);
    if (!shouldLoop) {
      // Non-looping: clean up on end
      sound.once('end', () => {
        this.activeSounds.delete(id);
      }, id);
    }
    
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
    // Clear any pending loop delay timer
    if (this.loopDelayTimers[soundId]) {
      clearTimeout(this.loopDelayTimers[soundId]);
      delete this.loopDelayTimers[soundId];
    }
    if (this.sounds[soundId]) {
      this.sounds[soundId].stop();
    }
  }

  stopWithFade(soundId, fadeOut = 1000) {
    // Clear any pending loop delay timer
    if (this.loopDelayTimers[soundId]) {
      clearTimeout(this.loopDelayTimers[soundId]);
      delete this.loopDelayTimers[soundId];
    }
    if (this.sounds[soundId]) {
      const sound = this.sounds[soundId];
      const originalVolume = sound.volume();
      // Remove all end listeners to prevent loopDelay mechanism from retriggering
      sound.off('end');
      // Fade smoothly
      sound.fade(originalVolume, 0, fadeOut);
      setTimeout(() => {
        sound.stop();
        // Restore original volume so the sound can be replayed later
        sound.volume(originalVolume);
      }, fadeOut);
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

  // Category-specific muting (preserves playing state)
  muteSfx() {
    this.sfxMuted = true;
    // Mute only SFX group sounds (essential, effects, misc)
    for (const groupName of this.sfxGroupNames) {
      const sounds = this.soundGroups[groupName] || [];
      sounds.forEach(soundId => {
        if (this.sounds[soundId]) this.sounds[soundId].mute(true);
      });
    }
  }

  unmuteSfx() {
    this.sfxMuted = false;
    // Unmute only SFX group sounds
    for (const groupName of this.sfxGroupNames) {
      const sounds = this.soundGroups[groupName] || [];
      sounds.forEach(soundId => {
        if (this.sounds[soundId]) this.sounds[soundId].mute(false);
      });
    }
  }

  muteMusic() {
    this.musicMuted = true;
    // Mute all music group sounds (music, environment, ambient) without stopping
    for (const groupName of this.musicGroupNames) {
      const sounds = this.soundGroups[groupName] || [];
      sounds.forEach(soundId => {
        if (this.sounds[soundId]) this.sounds[soundId].mute(true);
      });
    }
  }

  unmuteMusic() {
    this.musicMuted = false;
    // Unmute all music group sounds so they resume where they left off
    for (const groupName of this.musicGroupNames) {
      const sounds = this.soundGroups[groupName] || [];
      sounds.forEach(soundId => {
        if (this.sounds[soundId]) this.sounds[soundId].mute(false);
      });
    }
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
          const soundPath = this.getSoundPath(soundId);
          const defaultVolume = this.customSounds[soundId]?.volume || this.getDefaultVolume(soundId);
          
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
  loadLocationSounds(location, timeOfDay = 'day') {
    // Use config-driven location sounds or fallback to defaults
    let locationSounds = {};
    
    if (this.locationSoundsConfig) {
      // Build locationSounds from config
      for (const [loc, config] of Object.entries(this.locationSoundsConfig)) {
        if (typeof config === 'object' && (config.day || config.night)) {
          // Time-based config: { day: [...], night: [...] }
          locationSounds[loc] = config[timeOfDay] || config.day || [];
        } else if (Array.isArray(config)) {
          // Simple array config
          locationSounds[loc] = config;
        }
      }
    } else {
      // Fallback defaults (legacy)
      locationSounds = {
        '1': ['building_music_1SFX', 'machineSFX'],
        '2': ['building_music_2SFX'],
        '3': ['building_music_3SFX', 'vr3SFX'],
        main: ['nightambientSFX', 'windSFX', 'birdSFX', 'crowSFX', 'frogSFX', 'roosterSFX', 'duckSFX']
      };
    }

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
          const soundPath = this.getSoundPath(soundId);
          const defaultVolume = this.customSounds[soundId]?.volume || this.getDefaultVolume(soundId);
          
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
