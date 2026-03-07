/**
 * ConfigLoader.js
 * Loads and manages game configuration from config.json
 * This allows the game to be easily customized for different clients
 */

class ConfigLoader {
  constructor() {
    this.config = null;
    this.loaded = false;
    this.loadPromise = null;
  }

  /**
   * Load configuration from config.json
   * @returns {Promise<Object>} The loaded configuration
   */
  async load() {
    if (this.loaded) return this.config;
    if (this.loadPromise) return this.loadPromise;

    this.loadPromise = fetch('./config.json')
      .then(response => {
        if (!response.ok) {
          throw new Error(`Failed to load config.json: ${response.status}`);
        }
        return response.json();
      })
      .then(config => {
        this.config = config;
        this.loaded = true;
        return config;
      })
      .catch(error => {
        console.error('[ConfigLoader] Error loading config:', error);
        // Return default config if loading fails
        this.config = this.getDefaultConfig();
        this.loaded = true;
        return this.config;
      });

    return this.loadPromise;
  }

  /**
   * Get the full configuration
   */
  getConfig() {
    return this.config;
  }

  /**
   * Get game info
   */
  getGameInfo() {
    return this.config?.game || {};
  }

  /**
   * Get user credentials for login
   */
  getUsers() {
    return this.config?.users || {};
  }

  /**
   * Validate login credentials
   * @returns {Object|null} User object if valid, null if invalid
   */
  validateLogin(username, password) {
    const users = this.getUsers();
    for (const [key, user] of Object.entries(users)) {
      if (user.username.toLowerCase() === username.toLowerCase() && user.password === password) {
        return { id: key, ...user };
      }
    }
    return null;
  }

  /**
   * Get model paths configuration
   */
  getModels() {
    return this.config?.models || {};
  }

  /**
   * Get main model path
   */
  getMainModel() {
    return this.config?.models?.main || 'main.glb';
  }

  /**
   * Get all locations/buildings
   */
  getLocations() {
    return this.config?.locations || {};
  }

  /**
   * Get a specific location by ID
   */
  getLocation(locationId) {
    const locations = this.getLocations();
    for (const [key, location] of Object.entries(locations)) {
      if (location.id === locationId || key === locationId) {
        return location;
      }
    }
    return null;
  }

  /**
   * Get location by enter trigger name
   */
  getLocationByEnter(enterName) {
    const locations = this.getLocations();
    for (const [key, location] of Object.entries(locations)) {
      if (location.enter === enterName) {
        return location;
      }
    }
    return null;
  }

  /**
   * Get interactable objects list
   */
  getInteractables() {
    return this.config?.interactables || [];
  }

  /**
   * Get secrets configuration
   */
  getSecrets() {
    return this.config?.secrets || { items: [], triggers: [] };
  }

  /**
   * Get notes content
   */
  getNotes() {
    return this.config?.notes || {};
  }

  /**
   * Get a specific note by ID
   */
  getNote(noteId) {
    return this.config?.notes?.[noteId] || null;
  }

  /**
   * Get phones/photo albums content
   */
  getPhones() {
    return this.config?.phones || {};
  }

  /**
   * Get a specific phone content by ID
   */
  getPhone(phoneId) {
    return this.config?.phones?.[phoneId] || null;
  }

  /**
   * Get subtitles
   */
  getSubtitles() {
    return this.config?.subtitles || {};
  }

  /**
   * Get a specific subtitle text
   */
  getSubtitle(subtitleId) {
    return this.config?.subtitles?.[subtitleId] || '';
  }

  /**
   * Get tapes/music configuration
   */
  getTapes() {
    return this.config?.tapes || {};
  }

  /**
   * Get a specific tape configuration
   */
  getTape(tapeId) {
    return this.config?.tapes?.[tapeId] || null;
  }

  /**
   * Get sounds configuration
   */
  getSounds() {
    return this.config?.sounds || {};
  }

  /**
   * Get What's New content
   */
  getWhatsNew() {
    return this.config?.whatsNew || { version: '1.0.0', updates: [], previousUpdates: [] };
  }

  /**
   * Get light objects for a specific building
   */
  getLightObjects(locationId) {
    const location = this.getLocation(locationId);
    return location?.lights || [];
  }

  /**
   * Get all building objects for a location
   */
  getLocationObjects(locationId) {
    const location = this.getLocation(locationId);
    return location?.objects || [];
  }

  /**
   * Default configuration fallback
   */
  getDefaultConfig() {
    return {
      game: {
        name: "Memory City",
        version: "1.0.0",
        title: "Memory City"
      },
      users: {
        user_1: { name: "Player 1", username: "player1", password: "1234" },
        user_2: { name: "Player 2", username: "player2", password: "5678" }
      },
      models: { main: "main.glb" },
      locations: {},
      interactables: [],
      secrets: { items: [], triggers: [] },
      notes: {},
      phones: {},
      subtitles: {},
      tapes: {},
      sounds: {},
      whatsNew: { version: "1.0.0", updates: [], previousUpdates: [] }
    };
  }
}

// Create singleton instance
const configLoader = new ConfigLoader();

export { configLoader, ConfigLoader };
