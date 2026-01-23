// Input Manager Module
// Handles keyboard and mouse input
// Note: THREE is a global loaded via CDN

export class InputManager {
  constructor() {
    // Key mappings (will be set from main.js)
    this.aw = "d";
    this.ds = "a";
    this.wd = "s";
    this.sa = "w";
    
    // Key states
    this.keys = {
      d: false,
      a: false,
      s: false,
      w: false,
      ArrowUp: false,
      ArrowDown: false,
      ArrowLeft: false,
      ArrowRight: false,
      " ": false
    };
    
    this.keysPressOnce = ['0', '9', '8', 'c', 'r', 'x', 'e'];
    this.keyState = {};
    this.keysPressOnce.forEach(key => {
      this.keyState[key] = false;
    });
    
    // Pointer for raycasting
    this.pointer = { x: 0, y: 0 };
    
    // Callbacks (set by main.js)
    this.onKeyDownCallback = null;
    this.onKeyUpCallback = null;
    this.onClickCallback = null;
  }

  // Set key mappings based on camera flip state
  setKeyMappings(aw, ds, wd, sa) {
    // Update the keys object with new mappings
    const oldKeys = { ...this.keys };
    this.aw = aw;
    this.ds = ds;
    this.wd = wd;
    this.sa = sa;
    
    // Reset keys with new mappings
    this.keys = {
      [aw]: oldKeys[this.aw] || false,
      [ds]: oldKeys[this.ds] || false,
      [wd]: oldKeys[this.wd] || false,
      [sa]: oldKeys[this.sa] || false,
      ArrowUp: oldKeys.ArrowUp || false,
      ArrowDown: oldKeys.ArrowDown || false,
      ArrowLeft: oldKeys.ArrowLeft || false,
      ArrowRight: oldKeys.ArrowRight || false,
      " ": oldKeys[" "] || false
    };
  }

  // Initialize event listeners
  init() {
    window.addEventListener('click', (e) => this.onClick(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    document.addEventListener('keydown', (e) => this.onKeyDown(e));
    document.addEventListener('keyup', (e) => this.onKeyUp(e));
  }

  // Set callbacks for input events
  setCallbacks(onKeyDownCb, onKeyUpCb, onClickCb) {
    this.onKeyDownCallback = onKeyDownCb;
    this.onKeyUpCallback = onKeyUpCb;
    this.onClickCallback = onClickCb;
  }

  onPointerMove(event) {
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  }

  onKeyDown(event) {
    const key = event.key.toLowerCase();
    
    // Check for one-time press keys
    if (this.keysPressOnce.includes(key) && this.keyState[key]) {
      return;
    }
    if (this.keysPressOnce.includes(key)) {
      this.keyState[key] = true;
    }
    
    // Update key states
    if (this.keys.hasOwnProperty(key) || this.keys.hasOwnProperty(event.key)) {
      this.keys[key] = true;
      this.keys[event.key] = true;
    }
    
    // Call the callback with additional handling
    if (this.onKeyDownCallback) {
      this.onKeyDownCallback(event, key);
    }
  }

  onKeyUp(event) {
    const key = event.key.toLowerCase();
    
    // Reset one-time press keys
    if (this.keysPressOnce.includes(key)) {
      this.keyState[key] = false;
    }
    
    // Update key states
    if (this.keys.hasOwnProperty(key) || this.keys.hasOwnProperty(event.key)) {
      this.keys[key] = false;
      this.keys[event.key] = false;
    }
    
    // Call the callback
    if (this.onKeyUpCallback) {
      this.onKeyUpCallback(event, key);
    }
  }

  onClick(event) {
    if (this.onClickCallback) {
      this.onClickCallback(event);
    }
  }

  // Check if a movement key is pressed
  isMovementKeyPressed() {
    return this.keys[this.aw] || this.keys[this.ds] || 
           this.keys[this.wd] || this.keys[this.sa];
  }

  // Get movement direction
  getMovementDirection() {
    let forward = 0;
    let right = 0;
    
    if (this.keys[this.aw]) forward += 1;
    if (this.keys[this.ds]) forward -= 1;
    if (this.keys[this.wd]) right -= 1;
    if (this.keys[this.sa]) right += 1;
    
    return { forward, right };
  }

  // Check if jump key is pressed
  isJumpPressed() {
    return this.keys[" "] || this.keys["ArrowUp"];
  }

  // Reset jump keys
  resetJumpKeys() {
    this.keys[" "] = false;
    this.keys["ArrowUp"] = false;
  }

  // Get pointer position
  getPointer() {
    return this.pointer;
  }
}
