import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Octree } from "three/addons/math/Octree.js";
import { Capsule } from "three/addons/math/Capsule.js";

// Import modular components
import { soundManager as importedSoundManager, sounds as importedSounds } from './js/SoundManager.js';
import { UIManager } from './js/UIManager.js';
import { AnimationManager } from './js/AnimationManager.js';
import { LightManager } from './js/LightManagerNew.js';
import { GameLogic } from './js/GameLogic.js';
import { CameraController } from './js/CameraController.js';
import { BikePhysics } from './js/BikePhysics.js';
import { contentPackLoader } from './js/ContentPackLoader.js';
import { TriggerSystem } from './js/TriggerSystem.js';
import { DynamicLightSystem } from './js/DynamicLightSystem.js';
import { BuildingSystem } from './js/BuildingSystem.js';
import { InteractiveSystem } from './js/InteractiveSystem.js';
import { PetSystem } from './js/PetSystem.js';
import { SceneManager } from './js/SceneManager.js';
import { ObjectScanner } from './js/ObjectScanner.js';
import { DialogueManager } from './js/DialogueManager.js';
import { TaskManager } from './js/TaskManager.js';

// Use imported sound manager
const soundManager = importedSoundManager;
const sounds = importedSounds;

// Content pack will be loaded before game starts
let gameConfig = null;
let contentPackPath = null;

// Initialize UI manager (animationManager will be initialized after scene is created)
let uiManager = null; // Will be initialized after config loads
let animationManager = null; // Will be initialized after scene is created
let triggerSystem = null; // Will be initialized after config loads
let dynamicLightSystem = null; // Will be initialized after config loads
let buildingSystem = null; // Will be initialized after config loads
let interactiveSystem = null; // Will be initialized after config loads
let petSystem = null; // Will be initialized after config loads
let dialogueManager = null; // Will be initialized after config loads
let taskManager = null; // Will be initialized after config loads
let nearestDialogueCharacter = null; // Mesh name of closest character with dialogue
let dialogueIndicator = null; // DOM element for "T" prompt
let dialogueProximityCounter = 0; // Frame counter for ALL proximity checks (consolidated)
const DIALOGUE_PROXIMITY = 8; // Distance threshold to show T prompt
let nearestTaskItem = null; // Mesh name of closest task item
let taskIndicator = null; // DOM element for "G" prompt
const TASK_PROXIMITY = 4; // Distance threshold to show G prompt
let nearestInteractItem = null; // Mesh name of closest interact object
let interactIndicator = null; // DOM element for "P" prompt
const INTERACT_PROXIMITY = 6; // Distance threshold to show P prompt
let sceneManager = null; // Will be initialized after scene is created
const lightManager = new LightManager(THREE);
const gameLogic = new GameLogic(THREE);
const cameraController = new CameraController(THREE);
const bikePhysics = new BikePhysics(THREE);

// Global variables - user state
let currentUser = null;
let isUser1 = false; // First user in config (was isEfren)
let isUser2 = false; // Second user in config (was isFrancine)
let isGuest = false;
let gameStart = false;

// Object scanner for dynamic GLB object detection
let objectScanner = null;

// Enhanced sound functions using the new SoundManager
function playBushSoundWithFade(soundId) {
  soundManager.playWithFade(soundId, { fadeIn: 1000, maxVolume: 0.1 });
}

function playSound(soundId, options = {}) {
  soundManager.play(soundId, options);
}

function stopSound(soundId) {
  soundManager.stop(soundId);
}

// Enhanced sound functions for better control
function playSoundWithVolume(soundId, volume) {
  soundManager.play(soundId, { volume });
}

function playSoundWithPosition(soundId, position) {
  soundManager.play(soundId);
}

// --- Config-driven location background sounds ---
// Plays the background sounds for a location (main, building_1, etc.) based on time of day
function playLocationBgSounds(location) {
  if (soundManager.isMuted) return;
  const locSounds = contentPackLoader.getLocationSounds(location);
  if (!locSounds) {
    // Fallback for packs without locationSounds config
    if (location === 'main') {
      if (!soundManager.isPlaying('ambientSFX')) {
        playSound("ambientSFX", { loop: true });
      }
      if (!soundManager.isPlaying('nightambientSFX')) {
        playSound("nightambientSFX", { loop: true });
      }
    }
    return;
  }
  const timeKey = day ? 'day' : 'night';
  const soundList = locSounds[timeKey] || locSounds['day'] || [];
  soundList.forEach(id => {
    if (!soundManager.isPlaying(id)) {
      playSound(id, { loop: true });
    }
  });
}

// Stops all config-driven location bg sounds (across all locations)
function stopAllLocationBgSounds() {
  const allIds = contentPackLoader.getAllLocationSoundIds();
  if (allIds.length > 0) {
    allIds.forEach(id => stopSound(id));
  } else {
    // Fallback for packs without locationSounds config
    stopSound("ambientSFX");
    stopSound("nightambientSFX");
  }
}

function fadeOutAllLocationBgSounds(duration = 2000) {
  const allIds = contentPackLoader.getAllLocationSoundIds();
  if (allIds.length > 0) {
    allIds.forEach(id => soundManager.stopWithFade(id, duration));
  } else {
    soundManager.stopWithFade("ambientSFX", duration);
    soundManager.stopWithFade("nightambientSFX", duration);
  }
}

function fadeOutSpecificSounds(soundIds, duration = 2000) {
  if (Array.isArray(soundIds)) {
    soundIds.forEach(id => soundManager.stopWithFade(id, duration));
  } else if (typeof soundIds === 'string') {
    soundManager.stopWithFade(soundIds, duration);
  }
}

function setMasterVolume(volume) {
  soundManager.setMasterVolume(volume);
}
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const scene = new THREE.Scene();

// Initialize AnimationManager now that scene exists
animationManager = new AnimationManager(scene, soundManager);

// Initialize LightManager with scene reference
lightManager.setScene(scene);

const canvas = document.getElementById('experience-canvas');
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
};
const GRAVITY = 70;
const CAPSULE_RADIUS = 1;
const CAPSULE_HEIGHT = 5;
const JUMP_HEIGHT = 20;
const MOVE_SPEED = 5; 
let character = {
    instance: null,
    isMoving: false,
    spawnPosition: new THREE.Vector3(),
};
let colliderOctree = new Octree();
// GLB animation mixers for looping embedded animations (main_animated_x meshes)
let glbAnimationMixers = [];
const playerCollider = new Capsule(
    new THREE.Vector3(0, CAPSULE_RADIUS, 0),
    new THREE.Vector3(0, CAPSULE_HEIGHT, 0),
    CAPSULE_RADIUS
);
    let cx = -30;
    let cy = 56.5;
    let cz = 30;
let camflip = false;
let aw = "d";
let ds = "a";
let wd = "s";
let sa = "w";

// Camera flip functions - delegate to CameraController and sync local vars
function cameraFlip() {
    cameraController.cameraFlip();
    // Sync local vars from controller
    const state = cameraController.getState();
    camflip = state.camflip;
    cx = state.cx; cy = state.cy; cz = state.cz;
    // Apply custom control bindings for flipped camera
    applyControlBindings();
}
function cameraFlip2() {
    cameraController.cameraFlip2();
    // Sync local vars from controller
    const state = cameraController.getState();
    camflip = state.camflip;
    cx = state.cx; cy = state.cy; cz = state.cz;
    // Apply custom control bindings for default camera
    applyControlBindings();
}
let playerVelocity = new THREE.Vector3(0, 0, 0);
let playerOnFloor = false;

// Pre-allocated capsule offset vectors (avoid GC from repeated new THREE.Vector3)
const _capsuleStartOffset = new THREE.Vector3(0, CAPSULE_RADIUS, 0);
const _capsuleEndOffset = new THREE.Vector3(0, CAPSULE_HEIGHT, 0);

let targetRotation = -Math.PI / 2;
const aspect = sizes.width / sizes.height;
const camera = new THREE.OrthographicCamera(
    -aspect * 50,
    aspect * 50,
    50,
    -50,
    1,
    1000
);
const defaultZoom = 2;
const zoomedInValue = 4;
let isZooming = false;
let zoomTween = null;
camera.position.set(cx, cy, cz);
const cameraOffset = new THREE.Vector3(cx, cy, cz);
camera.zoom = defaultZoom;
camera.updateProjectionMatrix();
const renderer = new THREE.WebGLRenderer({
    canvas: canvas, 
    antialias: true,
    powerPreference: 'high-performance',
    stencil: false,  // Disable if not needed
    depth: true,
    preserveDrawingBuffer: false  // Toggled true only for screenshots
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 0.7));
renderer.shadowMap.type = THREE.BasicShadowMap;  // Faster than PCFSoftShadowMap
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;  // Manual shadow update for performance
renderer.toneMapping = THREE.ReinhardToneMapping;
renderer.toneMappingExposure = 8.0;
renderer.info.autoReset = true;

// Initialize GameLogic with scene objects
gameLogic.init(scene, camera, character, playerCollider, colliderOctree);
gameLogic.setCallbacks({
  onCameraFlip: () => cameraFlip(),
  onCameraFlip2: () => cameraFlip2(),
  onGOmain: () => GOmain(),
  onAddSqueezeAnimation: () => addSqueezeAnimation(),
  onPlaySound: (id) => playSound(id),
  onStopSound: (id) => stopSound(id),
  onShowSubtitle: (id) => showSubtitle(id),
  onHideSubtitle: () => hideSubtitle(),
  soundManager: soundManager
});

// Initialize CameraController
cameraController.init(camera, cameraOffset);
cameraController.setCallbacks({ soundManager, playSound });

// Initialize BikePhysics
bikePhysics.init(scene, null, null); // bike meshes set after model loads
bikePhysics.setCallbacks({
  onPlaySound: (id) => playSound(id),
  onStopSound: (id) => stopSound(id),
  soundManager: soundManager
});

// UI data, DOM references, and event listeners are now managed by UIManager.js

// Wrapper functions that delegate to UIManager
function showModal(id) {
    uiManager.showModal(id);
}

function hideModal() {
    uiManager.hideModal();
}

function showPhone(phoneId) {
    uiManager.showPhone(phoneId);
}

function hidePhone() {
    uiManager.hidePhone();
    setIsCharacterReady(true);
}

function showSubtitle(subtitleId) {
    uiManager.showSubtitle(subtitleId);
}

// Show subtitle with fallback - returns true if subtitle was found in config
function showSubtitleWithFallback(subtitleId) {
    if (uiManager.subtitles[subtitleId]) {
        uiManager.showSubtitle(subtitleId);
        return true;
    }
    return false;
}

function hideSubtitle() {
    uiManager.hideSubtitle();
}

// What's New popup
const whatsNewOverlay = document.getElementById('whats-new-overlay');
const whatsNewPanel = document.getElementById('whats-new-panel');
const whatsNewCloseBtn = document.getElementById('whats-new-close');

function showWhatsNew() {
    whatsNewOverlay.classList.remove('hidden');
    whatsNewPanel.classList.remove('hidden');
    resetAllKeys(); // Stop movement when popup opens
}

function hideWhatsNew() {
    whatsNewOverlay.classList.add('hidden');
    whatsNewPanel.classList.add('hidden');
    // Show subtitle after closing What's New - try config subtitle, fall back to game name
    const subtitleShown = showSubtitleWithFallback("subtitle_main");
    if (!subtitleShown) {
        // If no subtitle_main defined, show the game name from config
        const gameName = contentPackLoader?.getConfig()?.game?.name || 'Welcome';
        uiManager.subtitleElement.textContent = gameName;
        uiManager.subtitleElement.classList.remove('hidden');
        uiManager.subtitleElement.classList.add('show');
    }
    setTimeout(() => {
        hideSubtitle();
    }, 3000);
    if (!soundManager.isMuted) {
        playSound("magicSFX");
    }
}

whatsNewCloseBtn.addEventListener('click', hideWhatsNew);
whatsNewOverlay.addEventListener('click', hideWhatsNew);

// Dynamic object arrays - populated by ObjectScanner from GLB
let intersectObjects = [];
let intersectObject = "";
// intersectNames is no longer hardcoded - ObjectScanner detects objects automatically
// Objects are detected by naming pattern: b{n}_{type}_{index} or main_{type}_{index}
// Fallback empty array for legacy code that still references it
let intersectNames = [];

// Legacy light object arrays - now handled by LightManager scanning
// These are kept for backward compatibility but should be empty
const lightObjects = [];
const lightObjects2 = [];
const lightObjects3 = [];

// Pass light objects to LightManager (legacy compatibility)
lightManager.setLightObjects(lightObjects, lightObjects2, lightObjects3);
const modalBgOverlay = document.querySelector('.modal-bg-overlay');
const loadingScreen = document.getElementById("loadingScreen");
const loadingText = document.querySelector(".loading-text");
const enterButton = document.querySelector(".enter-button");
const instructions = document.querySelector(".instructions");
const loadingBar = document.getElementById("loadingBar");
const loadingDetails = document.getElementById("loadingDetails");
const loadingPercent = document.getElementById("loadingPercent");
const loadingContent = document.querySelector(".loading-content");

// Renderer warm-up: pre-compile shaders to prevent first-frame lag
let isRendererWarmedUp = false;
function warmUpRenderer() {
    if (isRendererWarmedUp) return Promise.resolve();
    
    // Update loading details
    if (loadingDetails) loadingDetails.textContent = "Warming up GPU...";
    
    return new Promise((resolve) => {
        // Force compile all shaders in the scene
        renderer.compile(scene, camera);
        
        // Do multiple warm-up renders to initialize GPU state (minimal for fast startup)
        const warmUpFrames = 3;
        let frame = 0;
        
        function doWarmUpFrame() {
            renderer.render(scene, camera);
            frame++;
            if (loadingDetails) {
                loadingDetails.textContent = `Compiling shaders... (${frame}/${warmUpFrames})`;
            }
            if (frame < warmUpFrames) {
                requestAnimationFrame(doWarmUpFrame);
            } else {
                // Force a garbage collection opportunity
                renderer.info.reset();
                isRendererWarmedUp = true;
                if (loadingDetails) loadingDetails.textContent = "Ready!";
                resolve();
            }
        }
        
        // Start warm-up renders
        requestAnimationFrame(doWarmUpFrame);
    });
}

const manager = new THREE.LoadingManager();

// Track loading progress
let loadProgress = 0;

manager.onStart = function(url, itemsLoaded, itemsTotal) {
    loadProgress = 0;
    if (loadingBar) loadingBar.style.width = '0%';
    if (loadingPercent) loadingPercent.textContent = '0%';
    if (loadingDetails) loadingDetails.textContent = 'Starting...';
};

manager.onProgress = function(url, itemsLoaded, itemsTotal) {
    // Calculate progress (ensure it's between 0-100)
    loadProgress = Math.min(100, Math.round((itemsLoaded / itemsTotal) * 100));
    
    // Update both bar and percent together
    if (loadingBar) loadingBar.style.width = loadProgress + '%';
    if (loadingPercent) loadingPercent.textContent = loadProgress + '%';
    
    // Show what's being loaded (clean up the filename)
    if (loadingDetails) {
        let filename = url.split('/').pop();
        filename = filename.split('?')[0];
        if (filename.length > 35) {
            filename = filename.substring(0, 32) + '...';
        }
        loadingDetails.textContent = 'Loading: ' + filename;
    }
};

manager.onLoad = function () {
  // Warm up the renderer after all assets are loaded
  warmUpRenderer().then(() => {
    const t1 = gsap.timeline();
    // Hide loading content and show button
    t1.to(loadingContent, {
      opacity: 0,
      duration: 0.3,
    });
    t1.to(enterButton, {
      opacity: 1,
      duration: 0.3,
    });
  });
};
enterButton.style.opacity = "0";
// enterButton click handler is now in startApp()

let loginListenersAttached = false;
function showLoginScreen() {
  const loginScreen = document.getElementById("loginScreen");
  const loginTitle = document.getElementById("login-title");
  
  // Set welcome text from config
  const config = contentPackLoader.getConfig();
  const welcomeText = config?.ui?.loginTitle || config?.game?.loginTitle || 'Welcome to ' + (config?.game?.name || 'Memory City');
  if (loginTitle) loginTitle.textContent = welcomeText;
  
  // Show login screen instantly (no fade to avoid showing background)
  loginScreen.style.opacity = '1';
  loginScreen.classList.remove("hidden");
  
  if (!loginListenersAttached) {
    loginListenersAttached = true;
    document.getElementById("loginButton").addEventListener("click", handleLogin);
    document.getElementById("guestButton").addEventListener("click", handleGuestLogin);
    
    // Enter key: username ? password, password ? login
    const nameInput = document.getElementById('name');
    const pwdInput = document.getElementById('password');
    if (nameInput) {
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); pwdInput.focus(); }
      });
    }
    if (pwdInput) {
      pwdInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); handleLogin(); }
      });
    }
    
    // Password visibility toggle (eye icon)
    const passwordToggle = document.getElementById('passwordToggle');
    const passwordInput = document.getElementById('password');
    if (passwordToggle && passwordInput) {
      passwordToggle.addEventListener('click', () => {
        const eyeOpen = passwordToggle.querySelector('.eye-open');
        const eyeClosed = passwordToggle.querySelector('.eye-closed');
        if (passwordInput.type === 'password') {
          passwordInput.type = 'text';
          eyeOpen.classList.add('hidden');
          eyeClosed.classList.remove('hidden');
        } else {
          passwordInput.type = 'password';
          eyeOpen.classList.remove('hidden');
          eyeClosed.classList.add('hidden');
        }
      });
    }
  }
}
function handleLogin() {
  const username = document.getElementById("name").value.toLowerCase();
  const password = document.getElementById("password").value;
  const loginMessage = document.getElementById("loginMessage");
  
  // Use content pack to validate login
  const user = contentPackLoader.validateLogin(username, password);
  
  if (user) {
    currentUser = user;
    // Check which user based on config order
    isUser1 = (user.id === 'user_1');
    isUser2 = (user.id === 'user_2');
    isGuest = false;
    loginSuccess();
  } else {
    loginMessage.textContent = "Invalid username or password";
    if (!soundManager.isMuted) {
      playSound("errorSFX");
    }
  }
}
function startCameraTransition() {
  if (!character.instance) {
    return;
  }
  
  const titleScreen = document.getElementById("titleScreen");
  const titleImageContainer = titleScreen.querySelector(".title-image-container");
  titleScreen.classList.remove("hidden");
  const defaultCameraPosition = new THREE.Vector3(cx, cy, cz);
  
  // Reduce rendering quality during title screen animation to prevent lag
  const originalPixelRatio = renderer.getPixelRatio();
  renderer.setPixelRatio(0.5);  // Reduce to 50% for smooth animation
  shadowUpdateInterval = 10;  // Reduce shadow updates during animation
  
  // Start camera zoomed OUT (far away), then zoom IN to gameplay position
  camera.position.set(
    character.instance.position.x + cameraOffset.x * 2,
    cameraOffset.y * 1.5,
    character.instance.position.z + cameraOffset.z * 2
  );
  camera.lookAt(character.instance.position);
  camera.zoom = defaultZoom * 0.5;  // Start zoomed out
  camera.updateProjectionMatrix();
  
  const timeline = gsap.timeline();
  timeline.to(titleImageContainer, {
    opacity: 1,
    scale: 1,
    duration: 1.5,
    ease: "power2.out"
  }, 0.5);
  timeline.to(titleImageContainer, {
    scale: 1.05,
    duration: 1.5,
    ease: "power1.inOut",
    yoyo: true,
    repeat: 1
  }, "+=0.2");
  timeline.to(titleImageContainer, {
    opacity: 0,
    scale: 1.2,
    duration: 1,
    ease: "power2.in"
  }, "-=0.5");
  // Zoom IN from far to gameplay position
  timeline.to(camera.position, {
    x: character.instance.position.x + cameraOffset.x,
    y: cameraOffset.y,
    z: character.instance.position.z + cameraOffset.z,
    duration: 3.5,
    ease: "power2.inOut"
  }, 0);
  timeline.to(camera, {
    zoom: defaultZoom,
    duration: 3.5,
    ease: "power2.inOut",
    onUpdate: function() {
      camera.updateProjectionMatrix();
    }
  }, 0);
  timeline.call(function() {
    titleScreen.classList.add("hidden");
    gameStart = true;
    
    // Restore rendering quality after title screen animation completes
    renderer.setPixelRatio(originalPixelRatio);
    shadowUpdateInterval = 2;  // Restore normal shadow update frequency
    
    // Show What's New popup (unless disabled in config)
    if (gameConfig?.gameSettings?.showWhatsNew !== false) {
      showWhatsNew();
    }
  });
}
function handleGuestLogin() {
  isUser1 = false;
  isUser2 = false;
  isGuest = true;
  // Go to character selection instead of loginSuccess
  showCharacterSelection();
}
function loginSuccess() {
    // Go to character selection instead of starting game directly
    showCharacterSelection();
}

// ============================================
// CHARACTER SELECTION SYSTEM
// ============================================
let characterPreviewScene = null;
let characterPreviewCamera = null;
let characterPreviewRenderer = null;
let characterPreviewModel = null;
let characterPreviewAnimationId = null;
let characterPreviewJumping = false;
let characterPreviewBaseY = 0;
let characterPreviewInnerModel = null;
let characterPreviewBaseScale = { x: 1, y: 1, z: 1 };
let characterPreviewIsDragging = false;
let characterPreviewPrevMouseX = 0;
let characterPreviewAutoRotate = true;
let availableCharacters = [];
let currentCharacterIndex = 0;
let selectedCharacterPath = null;
// Track which character is currently loaded in the game scene
let loadedGameCharacterNum = 1;
// Flag to track if game character is being loaded
let isLoadingGameCharacter = false;

// Load a character into the actual game scene (not preview)
// This preloads the character so there's no cut when starting
function loadGameCharacter(charNum, charPath) {
    
    // Return resolved promise if already loaded or loading
    if (loadedGameCharacterNum === charNum) {
        return Promise.resolve();
    }
    if (isLoadingGameCharacter) {
        return Promise.resolve();
    }
    if (!modelLoaded) {
        return Promise.resolve();
    }
    
    isLoadingGameCharacter = true;
    
    // Hide ALL character meshes in scene (from ALL previous GLB loads)
    // This is critical because GLB files contain multiple characters
    scene.traverse((child) => {
        // Hide any character mesh (character_1, character_2, etc. and their variants)
        if (child.name && /^character_\d+($|_sit|_dance|_bike|_dance_head)/i.test(child.name)) {
            child.visible = false;
        }
        // Hide any pet mesh
        if (child.name && /^pet_on_character_\d+/i.test(child.name)) {
            child.visible = false;
        }
    });
    
    // Clear old references
    character.instance = null;
    characterNormalMesh = null;
    characterSitMesh = null;
    characterDanceMesh = null;
    characterDanceHeadMesh = null;
    CharacterOnBike = null;
    petOnCharacter = null;
    petOnCharacterSit = null;
    petOnCharacterDance = null;
    petOnCharacterBike = null;
    
    // Kill existing idle animations
    if (animationManager) {
        animationManager.idleAnimations.forEach(tl => tl.kill());
        animationManager.idleAnimations = [];
    }
    
    // Define mesh names for new character
    const charNames = {
        base: `character_${charNum}`,
        sitting: `character_${charNum}_sit`,
        dancing: `character_${charNum}_dance`,
        biking: `character_${charNum}_bike`,
        danceHead: `character_${charNum}_dance_head`
    };
    const petNames = {
        normal: `pet_on_character_${charNum}`,
        sitting: `pet_on_character_${charNum}_sit`,
        dancing: `pet_on_character_${charNum}_dance`,
        biking: `pet_on_character_${charNum}_bike`
    };
    
    // Update animation manager
    if (animationManager) {
        animationManager.setCharacterNumber(charNum);
    }
    
    // Set active character number
    activeCharacterNumber = charNum;
    
    const modelPath = contentPackLoader.getAssetPath(charPath);
    return loadCharacterModel(modelPath, charNames, charNames, petNames, petNames).then(() => {
        loadedGameCharacterNum = charNum;
        isLoadingGameCharacter = false;
        
        // Pass direct mesh references to AnimationManager
        // This is critical because GLB files contain duplicate meshes
        if (animationManager) {
            animationManager.setCharacterMeshes({
                base: characterNormalMesh,
                sitting: characterSitMesh,
                dancing: characterDanceMesh,
                biking: CharacterOnBike,
                danceHead: characterDanceHeadMesh
            });
            // Setup idle animations AFTER setting mesh references
            animationManager.setupIdleAnimations();
        }
        
    }).catch(err => {
        console.error('[GameChar] Failed to load character:', err);
        isLoadingGameCharacter = false;
    });
}
// Preloaded character GLB cache (keyed by character number)
let preloadedCharacterGLBs = {};

// Preload a character GLB for faster switching
function preloadCharacterGLB(charNum, path) {
    if (preloadedCharacterGLBs[charNum]) return; // Already preloaded
    
    const modelPath = contentPackLoader.getAssetPath(path);
    const preloadLoader = new GLTFLoader();
    
    preloadLoader.load(modelPath, (gltf) => {
        preloadedCharacterGLBs[charNum] = gltf;
    }, undefined, (error) => {
    });
}

function getAvailableCharacters() {
    // Get characters from content pack config
    const config = contentPackLoader.getConfig();
    const characters = [];
    
    if (config && config.models && config.models.characters) {
        for (const [key, value] of Object.entries(config.models.characters)) {
            // Value can be a string (path) or object with model, image, imageBW, name
            let name, path, image, imageBW;
            if (typeof value === 'string') {
                path = value;
                image = null;
                imageBW = null;
                // Get name from characterNames config or derive from key
                name = config.ui?.characterNames?.[key] || 
                       (key === 'main' ? 'Character' : key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()));
            } else {
                path = value.path || value.model;
                image = value.image || null;
                imageBW = value.imageBW || null;
                name = value.name || config.ui?.characterNames?.[key] || key;
            }
            characters.push({
                id: key,
                name: name,
                path: path,
                image: image,
                imageBW: imageBW
            });
        }
    }
    
    // Fallback if no characters defined
    if (characters.length === 0) {
        characters.push({
            id: 'main',
            name: config?.ui?.characterNames?.main || 'Character',
            path: 'models/character_1.glb',
            image: null,
            imageBW: null
        });
    }
    
    return characters;
}

function showCharacterSelection() {
    const loginScreen = document.getElementById("loginScreen");
    const characterScreen = document.getElementById("characterScreen");
    
    // Get available characters first
    availableCharacters = getAvailableCharacters();
    currentCharacterIndex = 0;
    
    // Show character screen instantly (already has background, no fade needed)
    characterScreen.style.opacity = "1";
    characterScreen.classList.remove("hidden");
    
    // Hide login screen instantly
    if (loginScreen && !loginScreen.classList.contains('hidden')) {
        loginScreen.classList.add("hidden");
    }
    
    // Setup preview renderer
    setupCharacterPreview();
    
    // Setup navigation
    setupCharacterNav();
    
    // Load first character
    loadCharacterPreview(currentCharacterIndex);
    
    // Set character selection title from config
    const config = contentPackLoader.getConfig();
    const selectTitle = document.querySelector(".character-title");
    if (selectTitle) {
        selectTitle.textContent = config?.ui?.characterSelectTitle || 'Select Character';
    }
    
    playSound("collectSFX");
}

function setupCharacterPreview() {
    const canvas = document.getElementById("characterPreviewCanvas");
    const container = document.getElementById("character3dPreview");
    
    if (!canvas || !container) {
        console.error('[CharacterSelection] Canvas or container not found!');
        return;
    }
    
    // Use fixed size matching the bigger card
    const previewWidth = 320;
    const previewHeight = 440;
    
    // Create scene with transparent background
    characterPreviewScene = new THREE.Scene();
    // No background color - let it be transparent
    
    // Create camera - positioned to see a character standing at origin
    characterPreviewCamera = new THREE.PerspectiveCamera(45, previewWidth / previewHeight, 0.1, 100);
    characterPreviewCamera.position.set(0, 1.0, 4);  // Look at character from front
    characterPreviewCamera.lookAt(0, 1.0, 0);  // Look at about chest height
    
    // Create renderer with fixed size
    characterPreviewRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    characterPreviewRenderer.setSize(previewWidth, previewHeight);
    characterPreviewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    // Add a debug cube to verify rendering is working
    const debugGeometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const debugMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const debugCube = new THREE.Mesh(debugGeometry, debugMaterial);
    debugCube.position.set(0, 0.5, 0);
    debugCube.name = 'debugCube';
    characterPreviewScene.add(debugCube);
    
    // Soft ambient lighting matching in-game feel
    const ambient = new THREE.AmbientLight(0xffeedd, 0.6);
    characterPreviewScene.add(ambient);

    // Warm hemisphere for natural outdoor feel
    const hemi = new THREE.HemisphereLight(0xfff5e6, 0xc9b896, 0.8);
    characterPreviewScene.add(hemi);

    // Soft sunlight from above-front
    const sun = new THREE.DirectionalLight(0xfff8e8, 0.5);
    sun.position.set(1, 3, 2);
    characterPreviewScene.add(sun);

    // Gentle fill from the side
    const fill = new THREE.DirectionalLight(0xe8e0d8, 0.25);
    fill.position.set(-2, 1, 2);
    characterPreviewScene.add(fill);
    
    // Enable drag-to-rotate interaction
    canvas.style.cursor = 'grab';
    canvas.addEventListener('mousedown', onPreviewMouseDown);
    canvas.addEventListener('mousemove', onPreviewMouseMove);
    canvas.addEventListener('mouseup', onPreviewMouseUp);
    canvas.addEventListener('mouseleave', onPreviewMouseUp);
    // Touch support
    canvas.addEventListener('touchstart', onPreviewTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onPreviewTouchMove, { passive: false });
    canvas.addEventListener('touchend', onPreviewTouchEnd);
    
    // Start animation loop
    animateCharacterPreview();
}

let characterPreviewJumpProgress = 0;

function onPreviewMouseDown(e) {
    characterPreviewIsDragging = true;
    characterPreviewPrevMouseX = e.clientX;
    e.target.style.cursor = 'grabbing';
}

function onPreviewMouseMove(e) {
    if (!characterPreviewIsDragging || !characterPreviewModel) return;
    const deltaX = e.clientX - characterPreviewPrevMouseX;
    characterPreviewModel.rotation.y += deltaX * 0.01;
    characterPreviewPrevMouseX = e.clientX;
}

function onPreviewMouseUp(e) {
    characterPreviewIsDragging = false;
    if (e.target) e.target.style.cursor = 'grab';
}

function onPreviewTouchStart(e) {
    if (e.touches.length === 1) {
        characterPreviewIsDragging = true;
        characterPreviewPrevMouseX = e.touches[0].clientX;
        e.preventDefault();
    }
}

function onPreviewTouchMove(e) {
    if (!characterPreviewIsDragging || !characterPreviewModel || e.touches.length !== 1) return;
    const deltaX = e.touches[0].clientX - characterPreviewPrevMouseX;
    characterPreviewModel.rotation.y += deltaX * 0.01;
    characterPreviewPrevMouseX = e.touches[0].clientX;
    e.preventDefault();
}

function onPreviewTouchEnd() {
    characterPreviewIsDragging = false;
}

function animateCharacterPreview() {
    characterPreviewAnimationId = requestAnimationFrame(animateCharacterPreview);
    
    // Rotate the character (always auto-rotate, drag adds to rotation)
    if (characterPreviewModel) {
        // Always auto-rotate
        characterPreviewModel.rotation.y += 0.008;

        // Breathing idle animation (subtle scale pulse like in-game)
        const time = performance.now() / 1000;
        const breathScale = 1 + Math.sin(time * 1.5) * 0.015; // Subtle breathing
        const bob = Math.sin(time * 1.2) * 0.008; // Tiny vertical bob
        
        if (characterPreviewInnerModel) {
            characterPreviewInnerModel.scale.set(
                characterPreviewBaseScale.x * breathScale,
                characterPreviewBaseScale.y * breathScale,
                characterPreviewBaseScale.z * breathScale
            );
        }
        characterPreviewModel.position.y = characterPreviewBaseY + bob;
    }
    
    if (characterPreviewRenderer && characterPreviewScene && characterPreviewCamera) {
        characterPreviewRenderer.render(characterPreviewScene, characterPreviewCamera);
    }
}

function loadCharacterPreview(index) {
    const char = availableCharacters[index];
    if (!char) {
        console.error('[CharacterSelection] No character at index:', index);
        return;
    }
    
    // Update name display
    const nameElement = document.getElementById("characterName");
    if (nameElement) nameElement.textContent = char.name;
    
    // Update character portrait image
    const portraitElement = document.getElementById("characterPortrait");
    if (portraitElement && char.image) {
        const imagePath = contentPackLoader.getAssetPath(char.image);
        portraitElement.src = imagePath;
        portraitElement.alt = char.name;
    } else if (portraitElement) {
        // Fallback to a placeholder or hide image
        portraitElement.src = '';
    }
    
    // Update black and white portrait image
    const portraitBWElement = document.getElementById("characterPortraitBW");
    if (portraitBWElement && char.imageBW) {
        const imageBWPath = contentPackLoader.getAssetPath(char.imageBW);
        portraitBWElement.src = imageBWPath;
        portraitBWElement.alt = char.name + ' BW';
    } else if (portraitBWElement) {
        portraitBWElement.src = '';
    }
    
    // Update dots
    updateCharacterDots(index);
    
    // Preload the game character GLB in background for faster switching
    const charNumMatch = char.path.match(/character_(\d+)/);
    const preloadCharNum = charNumMatch ? parseInt(charNumMatch[1]) : 1;
    preloadCharacterGLB(preloadCharNum, char.path);
    
    // Remove old model
    if (characterPreviewModel) {
        characterPreviewScene.remove(characterPreviewModel);
        characterPreviewModel = null;
    }
    
    // Reset jump state
    characterPreviewJumping = false;
    characterPreviewJumpProgress = 0;
    
    // Load new model - use contentPackLoader.getAssetPath for correct resolution
    const modelPath = contentPackLoader.getAssetPath(char.path);
    
    const previewLoader = new GLTFLoader();
    previewLoader.load(modelPath, (gltf) => {
        // Get the character number from path (e.g., "models/character_1.glb" -> "1")
        const charNumMatch = char.path.match(/character_(\d+)/);
        const charNum = charNumMatch ? charNumMatch[1] : '1';
        const targetMeshName = `character_${charNum}`;
        
        // Find the target character mesh/group
        let targetObject = null;
        gltf.scene.traverse((child) => {
            if (!targetObject && child.name.toLowerCase() === targetMeshName.toLowerCase()) {
                targetObject = child;
            }
        });
        
        // Fallback: find any character_X mesh
        if (!targetObject) {
            gltf.scene.traverse((child) => {
                if (!targetObject && /^character_\d+$/i.test(child.name)) {
                    targetObject = child;
                }
            });
        }
        
        // Last fallback: use entire scene
        if (!targetObject) {
            targetObject = gltf.scene;
        }
        
        // Clone the target object
        const clonedModel = targetObject.clone();
        
        // Make sure everything is visible
        clonedModel.visible = true;
        clonedModel.traverse((child) => {
            child.visible = true;
        });
        
        // Remove debug cube
        const debugCube = characterPreviewScene.getObjectByName('debugCube');
        if (debugCube) {
            characterPreviewScene.remove(debugCube);
        }
        
        // IMPORTANT: Reset the cloned model's position to origin first
        // This removes the world-space offset from the GLB
        clonedModel.position.set(0, 0, 0);
        
        // Now calculate bounding box (will be relative to the reset position)
        const box = new THREE.Box3().setFromObject(clonedModel);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        
        // Scale to fit nicely in preview
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 2.2 / maxDim;
        
        // Create a container group for proper centering
        const container = new THREE.Group();
        container.add(clonedModel);

        // Position the model within the container to center it on all axes
        // This ensures rotation pivots around the model's center
        clonedModel.position.set(-center.x, -center.y, -center.z);

        // Remember inner model for any subtle animations and store base scale
        characterPreviewInnerModel = clonedModel;
        characterPreviewBaseScale = {
            x: clonedModel.scale.x || 1,
            y: clonedModel.scale.y || 1,
            z: clonedModel.scale.z || 1
        };

        // Set initial rotation to face the camera (add 90 degrees / p/2 to face forward)
        // Reset rotation first, then apply offset to face screen
        

        // Make materials non-glossy to remove unwanted shine
        clonedModel.traverse((child) => {
            if (child.isMesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                mats.forEach((m) => {
                    if (m && 'metalness' in m) m.metalness = 0.0;
                    if (m && 'roughness' in m) m.roughness = 1.0;
                    if (m && 'envMapIntensity' in m) m.envMapIntensity = 0.0;
                    if (m) m.needsUpdate = true;
                });
            }
        });

        // Scale the container
        container.scale.setScalar(scale);

        // After scaling, lift container so feet rest at y=0 in preview
        // lowest point relative to container origin (centered) is (box.min.y - center.y)
        const groundOffset = - (box.min.y - center.y) * scale;
        container.position.y = groundOffset;

        // Store reference to container for rotation
        characterPreviewModel = container;
        characterPreviewBaseY = container.position.y;

        characterPreviewScene.add(characterPreviewModel);
        
        // Force a render
        if (characterPreviewRenderer && characterPreviewScene && characterPreviewCamera) {
            characterPreviewRenderer.render(characterPreviewScene, characterPreviewCamera);
        }
        
        // Store selected path
        selectedCharacterPath = char.path;
    }, undefined, (error) => {
        console.error('[CharacterSelection] Failed to load character:', error);
    });
}

function setupCharacterNav() {
    const prevBtn = document.getElementById("prevCharacterBtn");
    const nextBtn = document.getElementById("nextCharacterBtn");
    const continueBtn = document.getElementById("characterContinueBtn");
    const dotsContainer = document.getElementById("characterDots");
    
    // Create dots
    dotsContainer.innerHTML = '';
    availableCharacters.forEach((_, i) => {
        const dot = document.createElement("div");
        dot.className = "character-dot" + (i === 0 ? " active" : "");
        dot.addEventListener("click", () => selectCharacter(i));
        dotsContainer.appendChild(dot);
    });
    
    // Hide nav buttons if only one character
    if (availableCharacters.length <= 1) {
        prevBtn.classList.add("hidden");
        nextBtn.classList.add("hidden");
        dotsContainer.style.display = "none";
    } else {
        prevBtn.classList.remove("hidden");
        nextBtn.classList.remove("hidden");
        dotsContainer.style.display = "flex";
    }
    
    // Navigation handlers (wrap around with slide animation)
    prevBtn.onclick = () => {
        const card = document.getElementById("characterCard");
        if (!card || card.classList.contains('slide-left-out') || card.classList.contains('slide-right-out')) return;
        
        // Slide out to right (going to previous = slide right)
        card.classList.add('slide-right-out');
        
        setTimeout(() => {
            // Update index
            if (currentCharacterIndex > 0) {
                currentCharacterIndex--;
            } else {
                currentCharacterIndex = availableCharacters.length - 1; // Wrap to last
            }
            loadCharacterPreview(currentCharacterIndex);
            updateNavButtons();
            
            // Preload game character in background
            const char = availableCharacters[currentCharacterIndex];
            const charNumMatch = char?.path?.match(/character_(\d+)/);
            const charNum = charNumMatch ? parseInt(charNumMatch[1]) : 1;
            loadGameCharacter(charNum, char.path);
            
            // Remove out animation, add in animation
            card.classList.remove('slide-right-out');
            card.classList.add('slide-right-in');
            
            setTimeout(() => {
                card.classList.remove('slide-right-in');
            }, 300);
        }, 300);
        
        playSound("clickSFX");
    };
    
    nextBtn.onclick = () => {
        const card = document.getElementById("characterCard");
        if (!card || card.classList.contains('slide-left-out') || card.classList.contains('slide-right-out')) return;
        
        // Slide out to left (going to next = slide left)
        card.classList.add('slide-left-out');
        
        setTimeout(() => {
            // Update index
            if (currentCharacterIndex < availableCharacters.length - 1) {
                currentCharacterIndex++;
            } else {
                currentCharacterIndex = 0; // Wrap to first
            }
            loadCharacterPreview(currentCharacterIndex);
            updateNavButtons();
            
            // Preload game character in background
            const char = availableCharacters[currentCharacterIndex];
            const charNumMatch = char?.path?.match(/character_(\d+)/);
            const charNum = charNumMatch ? parseInt(charNumMatch[1]) : 1;
            loadGameCharacter(charNum, char.path);
            
            // Remove out animation, add in animation
            card.classList.remove('slide-left-out');
            card.classList.add('slide-left-in');
            
            setTimeout(() => {
                card.classList.remove('slide-left-in');
            }, 300);
        }, 300);
        
        playSound("clickSFX");
    };
    
    // Continue button - proceed to game
    continueBtn.onclick = () => {
        confirmCharacterSelection();
    };
    
    // Back button - go back to login screen
    const backBtn = document.getElementById("characterBackBtn");
    if (backBtn) {
        backBtn.onclick = () => {
            goBackToLogin();
        };
    }
    
    updateNavButtons();
}

function selectCharacter(index) {
    if (index === currentCharacterIndex) return;
    
    const card = document.getElementById("characterCard");
    if (!card || card.classList.contains('slide-left-out') || card.classList.contains('slide-right-out')) return;
    
    // Determine slide direction based on index
    const slideDir = index > currentCharacterIndex ? 'left' : 'right';
    card.classList.add(`slide-${slideDir}-out`);
    
    setTimeout(() => {
        currentCharacterIndex = index;
        loadCharacterPreview(index);
        updateNavButtons();
        
        card.classList.remove(`slide-${slideDir}-out`);
        card.classList.add(`slide-${slideDir}-in`);
        
        setTimeout(() => {
            card.classList.remove(`slide-${slideDir}-in`);
        }, 300);
    }, 300);
    
    playSound("clickSFX");
}

function updateCharacterDots(index) {
    const dots = document.querySelectorAll(".character-dot");
    dots.forEach((dot, i) => {
        dot.classList.toggle("active", i === index);
    });
}

function updateNavButtons() {
    // Buttons always enabled since they wrap around
    const prevBtn = document.getElementById("prevCharacterBtn");
    const nextBtn = document.getElementById("nextCharacterBtn");
    prevBtn.disabled = false;
    nextBtn.disabled = false;
}

function goBackToLogin() {
    const characterScreen = document.getElementById("characterScreen");
    const loginScreen = document.getElementById("loginScreen");
    
    playSound("clickSFX");
    
    // Stop preview animation
    if (characterPreviewAnimationId) {
        cancelAnimationFrame(characterPreviewAnimationId);
        characterPreviewAnimationId = null;
    }
    
    // Cleanup preview resources
    if (characterPreviewRenderer) {
        characterPreviewRenderer.dispose();
    }
    characterPreviewScene = null;
    characterPreviewCamera = null;
    characterPreviewRenderer = null;
    characterPreviewModel = null;
    
    // Hide character screen, show login screen
    characterScreen.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    
    // Reset user state
    currentUser = null;
    isUser1 = false;
    isUser2 = false;
    isGuest = false;
}

function confirmCharacterSelection() {
    const characterScreen = document.getElementById("characterScreen");
    
    playSound("collectSFX");
    
    // Stop preview animation
    if (characterPreviewAnimationId) {
        cancelAnimationFrame(characterPreviewAnimationId);
        characterPreviewAnimationId = null;
    }
    
    // Cleanup preview resources
    if (characterPreviewRenderer) {
        characterPreviewRenderer.dispose();
    }
    characterPreviewScene = null;
    characterPreviewCamera = null;
    characterPreviewRenderer = null;
    characterPreviewModel = null;
    
    // Hide character screen instantly (no fade to avoid showing background)
    characterScreen.classList.add("hidden");
    characterScreen.remove();
    
    // Now start the actual game transition
    startGameAfterCharacterSelection();
}

async function startGameAfterCharacterSelection() {
    // Extract character number from selected path
    const selectedChar = availableCharacters[currentCharacterIndex];
    const charNumMatch = selectedChar?.path?.match(/character_(\d+)/);
    const charNum = charNumMatch ? parseInt(charNumMatch[1]) : 1;
    
    // Set active character number globally
    activeCharacterNumber = charNum;
    
    // Update animation manager with correct character number
    if (animationManager) {
        animationManager.setCharacterNumber(charNum);
    }
    
    // If character was not already preloaded during selection, load now and WAIT for it
    if (loadedGameCharacterNum !== charNum && !isLoadingGameCharacter) {
        await loadGameCharacter(charNum, selectedChar.path);
    } else {
    }
    
    // Start the title screen camera transition (only after character is loaded)
    startCameraTransition();
    
    setTimeout(() => {
        playSound("windSFX");
    }, 1000);
    
    // Start location background sounds from config
    playLocationBgSounds('main');
    
    // Turn off all building lights and main area lights at start
    Object.keys(buildingConfigs).forEach(buildingNum => {
        lightManager.turnOffBuildingLights(buildingNum);
    });
    lightManager.turnOffMainLights();
}

// ============================================
// END CHARACTER SELECTION SYSTEM
// ============================================

const loader = new GLTFLoader(manager);
let characterNormalMesh = null;
let characterSitMesh = null;
let characterDanceMesh = null;
let characterDanceHeadMesh = null;
let thebikemesh = null;
let modelLoaded = false;

// Track which character number is currently active
let activeCharacterNumber = 1;

// Interactive object patterns for click detection
// Uses generic numbered format - no hardcoded building names
const interactivePatterns = [
    // New numbered format (config-driven)
    /^b\d+_(note|phone|animal|item|character|tape|secret|switch|screen|exit|enter)_\d+$/i,
    /^b\d+_(exit|collider)$/i,
    /^main_(trigger|note|animal|character|npc)_\d+$/i,
    /^enter_building_\d+$/i,
    /^exit_building_\d+$/i,
    // Generic interactive objects (works with any content pack)
    /^(note|phone|item|tape|secret|switch|screen|character|animal|pet|companion|collectible|npc)_?\d*$/i,
    /^(bin|garage|bush|trash|mailbox|vendor|vending|atm)_?\d*$/i,
    // Generic enter/exit patterns (building number only)
    /^enter_\w+$/i,
    /^exit_\w+$/i,
    // Common interactive object names
    /^(door|button|lever|chest|box|crate|sign|poster|billboard|tv|computer|arcade)_?\d*$/i
];

// Map object names to config keys
// For building-specific objects (b1_note_1), returns full key first, then falls back to generic
// e.g., "b1_note_1" returns "b1_note_1" (for building-specific content)
// e.g., "note_1" returns "note_1" (for generic content)
// e.g., "main_note_1" returns "main_note_1" (for main map content)
function getConfigKey(objectName, type) {
    const lowerName = objectName.toLowerCase();
    
    // Handle main_type_X pattern - return full key for main map content
    const mainMatch = lowerName.match(/^main_(note|phone|tape|item|secret|animal|character)_(\d+)$/i);
    if (mainMatch) {
        return lowerName;
    }
    
    // Handle b{n}_type_X pattern - RETURN FULL KEY for building-specific content
    const buildingMatch = lowerName.match(/^b\d+_(note|phone|tape|item|secret|animal|character)_(\d+)$/i);
    if (buildingMatch) {
        // Return the full building-specific key (e.g., "b1_note_1")
        return lowerName;
    }
    
    // Handle legacy numbered names (note1, note_two, Phone_one, etc.)
    const legacyNumberedMatch = lowerName.match(/^(note|phone|tape|item|secret)[\s_]*(one|two|three|four|\d+)?$/i);
    if (legacyNumberedMatch) {
        const typeBase = legacyNumberedMatch[1];
        const numPart = legacyNumberedMatch[2];
        let num = 1;
        if (numPart) {
            const numMap = { 'one': 1, 'two': 2, 'three': 3, 'four': 4 };
            num = numMap[numPart.toLowerCase()] || parseInt(numPart) || 1;
        }
        return `${typeBase}_${num}`;
    }
    
    // If already in type_N format, return as-is
    if (lowerName.match(/^(note|phone|tape|item|secret)_\d+$/i)) {
        return lowerName;
    }
    
    // Default: assume type_1
    return `${type}_1`;
}

// Helper to get config with fallback (try building-specific key first, then generic)
function getConfigWithFallback(configSection, key) {
    if (!configSection) return null;
    
    // Try exact key first (e.g., "b1_note_1")
    if (configSection[key]) {
        return configSection[key];
    }
    
    // If building-specific key, try fallback to generic (e.g., "b1_note_1" -> "note_1")
    const buildingMatch = key.match(/^b\d+_(note|phone|tape|item|secret)_(\d+)$/i);
    if (buildingMatch) {
        const genericKey = `${buildingMatch[1]}_${buildingMatch[2]}`;
        if (configSection[genericKey]) {
            return configSection[genericKey];
        }
    }
    
    return null;
}

// Function to load character from a separate GLB file
// Returns a Promise that resolves when loading is complete
function loadCharacterModel(modelPath, charNames, legacyCharNames, petNames, legacyPetNames) {
    
    // Extract character number from charNames
    const charNumMatchOuter = charNames.base.match(/character_(\d+)/);
    const charNumOuter = charNumMatchOuter ? parseInt(charNumMatchOuter[1]) : 1;
    
    return new Promise((resolve, reject) => {
        // Flexible matching - check exact name, legacy name, OR pattern match
        const matchNameFlexible = (childName, newName, legacyName, pattern) => {
            if (childName === newName || childName === legacyName) return true;
            // Also match by pattern (e.g., /^character_\d+$/ for any character_X)
            if (pattern && pattern.test(childName)) return true;
            return false;
        };
        
        const processGLB = (glb) => {
            
            // Add to scene
            scene.add(glb.scene);
            
            // Collect mesh names for debug
            const meshNames = [];
            glb.scene.traverse((child) => {
                if (child.name) meshNames.push(child.name);
            });
            
            // Track what mesh names we actually found (for AnimationManager)
            let foundCharNames = {
                base: null,
                sitting: null,
                dancing: null,
                biking: null,
                danceHead: null
            };
            
            glb.scene.traverse((child) => {
                // ONLY match meshes for the SPECIFIC character number we're loading
                // This is critical because GLB files may contain multiple characters
                
                // Main character mesh - EXACT match for this character number
                if (child.name === `character_${charNumOuter}` || 
                    child.name === charNames.base ||
                    (charNumOuter === 1 && child.name === 'Character')
                ) {
                    // Use config spawn position if available, otherwise use GLB mesh position
                    const configSpawn = contentPackLoader.getMainSpawnPosition();
                    if (configSpawn) {
                        character.spawnPosition.set(configSpawn.x || 0, configSpawn.y || 0, configSpawn.z || 0);
                        child.position.copy(character.spawnPosition);
                    } else {
                        character.spawnPosition.copy(child.position);
                    }
                    character.instance = child;
                    characterNormalMesh = child;
                    foundCharNames.base = child.name;
                    child.userData.originalScale = { x: child.scale.x, y: child.scale.y, z: child.scale.z };
                    child.visible = true;
                    playerCollider.start.copy(character.spawnPosition).add(_capsuleStartOffset);
                    playerCollider.end.copy(character.spawnPosition).add(_capsuleEndOffset);
                    child.castShadow = true;
                    child.receiveShadow = true;
                    // Update ground plane position based on character spawn
                    updateGroundPlanePosition();
                }
                
                // Sitting pose - EXACT match for this character number
                if (child.name === `character_${charNumOuter}_sit` ||
                    child.name === charNames.sitting ||
                    (charNumOuter === 1 && child.name === 'Character_sit')
                ) {
                    characterSitMesh = child;
                    characterSitMesh.visible = false;
                    foundCharNames.sitting = child.name;
                    child.userData.originalScale = { x: child.scale.x, y: child.scale.y, z: child.scale.z };
                }
                
                // Dancing pose - EXACT match for this character number
                if (child.name === `character_${charNumOuter}_dance` ||
                    child.name === charNames.dancing ||
                    (charNumOuter === 1 && child.name === 'Character_dance')
                ) {
                    characterDanceMesh = child;
                    characterDanceMesh.visible = false;
                    foundCharNames.dancing = child.name;
                    child.userData.originalScale = { x: child.scale.x, y: child.scale.y, z: child.scale.z };
                }
                
                // Biking pose - EXACT match for this character number
                if (child.name === `character_${charNumOuter}_bike` ||
                    child.name === charNames.biking ||
                    (charNumOuter === 1 && child.name === 'Character_bike')
                ) {
                    CharacterOnBike = child;
                    CharacterOnBike.visible = false;
                    foundCharNames.biking = child.name;
                    child.userData.originalScale = { x: child.scale.x, y: child.scale.y, z: child.scale.z };
                }
                
                // Dance head - EXACT match for this character number
                if (child.name === `character_${charNumOuter}_dance_head` ||
                    child.name === charNames.danceHead ||
                    (charNumOuter === 1 && child.name === 'Character_dance_head')
                ) {
                    characterDanceHeadMesh = child;
                    characterDanceHeadMesh.visible = false;
                    foundCharNames.danceHead = child.name;
                    child.userData.originalScale = { x: child.scale.x, y: child.scale.y, z: child.scale.z };
                }
                
                // Pet meshes - EXACT match for this character number
                if (child.name === `pet_on_character_${charNumOuter}` ||
                    (charNumOuter === 1 && (child.name === 'pet_on_character' || child.name === 'Pet_on_character'))
                ) {
                    petOnCharacter = child;
                    petOnCharacter.visible = false;
                }
                if (child.name === `pet_on_character_${charNumOuter}_sit` ||
                    (charNumOuter === 1 && child.name === 'pet_on_character_sit')
                ) {
                    petOnCharacterSit = child;
                    petOnCharacterSit.visible = false;
                }
                if (child.name === `pet_on_character_${charNumOuter}_bike` ||
                    (charNumOuter === 1 && child.name === 'pet_on_character_bike')
                ) {
                    petOnCharacterBike = child;
                    petOnCharacterBike.visible = false;
                }
                if (child.name === `pet_on_character_${charNumOuter}_dance` ||
                    (charNumOuter === 1 && child.name === 'pet_on_character_dance')
                ) {
                    petOnCharacterDance = child;
                    petOnCharacterDance.visible = false;
                }
                
                // HIDE meshes for OTHER characters in this GLB (so they don't show up)
                const otherCharMatch = child.name.match(/^character_(\d+)/i);
                if (otherCharMatch) {
                    const meshCharNum = parseInt(otherCharMatch[1]);
                    if (meshCharNum !== charNumOuter) {
                        child.visible = false;
                    }
                }
                const otherPetMatch = child.name.match(/^pet_on_character_(\d+)/i);
                if (otherPetMatch) {
                    const meshCharNum = parseInt(otherPetMatch[1]);
                    if (meshCharNum !== charNumOuter) {
                        child.visible = false;
                    }
                }
            });
            
            
            // CRITICAL: Update AnimationManager with the ACTUAL mesh names found
            if (animationManager && foundCharNames.base) {
                animationManager.setActualCharacterNames(foundCharNames);
            }
            
            // Update BikePhysics if needed
            if (CharacterOnBike) {
                bikePhysics.setBikeMesh(thebikemesh, CharacterOnBike);
            }
            
            resolve(); // Signal that loading is complete
        };
        
        // Check if we have a preloaded GLB
        if (preloadedCharacterGLBs[charNumOuter]) {
            // Clone the preloaded scene to avoid modifying the cache
            const clonedScene = preloadedCharacterGLBs[charNumOuter].scene.clone(true);
            processGLB({ scene: clonedScene });
        } else {
            // Load fresh
            loader.load(modelPath,
                function (glb) {
                    processGLB(glb);
                },
                undefined,
                function (error) {
                    console.error('[Character] Error loading character model:', error);
                    reject(error);
                }
            );
        }
    });
}

// Function to load main model - called after content pack is selected
function loadMainModel() {
    if (modelLoaded) return;
    
    const mainModelPath = contentPackLoader.getMainModel();
    
    loader.load(mainModelPath,
    function (glb) {
        glb.scene.name = 'main_scene';
        scene.add(glb.scene);
        
        // Get the active character number (default 1, or from selection)
        const activeCharNum = activeCharacterNumber || 1;
        
        // Get character mesh names from content pack for the ACTIVE character
        const charNames = contentPackLoader.getCharacterMeshNames(activeCharNum);
        const petNames = contentPackLoader.getPetMeshNames(activeCharNum);
        
        // Legacy names fallback (for GLB files not yet renamed)
        const legacyCharNames = {
            base: 'Character',
            sitting: 'Character_sit',
            dancing: 'Character_dance',
            biking: 'character_1_bike',
            danceHead: 'Character_dance_head'
        };
        // Note: pet names in GLB are lowercase (pet_on_character, not Pet_on_character)
        const legacyPetNames = {
            normal: 'pet_on_character',
            sitting: 'pet_on_character_sit',
            dancing: 'pet_on_character_dance',
            biking: 'pet_on_character_bike'
        };
        
        // Helper to match new or legacy names
        const matchName = (childName, newName, legacyName) => {
            return childName === newName || childName === legacyName;
        };
        
        glb.scene.traverse((child) => {
            // Hide ALL character meshes from OTHER characters (not the active one)
            // This handles character_2, character_2_sit, character_2_dance, etc when using character_1
            // IMPORTANT: Must be exact character mesh names, not partial matches like enter_building
            const charMeshMatch = child.name.match(/^character_(\d+)($|_sit|_dance|_bike|_dance_head)/i);
            if (charMeshMatch) {
                const meshCharNum = parseInt(charMeshMatch[1]);
                if (meshCharNum !== activeCharNum) {
                    child.visible = false;
                    return; // Skip further processing for this mesh
                }
            }
            
            // Also hide pet meshes for other characters
            const petMeshMatch = child.name.match(/^pet_on_character_(\d+)/i);
            if (petMeshMatch) {
                const meshCharNum = parseInt(petMeshMatch[1]);
                if (meshCharNum !== activeCharNum) {
                    child.visible = false;
                    return;
                }
            }
            
            // Pet meshes (pet_on_character_1 OR Pet_on_character)
            if (matchName(child.name, petNames.normal, legacyPetNames.normal)) {
                petOnCharacter = child;
                petOnCharacter.visible = false;
            }
            if (matchName(child.name, petNames.sitting, legacyPetNames.sitting)) {
                petOnCharacterSit = child;
                petOnCharacterSit.visible = false;
            }
            if (matchName(child.name, petNames.biking, legacyPetNames.biking)) {
                petOnCharacterBike = child;
                petOnCharacterBike.visible = false;
            }
            if (matchName(child.name, charNames.biking, 'Character_bike')) {
                CharacterOnBike = child;
                CharacterOnBike.visible = false;
            }
            if (matchName(child.name, petNames.dancing, legacyPetNames.dancing)) {
                petOnCharacterDance = child;
                petOnCharacterDance.visible = false;
            }
            // Main character mesh (character_1 OR Character)
            if (matchName(child.name, charNames.base, legacyCharNames.base)) {
                // Use config spawn position if available, otherwise use GLB mesh position
                const configSpawn = contentPackLoader.getMainSpawnPosition();
                if (configSpawn) {
                    character.spawnPosition.set(configSpawn.x || 0, configSpawn.y || 0, configSpawn.z || 0);
                    child.position.copy(character.spawnPosition);
                } else {
                    character.spawnPosition.copy(child.position);
                }
                character.instance = child;
                characterNormalMesh = child;
                // Store TRUE original scale for animations
                child.userData.originalScale = { x: child.scale.x, y: child.scale.y, z: child.scale.z };
                playerCollider.start
                    .copy(character.spawnPosition)
                    .add(_capsuleStartOffset);
                playerCollider.end
                    .copy(character.spawnPosition)
                    .add(_capsuleEndOffset);
                // Update ground plane position based on character spawn
                updateGroundPlanePosition();
            }
            // Sitting pose (character_1_sit OR Character_sit)
            if (matchName(child.name, charNames.sitting, legacyCharNames.sitting)) {
                characterSitMesh = child;
                characterSitMesh.visible = false;
                // Store TRUE original scale for animations
                child.userData.originalScale = { x: child.scale.x, y: child.scale.y, z: child.scale.z };
            }
            if (child.name === "the_bike") {
                thebikemesh = child;
                thebikemesh.visible = true;
                // Enable shadows for bike and all its children
                thebikemesh.castShadow = true;
                thebikemesh.receiveShadow = true;
                thebikemesh.traverse((part) => {
                    if (part.isMesh) {
                        part.castShadow = true;
                        part.receiveShadow = true;
                    }
                });
            }
            // Dancing pose (character_1_dance OR Character_dance)
            if (matchName(child.name, charNames.dancing, legacyCharNames.dancing)) {
                characterDanceMesh = child;
                characterDanceMesh.visible = false;
                // Store TRUE original scale for animations
                child.userData.originalScale = { x: child.scale.x, y: child.scale.y, z: child.scale.z };
            }
            // Main collider (main_collider OR Ground_Collider)
            if (child.name === "main_collider" || child.name === "Ground_Collider") {
                // The collider might be a group - traverse to find mesh children
                if (child.isMesh && child.geometry) {
                    // Make sure world matrix is updated before adding to octree
                    child.updateWorldMatrix(true, true);
                    colliderOctree.fromGraphNode(child);
                } else if (!child.isMesh) {
                    // It's a group/object - traverse to add all mesh children
                    child.traverse((colliderChild) => {
                        if (colliderChild.isMesh && colliderChild.geometry) {
                            colliderChild.updateWorldMatrix(true, true);
                            colliderOctree.fromGraphNode(colliderChild);
                        }
                    });
                }
                child.visible = false;
            }
            
            // Detect interactive objects by naming pattern (b1_note_1, main_trigger_1, etc.)
            // Exclude screens (bX_screen_X) - they are not clickable, just controlled by switches
            const isScreen = /^b\d+_screen/i.test(child.name);
            const isInteractive = !isScreen && (interactivePatterns.some(pattern => pattern.test(child.name)) ||
                                  intersectNames.includes(child.name));
            
            // Store screen objects for switch control
            if (isScreen && child.isMesh) {
                // Store original material properties for screen toggle
                if (!window.screenOriginalMaterials) window.screenOriginalMaterials = {};
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        window.screenOriginalMaterials[child.name] = child.material.map(m => ({
                            color: m.color ? m.color.clone() : null,
                            emissive: m.emissive ? m.emissive.clone() : null,
                            emissiveIntensity: m.emissiveIntensity || 0
                        }));
                    } else {
                        window.screenOriginalMaterials[child.name] = {
                            color: child.material.color ? child.material.color.clone() : null,
                            emissive: child.material.emissive ? child.material.emissive.clone() : null,
                            emissiveIntensity: child.material.emissiveIntensity || 0
                        };
                    }
                }
            }
            
            if (isInteractive) {
                if (child.isMesh) {
                    child.userData.clickName = child.name;
                    intersectObjects.push(child);
                }
                else {
                    child.traverse(childMesh => {
                        if (childMesh.isMesh) {
                            childMesh.userData.clickName = child.name;
                            intersectObjects.push(childMesh);
                        }
                    });
                }
            }
            if (child.isMesh) {
                // Selective shadow casting for performance
                // Only important/visible objects cast shadows
                // Using generic patterns: character_, pet_, vehicle_, b{n}_, main_
                const shadowCasterPatterns = ['character', 'pet', 'vehicle', 'bike', 'animal', 'companion',
                    'building', 'tree', 'lamp', 'bench', 'table', 'chair', 'wheel'];
                const noShadowObjects = ['ground', 'floor', 'road', 'grass', 'sky', 'water', 'decal', 
                    'particle', 'light', 'helper', 'collider', 'trigger'];
                
                const nameLower = (child.name || '').toLowerCase();
                const parentNameLower = (child.parent?.name || '').toLowerCase();

                // Add config-driven noShadow models
                const configNoShadow = Array.isArray(gameConfig?.noShadow) ? gameConfig.noShadow : [];
                const isConfigNoShadow = configNoShadow.some(name => {
                    if (!name) return false;
                    const n = String(name).toLowerCase();
                    return nameLower === n || parentNameLower === n;
                });
                
                // Check if object should cast shadows (generic patterns)
                const shouldCastShadow = shadowCasterPatterns.some(s => 
                    nameLower.includes(s.toLowerCase()) || parentNameLower.includes(s.toLowerCase())
                );
                const shouldNotCastShadow = noShadowObjects.some(s => {
                    if (!s) return false;
                    return nameLower.includes(String(s).toLowerCase()) || parentNameLower.includes(String(s).toLowerCase());
                }) || isConfigNoShadow;
                
                child.castShadow = shouldCastShadow && !shouldNotCastShadow;
                child.receiveShadow = !shouldNotCastShadow;  // Most objects receive shadows
                
                // Frustum culling optimization
                child.frustumCulled = true;
                
                // Check parent for interactive patterns too
                const parentIsInteractive = child.parent && (
                    interactivePatterns.some(pattern => pattern.test(child.parent.name)) ||
                    intersectNames.includes(child.parent.name)
                );
                if (parentIsInteractive) {
                    child.userData.clickName = child.parent.name;
                    intersectObjects.push(child);
                }
                
                // Pre-upload textures to GPU to prevent first-frame lag
                if (child.material) {
                    const materials = Array.isArray(child.material) ? child.material : [child.material];
                    materials.forEach(mat => {
                        if (mat.map) renderer.initTexture(mat.map);
                        if (mat.normalMap) renderer.initTexture(mat.normalMap);
                        if (mat.roughnessMap) renderer.initTexture(mat.roughnessMap);
                        if (mat.metalnessMap) renderer.initTexture(mat.metalnessMap);
                        if (mat.emissiveMap) renderer.initTexture(mat.emissiveMap);
                        if (mat.aoMap) renderer.initTexture(mat.aoMap);
                    });
                }
            }
        });
        
        // START ANIMATION LOOP after assets are loaded (so scene is populated)
        animate();
        
        // Setup GLB embedded animations (for main_animated_x meshes)
        if (glb.animations && glb.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(glb.scene);
            glb.animations.forEach((clip) => {
                const action = mixer.clipAction(clip);
                action.setLoop(THREE.LoopRepeat);
                action.play();
            });
            glbAnimationMixers.push(mixer);
        }
        
        // If character not found in main model, try loading from separate character GLB
        if (!character.instance) {
            const characterModelPath = contentPackLoader.getCharacterModel();
            if (characterModelPath) {
                loadCharacterModel(characterModelPath, charNames, legacyCharNames, petNames, legacyPetNames);
            } else {
                console.error('[CRITICAL] ?? Character mesh not found! Expected:', charNames.base);
                console.error('[CRITICAL] Check if GLB contains a mesh named "' + charNames.base + '"');
            }
        }
        
        if (colliderOctree.triangles && colliderOctree.triangles.length === 0) {
        }
        
        // Store light materials quickly (no lag)
        lightManager.storeOriginalMaterials(scene, lightObjects);
        lightManager.storeOriginalMaterials2(scene, lightObjects2);
        lightManager.storeOriginalMaterials3(scene, lightObjects3);
        // Update BikePhysics with bike mesh references
        bikePhysics.setBikeMesh(thebikemesh, CharacterOnBike);
        
        // Initialize dynamic systems from content pack config
        initDynamicSystems(glb.scene);
        
        // DEFER idle animations until game is fully playable (2+ seconds)
        // This prevents GSAP compilation lag on startup
        // Only setup initial idle animations if character 1 is active (default)
        // If user selects a different character, that flow will setup its own idle animations
        setTimeout(() => {
            // Only run if character 1 is still active (no character selection happened)
            if (activeCharacterNumber === 1) {
                // Pass direct mesh references to AnimationManager BEFORE setting up idle
                if (animationManager) {
                    animationManager.setCharacterMeshes({
                        base: characterNormalMesh,
                        sitting: characterSitMesh,
                        dancing: characterDanceMesh,
                        biking: CharacterOnBike,
                        danceHead: characterDanceHeadMesh
                    });
                }
                setupIdleAnimations();
            } else {
            }
        }, 2000);
        
        modelLoaded = true;

        // Debug: Log all character-like objects in scene for dialogue proximity
        scene.traverse((child) => {
            if (child.name && /character/i.test(child.name)) {
            }
        });
        const dlgConfig = contentPackLoader?.config?.dialogue;
    }
);
}
let petOnCharacter = null;
let petOnCharacterSit = null;
let petOnCharacterDance = null;
let petOnCharacterBike = null;
let CharacterOnBike = null;
// Pet/character meshes are now found in loadMainModel using numbered names
// (pet_on_character_1, character_1_bike, etc.)
const sun = new THREE.DirectionalLight(0xffffff, 1.0);
sun.castShadow = true;
sun.position.set(-90, 100, 60);
sun.shadow.mapSize.width = 1024;  // Increased for BasicShadowMap quality
sun.shadow.mapSize.height = 1024;
sun.shadow.camera.left = -150;    // Tighter bounds = better shadow resolution
sun.shadow.camera.right = 150;
sun.shadow.camera.top = 80;
sun.shadow.camera.bottom = -80;
sun.shadow.camera.near = 10;      // Increased near plane
sun.shadow.camera.far = 300;      // Reduced far plane
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;     // Reduces shadow acne
scene.add(sun);
const light = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(light);

// Gray ground plane - does NOT receive shadows
// Position will be updated dynamically based on spawn position
const groundGeometry = new THREE.PlaneGeometry(500, 500);
const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -50; // Will be repositioned when character spawns
ground.position.z = 0;
ground.receiveShadow = false;
scene.add(ground);

// Update ground plane to be below character spawn
function updateGroundPlanePosition() {
    if (character.spawnPosition) {
        ground.position.y = character.spawnPosition.y - 30; // 30 units below spawn
        ground.position.x = character.spawnPosition.x;
        ground.position.z = character.spawnPosition.z;
    }
}

// isCharacterReady getter/setter that syncs with animationManager
function getIsCharacterReady() {
  return animationManager.isCharacterReady;
}
function setIsCharacterReady(val) {
  animationManager.isCharacterReady = val;
}

function resetCharacterReady() {
  animationManager.isCharacterReady = true;
}

// Expose to global scope for UIManager
window.resetCharacterReady = resetCharacterReady;

// --- Consolidated proximity detection (single scene.traverse for all 3 checks) ---
const _dialogueWorldPos = new THREE.Vector3();
const _taskWorldPos = new THREE.Vector3();
const _interactWorldPos = new THREE.Vector3();
let _dialogueDebugLogged = false;

function updateAllProximities(playerPos) {
    const dialogueActive = dialogueManager && dialogueManager.isActive();
    const taskActive = taskManager && taskManager.isActive();
    const checkDialogue = dialogueManager && !dialogueActive;
    const checkTask = taskManager && !taskActive && !dialogueActive;
    const checkInteract = taskManager && !taskActive && !dialogueActive;

    if (!checkDialogue && !checkTask && !checkInteract) return;

    const playerMeshName = character.instance ? character.instance.name : '';

    // Pre-gather name sets for task/interact
    let taskItemNames = null, interactNames = null;
    if (checkTask) taskItemNames = taskManager.getAvailableItemMeshNames();
    if (checkInteract) interactNames = taskManager.getAvailableInteractMeshNames();
    const hasTaskItems = taskItemNames && taskItemNames.size > 0;
    const hasInteractItems = interactNames && interactNames.size > 0;

    // Early-clear empty sets
    if (checkTask && !hasTaskItems && nearestTaskItem) { nearestTaskItem = null; hideTaskIndicator(); }
    if (checkInteract && !hasInteractItems && nearestInteractItem) { nearestInteractItem = null; hideInteractIndicator(); }

    // Dialogue: also scan intersectObjects (cheap array)
    const searchTargets = checkDialogue ? new Set() : null;
    if (checkDialogue) {
        for (let i = 0; i < intersectObjects.length; i++) {
            const obj = intersectObjects[i];
            if (!obj.name || obj === character.instance) continue;
            if (/character_\d+$/i.test(obj.name)) searchTargets.add(obj);
        }
    }

    let tClosest = null, tClosestDist = Infinity;
    let iClosest = null, iClosestDist = Infinity;

    // --- SINGLE scene.traverse for all active checks ---
    scene.traverse((child) => {
        if (!child.name || !child.visible) return;

        // Dialogue: collect character meshes
        if (checkDialogue && child !== character.instance &&
            /character_\d+$/i.test(child.name) && child.name !== playerMeshName) {
            searchTargets.add(child);
        }

        // Task: find nearest task item
        if (hasTaskItems && taskItemNames.has(child.name)) {
            child.getWorldPosition(_taskWorldPos);
            const dist = _taskWorldPos.distanceTo(playerPos);
            if (dist < tClosestDist) { tClosestDist = dist; tClosest = child.name; }
        }

        // Interact: find nearest interact item
        if (hasInteractItems && interactNames.has(child.name)) {
            child.getWorldPosition(_interactWorldPos);
            const dist = _interactWorldPos.distanceTo(playerPos);
            if (dist < iClosestDist) { iClosestDist = dist; iClosest = child.name; }
        }
    });

    // --- Process dialogue results ---
    if (checkDialogue) {
        let dClosest = null, dClosestDist = Infinity;
        for (const child of searchTargets) {
            if (child.name === playerMeshName) continue;
            if (child.name.match(/^character_\d+_(sit|dance|bike|head)/i)) continue;
            const match = child.name.match(/^(?:main_)?character_(\d+)$/i);
            if (!match) continue;
            if (!dialogueManager.getDialogueConfig(child.name)) continue;
            child.getWorldPosition(_dialogueWorldPos);
            const dist = _dialogueWorldPos.distanceTo(playerPos);
            if (dist < dClosestDist) { dClosestDist = dist; dClosest = child.name; }
        }
        // Self-dialogue fallback
        if (!dClosest && playerMeshName) {
            const charMatch = playerMeshName.match(/^character_(\d+)$/i);
            if (charMatch && dialogueManager.getDialogueConfig(playerMeshName)) {
                dClosest = playerMeshName; dClosestDist = 0;
            }
        }
        if (!_dialogueDebugLogged) _dialogueDebugLogged = true;
        if (dClosest && dClosestDist <= DIALOGUE_PROXIMITY) {
            if (nearestDialogueCharacter !== dClosest) nearestDialogueCharacter = dClosest;
            showDialogueIndicator();
        } else if (nearestDialogueCharacter) {
            nearestDialogueCharacter = null;
            hideDialogueIndicator();
        }
    }

    // --- Process task results ---
    if (checkTask && hasTaskItems) {
        if (tClosest && tClosestDist <= TASK_PROXIMITY) {
            if (nearestTaskItem !== tClosest) nearestTaskItem = tClosest;
            showTaskIndicator();
        } else if (nearestTaskItem) {
            nearestTaskItem = null;
            hideTaskIndicator();
        }
    }

    // --- Process interact results ---
    if (checkInteract && hasInteractItems) {
        if (iClosest && iClosestDist <= INTERACT_PROXIMITY) {
            if (nearestInteractItem !== iClosest) nearestInteractItem = iClosest;
            showInteractIndicator();
        } else if (nearestInteractItem) {
            nearestInteractItem = null;
            hideInteractIndicator();
        }
    }
}

function showDialogueIndicator() {
    if (!dialogueIndicator) {
        dialogueIndicator = document.getElementById('dialogue-indicator');
    }
    if (dialogueIndicator) {
        dialogueIndicator.classList.remove('hidden');
        dialogueIndicator.classList.add('show');
    }
}

function hideDialogueIndicator() {
    if (!dialogueIndicator) {
        dialogueIndicator = document.getElementById('dialogue-indicator');
    }
    if (dialogueIndicator) {
        dialogueIndicator.classList.add('hidden');
        dialogueIndicator.classList.remove('show');
    }
}

// --- Task item proximity detection (handled by updateAllProximities) ---

function showTaskIndicator() {
    if (!taskIndicator) {
        taskIndicator = document.getElementById('task-indicator');
    }
    if (taskIndicator) {
        taskIndicator.classList.remove('hidden');
        taskIndicator.classList.add('show');
    }
}

function hideTaskIndicator() {
    if (!taskIndicator) {
        taskIndicator = document.getElementById('task-indicator');
    }
    if (taskIndicator) {
        taskIndicator.classList.add('hidden');
        taskIndicator.classList.remove('show');
    }
}

// --- Interact proximity detection (handled by updateAllProximities) ---

function showInteractIndicator() {
    if (!interactIndicator) {
        interactIndicator = document.getElementById('interact-indicator');
    }
    if (interactIndicator) {
        interactIndicator.classList.remove('hidden');
        interactIndicator.classList.add('show');
    }
}

function hideInteractIndicator() {
    if (!interactIndicator) {
        interactIndicator = document.getElementById('interact-indicator');
    }
    if (interactIndicator) {
        interactIndicator.classList.add('hidden');
        interactIndicator.classList.remove('show');
    }
}

function HandleResize() {
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;
    const aspect = sizes.width / sizes.height;
    camera.left = -aspect * 50;
    camera.right = aspect * 50;
    camera.top = 50;
    camera.bottom = -50;
    camera.updateProjectionMatrix();
    renderer.setSize(sizes.width, sizes.height);
    // Don't change pixel ratio on resize - it's now controlled by shadow quality setting
    // This prevents FPS drops when resizing the window
}

// Animation wrapper functions - delegate to AnimationManager
function setupIdleAnimations() {
  animationManager.setupIdleAnimations();
}

function jumpCharacter(meshID) {
  return animationManager.jumpCharacter(meshID);
}

function jumpCharacter2(meshID) {
  return animationManager.jumpCharacter2(meshID);
}

function jumpCharacter3(meshID) {
  return animationManager.jumpCharacter3(meshID);
}

function gocharacter(meshID) {
  animationManager.gocharacter(meshID);
}

function jumpCharacterHigh(meshID) {
  animationManager.jumpCharacterHigh(meshID);
}

function chaseCharacter() {
  animationManager.chaseCharacter();
}

function frogback(meshID) {
  animationManager.frogback(meshID);
}

function chase(meshID) {
  animationManager.chase(meshID);
}

function shake(meshID) {
  animationManager.shake(meshID);
}

function dancing1() {
  animationManager.dancing1();
}

function danceback() {
  animationManager.danceback();
}

function secretrevealmilktea(meshID) {
  animationManager.secretrevealmilktea(meshID);
}

function binopen(meshID) {
  animationManager.binopen(meshID);
}

function garageopen(meshID) {
  animationManager.garageopen(meshID);
}

function movebike(meshID) {
  animationManager.movebike(meshID);
}

function secretrevealburger(meshID) {
  animationManager.secretrevealburger(meshID);
}

function secretreveal(meshID) {
  animationManager.secretreveal(meshID);
}

// Initialize all lights via LightManager
lightManager.initializeLights(scene);
lightManager.storeOriginalIntensities();

// Generic light control functions (delegate to lightManager)
// These use building IDs: "1", "2", "3", etc.
function turnOnBuildingLights(buildingId) {
  lightManager.turnOnBuildingLights(buildingId);
}
function turnOffBuildingLights(buildingId) {
  lightManager.turnOffBuildingLights(buildingId);
}
function turnOnBuildingLightsFade(buildingId) {
  lightManager.turnOnBuildingLightsFade(buildingId);
}
function turnOffBuildingLightsFade(buildingId) {
  lightManager.turnOffBuildingLightsFade(buildingId);
}

// Main area light functions
function turnOffMainLightsFade() {
  lightManager.turnOffMainLightsFade();
}
function turnOnMainLightsFade() {
  lightManager.turnOnMainLightsFade();
}
function turnOffMainLights() {
  lightManager.turnOffMainLights();
}
function turnOnMainLights() {
  lightManager.turnOnMainLights();
}

// Generic light on/off functions - use building ID from currentBuildingId
function lightOn() {
  // Use currentBuildingId directly (e.g., "1", "2", "3", etc.)
  lightManager.lightOnForBuilding(day, currentBuildingId);
}
function lightOff() {
  // Use currentBuildingId directly
  lightManager.lightOffForBuilding(currentBuildingId);
}
function forceLightObjectsRestore() {
  lightManager.forceLightObjectsRestore();
}
function forceLightObjectsRestore3() {
  lightManager.forceLightObjectsRestore3();
}

// Toggle building screens on/off (bX_screen_X objects)
// Pattern: bX_screen_X where X is building number and second X is screen number
// When off: screens go black/dark
// When on: screens restore original colors
function toggleBuildingScreens(buildingId, turnOn) {
  // Get stored screen materials - these were stored when building GLB was loaded
  if (!window.screenOriginalMaterials) {
    return;
  }
  
  let toggledCount = 0;
  
  // Find screens by name pattern in the scene
  // Try multiple search patterns since screens might be nested
  const screenPattern = new RegExp(`^b${buildingId}_screen`, 'i');
  
  scene.traverse((child) => {
    // Check if this object's name matches the screen pattern
    if (!screenPattern.test(child.name)) return;
    
    // If it's a mesh with material, toggle it directly
    if (child.isMesh && child.material) {
      toggledCount++;
      
      if (turnOn) {
        // Restore original material
        const original = window.screenOriginalMaterials[child.name];
        if (original) {
          if (Array.isArray(child.material)) {
            child.material.forEach((mat, i) => {
              if (original[i]) {
                if (mat.color && original[i].color) mat.color.copy(original[i].color);
                if (mat.emissive && original[i].emissive) mat.emissive.copy(original[i].emissive);
                mat.emissiveIntensity = original[i].emissiveIntensity;
                mat.needsUpdate = true;
              }
            });
          } else {
            if (child.material.color && original.color) child.material.color.copy(original.color);
            if (child.material.emissive && original.emissive) child.material.emissive.copy(original.emissive);
            child.material.emissiveIntensity = original.emissiveIntensity;
            child.material.needsUpdate = true;
          }
        }
      } else {
        // Make screen black/dark
        if (Array.isArray(child.material)) {
          child.material.forEach(mat => {
            if (mat.color) mat.color.setRGB(0.02, 0.02, 0.02);
            if (mat.emissive) mat.emissive.setRGB(0, 0, 0);
            mat.emissiveIntensity = 0;
            mat.needsUpdate = true;
          });
        } else {
          if (child.material.color) child.material.color.setRGB(0.02, 0.02, 0.02);
          if (child.material.emissive) child.material.emissive.setRGB(0, 0, 0);
          child.material.emissiveIntensity = 0;
          child.material.needsUpdate = true;
        }
      }
    }
    // If it's a group, check its children
    else if (child.children && child.children.length > 0) {
      child.traverse((subChild) => {
        if (subChild.isMesh && subChild.material) {
          toggledCount++;
          
          // Use the actual child mesh name for material lookup (that's how it was stored)
          const materialKey = subChild.name;
          
          if (turnOn) {
            const original = window.screenOriginalMaterials[materialKey];
            if (original) {
              if (Array.isArray(subChild.material)) {
                subChild.material.forEach((mat, i) => {
                  if (original[i]) {
                    if (mat.color && original[i].color) mat.color.copy(original[i].color);
                    if (mat.emissive && original[i].emissive) mat.emissive.copy(original[i].emissive);
                    mat.emissiveIntensity = original[i].emissiveIntensity;
                    mat.needsUpdate = true;
                  }
                });
              } else {
                if (subChild.material.color && original.color) subChild.material.color.copy(original.color);
                if (subChild.material.emissive && original.emissive) subChild.material.emissive.copy(original.emissive);
                subChild.material.emissiveIntensity = original.emissiveIntensity;
                subChild.material.needsUpdate = true;
              }
            } else {
              // No stored material found
            }
          } else {
            if (Array.isArray(subChild.material)) {
              subChild.material.forEach(mat => {
                if (mat.color) mat.color.setRGB(0.02, 0.02, 0.02);
                if (mat.emissive) mat.emissive.setRGB(0, 0, 0);
                mat.emissiveIntensity = 0;
                mat.needsUpdate = true;
              });
            } else {
              if (subChild.material.color) subChild.material.color.setRGB(0.02, 0.02, 0.02);
              if (subChild.material.emissive) subChild.material.emissive.setRGB(0, 0, 0);
              subChild.material.emissiveIntensity = 0;
              subChild.material.needsUpdate = true;
            }
          }
        }
      });
    }
  });
}

// Get tape duration from config (no more hardcoded durations)
function getTapeDuration(buildingId) {
    const config = contentPackLoader?.getConfig();
    // Check tapes config for building-specific tape
    const tapeKey = `b${buildingId}_tape_1`;
    const tapeConfig = config?.interactiveObjects?.tapes?.[tapeKey] || config?.interactiveObjects?.tapes?.[`tape_${buildingId}`];
    if (tapeConfig?.duration) return tapeConfig.duration;
    // Fallback to default
    return 21000;
}

function tapestop() {
    characterDance();
    const duration = getTapeDuration(currentBuildingId);
    const config = buildingConfigs[currentBuildingId];
    
    setTimeout(() => {
        if (config) {
          playSound(config.music);
        }
        playSound("tapeSFX");
        hideSubtitle();
        // Stop any special building sounds (configured per building)
        if (config && config.specialTapeSound) {
          stopSound(config.specialTapeSound);
        }
        danceback();
        characterNormal();
        setIsCharacterReady(true);
        tapeplaying = false;
    }, duration);
}
function notforguest() {
    if (!soundManager.isMuted) {
        playSound("errorSFX");
    }
    showSubtitle("subtitle_guest");
    setTimeout(() => {
        hideSubtitle();
    }, 2500);
  }

// Generic switch states object - tracks light switches by building ID
window.switchStates = {};
let tapeplaying = false;
let showBike = false;
let petshown = false;
let characteronbike = false;

// Click cooldown to prevent double-clicking glitches
let lastClickTime = 0;
const CLICK_COOLDOWN = 500; // 500ms cooldown between clicks on transition objects

// Helper function to get current intersected object (fresh raycast)
function getCurrentIntersectedObject() {
    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(intersectObjects, false);
    if (intersects.length > 0) {
        if (intersects[0].object.userData.clickName) {
            return intersects[0].object.userData.clickName;
        } else if (intersects[0].object.parent) {
            return intersects[0].object.parent.name;
        } else {
            return intersects[0].object.name;
        }
    }
    return "";
}

// State tracking for secrets (dynamically managed)
let secretsFound = {};

// Helper to get interactive object config
function getInteractiveConfig(objectName) {
    if (!gameConfig || !gameConfig.interactiveObjects) return null;
    const io = gameConfig.interactiveObjects;
    
    // Check each category for the object
    for (const category of ['characters', 'animals', 'items', 'secrets', 'tapes', 'notes', 'phones', 'special']) {
        if (io[category] && io[category][objectName]) {
            return { category, config: io[category][objectName] };
        }
    }
    return null;
}

// Play sounds from config (handles single sound or array)
function playConfigSounds(config) {
    if (!soundManager.isMuted) {
        if (config.sounds) {
            config.sounds.forEach(s => playSound(s));
        } else if (config.sound && config.sound !== 'none') {
            if (config.volumeVariant) {
                playSoundWithVolume(config.sound);
            } else {
                playSound(config.sound);
            }
        }
    }
}

// Execute animation based on type
function executeAnimation(objectName, animationType, itemConfig) {
    switch (animationType) {
        case 'jump':
        case 'jumpCharacter':
            return jumpCharacter(objectName);
        case 'jumpFly':
            return jumpCharacter2(objectName);
        case 'jumpFly2':
            return jumpCharacter3(objectName);
        case 'shake':
            shake(objectName);
            break;
        case 'shake2':
            animationManager.shake2(objectName);
            break;
        case 'openBreak':
            animationManager.openBreak(objectName);
            break;
        case 'floatUp':
            animationManager.floatUp(objectName, itemConfig && itemConfig.floatHeight);
            break;
        case 'fallDown':
            animationManager.fallDown(objectName, itemConfig && itemConfig.fallDepth);
            break;
        case 'secretreveal':
            secretreveal(objectName);
            break;
        case 'secretMilktea':
        case 'secretRevealRotate':
        case 'revealRotate':
            secretrevealmilktea(objectName);
            break;
        case 'secretBurger':
        case 'secretRevealSlide':
        case 'revealSlide':
            secretrevealburger(objectName);
            break;
        case 'binOpen':
            binopen(objectName);
            break;
        case 'binOpenStay':
            animationManager.binopenStay(objectName);
            break;
        case 'garageOpen':
            garageopen(objectName);
            break;
        case 'chase':
            if (characteronbike === false) {
                chaseCharacter();
            } else {
                characterNormal();
                characteronbike = false;
                chaseCharacter();
            }
            break;
        case 'followCharacter':
            gocharacter(objectName);
            break;
        case 'toggleBike':
            // Handled separately
            break;
    }
}

function onClick(event) {
    // Block clicks until game actually starts (after entering the scene)
    if (!gameStart) return;
    // Ignore clicks when paused
    if (gamePaused) return;
    // Block clicks during cinematic
    if (cinematicActive) return;
    // Ignore clicks on modals or other UI elements
    if (whatsNewPanel && whatsNewPanel.contains(event.target)) return;
    if (whatsNewOverlay && whatsNewOverlay.contains(event.target)) return;
    // Block clicks during dialogue or task panel
    if (dialogueManager && dialogueManager.isActive()) return;
    if (typeof taskManager !== 'undefined' && taskManager && taskManager.isActive()) return;
    
    // Do a fresh raycast to verify object is still under cursor
    const currentObject = getCurrentIntersectedObject();
    
    if (currentObject === "") {
        return;
    }
    
    // Check click cooldown for transition objects (enter/exit)
    if (currentObject.toLowerCase().startsWith('enter_') || currentObject.toLowerCase().startsWith('exit_')) {
        const now = Date.now();
        if (now - lastClickTime < CLICK_COOLDOWN) {
            return;
        }
        lastClickTime = now;
    }
    
    // Update intersectObject with fresh value
    intersectObject = currentObject;
    
    // --- Task trigger click handling (main_trigger_X only) ---
    if (taskManager && taskManager.isTriggerMesh(intersectObject)) {
        if (getIsCharacterReady()) {
            // Check if this is a completion trigger (e.g. chest that opens after task done)
            const completionItem = taskManager.getCompletionTrigger(intersectObject);
            if (completionItem) {
                // Completion trigger is not directly clickable ? it opens automatically via taskCompleteAction
                return;
            }

            const alreadyActivated = taskManager.isTriggerActivated(intersectObject);
            if (alreadyActivated) {
                // Already activated ? just replay the trigger animation
                const item = taskManager.getItemByTrigger(intersectObject);
                if (item && item.triggerAnimation) {
                    executeAnimation(intersectObject, item.triggerAnimation, item);
                    if (!soundManager.isMuted) playSound(item.triggerSound || 'clickSFX');
                }
            } else {
                const item = taskManager.activateTrigger(intersectObject);
                if (item) {
                    // Play trigger animation on the trigger mesh
                    if (item.triggerAnimation) {
                        executeAnimation(intersectObject, item.triggerAnimation, item);
                    }
                    // Play trigger sound from config or fallback
                    if (!soundManager.isMuted) playSound(item.triggerSound || 'clickSFX');
                    // Play item animation on the item mesh after configurable delay
                    const delay = item.triggerDelay != null ? item.triggerDelay : 600;
                    if (item.animation && item.model) {
                        setTimeout(() => {
                            executeAnimation(item.model, item.animation, item);
                        }, delay);
                    }
                }
            }
        }
        return;
    }
    
    // Try to get config for this object
    const interactiveInfo = getInteractiveConfig(intersectObject);
    
    if (interactiveInfo) {
        const { category, config } = interactiveInfo;
        
        // Handle based on category
        switch (category) {
            case 'characters':
                // Main characters that jump
                if (getIsCharacterReady()) {
                    if (executeAnimation(intersectObject, config.animation) !== false) {
                        playConfigSounds(config);
                    }
                }
                break;
                
            case 'animals':
                // Animals that fly/jump away
                if (getIsCharacterReady()) {
                    if (executeAnimation(intersectObject, config.animation) !== false) {
                        playConfigSounds(config);
                    }
                }
                break;
                
            case 'items':
                // Interactive items
                if (getIsCharacterReady()) {
                    if (executeAnimation(intersectObject, config.animation) !== false) {
                        playConfigSounds(config);
                    }
                }
                break;
                
            case 'secrets':
                // Secret items that reveal collectibles
                if (getIsCharacterReady()) {
                    if (executeAnimation(intersectObject, config.animation) !== false) {
                        playConfigSounds(config);
                    }
                    
                    // Track and reveal collectible
                    if (config.reveals && !secretsFound[intersectObject]) {
                        secretreveal(config.reveals);
                        secretsFound[intersectObject] = true;
                    }
                }
                break;
                
            case 'tapes':
                // Music tapes with voiceovers
                if (!soundManager.isMuted && getIsCharacterReady()) {
                    setIsCharacterReady(false);
                    playSound(config.clickSound || 'tapeSFX');
                    
                    // Stop all building music
                    Object.values(buildingConfigs).forEach(cfg => stopSound(cfg.music));
                    tapeplaying = true;
                    
                    setTimeout(() => {
                        playSound(config.voiceover);
                        showSubtitle(config.subtitle);
                    }, 1000);
                    tapestop(config.duration);
                }
                break;
                
            case 'notes':
                // Readable notes/poems
                if (getIsCharacterReady()) {
                    if (config.requiresLogin && isGuest) {
                        notforguest();
                    } else {
                        const noteKey = getConfigKey(intersectObject, 'note');
                        showModal(noteKey);
                        playConfigSounds(config);
                        setIsCharacterReady(false);
                    }
                }
                break;
                
            case 'phones':
                // Photo galleries
                if (getIsCharacterReady()) {
                    if (config.requiresLogin && isGuest) {
                        notforguest();
                    } else {
                        const phoneKey = getConfigKey(intersectObject, 'phone');
                        showPhone(phoneKey);
                        playConfigSounds(config);
                        setIsCharacterReady(false);
                    }
                }
                break;
                
            case 'special':
                // Special objects with unique behaviors
                handleSpecialObject(intersectObject, config);
                break;
        }
    }
    // Building exit handler (exit_1, exit_2, b1_exit, b1_exit_1, etc.)
    else if (intersectObject.toLowerCase().startsWith('exit_') || intersectObject.match(/^b\d+_exit/i)) {
        const buildingId = getBuildingIdFromName(intersectObject);
        // Allow exit from any building if we're in a building
        if (currentBuildingId && currentBuildingId !== 'main') {
            goToMain();
            if (!tapeplaying) {
                if (!soundManager.isMuted) playSound("chimeSFX");
            } else {
                playSound("errorSFX");
            }
        }
    }
    // Coming soon buildings
    else if (intersectObject.toLowerCase().includes('comingsoon') || intersectObject === 'enter_compark') {
        showSubtitle("subtitle_comingsoon");
        setTimeout(() => hideSubtitle(), 1000);
        if (!soundManager.isMuted) playSound("errorSFX");
    }
    // Building enter handler (enter_1, enter_2, etc.)
    else if (intersectObject.toLowerCase().startsWith('enter_')) {
        const buildingId = getBuildingIdFromName(intersectObject);
        if (buildingId && currentBuildingId !== buildingId) {
            if (characteronbike === true) {
                characterNormal();
                characteronbike = false;
            }
            goToBuilding(buildingId);
            if (!soundManager.isMuted) playSound("chimeSFX");
        }
    }
    // Light switch handler (switch_1, switch_2, bX_switch, building_X_switch, etc.)
    else if (intersectObject.startsWith('switch_') || intersectObject.match(/^b\d+_switch/) || intersectObject.match(/^building_\d+_switch/)) {
        playSound("switchSFX");
        
        // Extract building number from switch name (b1_switch -> 1, switch_1 -> 1, building_1_switch -> 1)
        let switchBuildingId = currentBuildingId;
        const switchMatch = intersectObject.match(/^b(\d+)_switch|^building_(\d+)_switch|switch_(\d+)/i);
        if (switchMatch) {
            switchBuildingId = switchMatch[1] || switchMatch[2] || switchMatch[3] || currentBuildingId;
        }
        
        const config = buildingConfigs[switchBuildingId];
        if (config) {
            const switchKey = `switch_${switchBuildingId}`;
            if (!window.switchStates) window.switchStates = {};
            const switchState = window.switchStates[switchKey] || false;
            
            if (switchState) {
                // Turn lights ON, screens ON (restore original colors)
                lightOn();
                toggleBuildingScreens(switchBuildingId, true);
                window.switchStates[switchKey] = false;
                if (!soundManager.isMuted) playSound("electricSFX");
            } else {
                // Turn lights OFF, screens OFF (make black/dark)
                lightOff();
                toggleBuildingScreens(switchBuildingId, false);
                window.switchStates[switchKey] = true;
            }
        }
    }
    // Building-specific objects (b1_note_1, b1_phone_1, etc.)
    else if (intersectObject.match(/^b\d+_(note|phone|item|tape|secret|animal|character)/i)) {
        if (getIsCharacterReady()) {
            // Parse the object type
            const match = intersectObject.match(/^b\d+_(note|phone|item|tape|secret|animal|character)_?(\d*)/i);
            if (match) {
                const objType = match[1].toLowerCase();
                
                switch (objType) {
                    case 'note':
                        // Check guest access
                        if (isGuest) {
                            notforguest();
                            break;
                        }
                        const noteKey = getConfigKey(intersectObject, 'note');
                        playSound('paperSFX');
                        showModal(noteKey);
                        setIsCharacterReady(false);
                        break;
                    case 'phone':
                        // Check guest access
                        if (isGuest) {
                            notforguest();
                            break;
                        }
                        const phoneKey = getConfigKey(intersectObject, 'phone');
                        playSound('phoneSFX');
                        showPhone(phoneKey);
                        setIsCharacterReady(false);
                        break;
                    case 'animal':
                        if (jumpCharacter(intersectObject)) playSound('birdSFX');
                        break;
                    case 'item':
                        if (jumpCharacter2(intersectObject)) playSound('clickSFX');
                        break;
                    case 'tape':
                        const tapeKey = getConfigKey(intersectObject, 'tape');
                        
                        // Get tape config from interactiveObjects.tapes with fallback
                        const tapesConfig = contentPackLoader?.loaded ? 
                            contentPackLoader.config?.interactiveObjects?.tapes : null;
                        const tapeConfig = getConfigWithFallback(tapesConfig, tapeKey);
                        
                        if (tapeConfig) {
                            playSound(tapeConfig.clickSound || 'tapeSFX');
                            tapeplaying = true;
                            setIsCharacterReady(false);
                            Object.values(buildingConfigs).forEach(cfg => stopSound(cfg.music));
                            setTimeout(() => {
                                playSound(tapeConfig.voiceover);
                                showSubtitle(tapeConfig.subtitle);
                            }, 1000);
                            tapestop(tapeConfig.duration || 30000);
                        } else {
                            // Fallback for unconfigured tapes
                            playSound('tapeSFX');
                            tapeplaying = true;
                            setIsCharacterReady(false);
                            Object.values(buildingConfigs).forEach(cfg => stopSound(cfg.music));
                            setTimeout(() => {
                                const tapeNum = intersectObject.match(/tape_(\d+)/i)?.[1] || '1';
                                playSound(`vr${tapeNum}SFX`);
                                showSubtitle(`subtitle_tape_${tapeNum}`);
                            }, 1000);
                            tapestop(30000);
                        }
                        break;
                    case 'secret':
                        playSound('secretSFX');
                        // Reveal the secret item
                        const secretMesh = scene.getObjectByName(intersectObject.replace('_trigger', ''));
                        if (secretMesh) secretMesh.visible = true;
                        break;
                    case 'character':
                        if (jumpCharacter(intersectObject)) playSound('jumpSFX');
                        break;
                    default:
                        playSound('clickSFX');
                }
            }
        }
    }
    // Main objects (main_animal_1, main_item_1, main_trigger_1, main_note_1, etc.)
    else if (intersectObject.match(/^main_(animal|item|trigger|pet|character|secret|note|npc)/i)) {
        if (getIsCharacterReady()) {
            const match = intersectObject.match(/^main_(animal|item|trigger|pet|character|secret|note|npc)_?(\d*)/i);
            if (match) {
                const objType = match[1].toLowerCase();
                
                switch (objType) {
                    case 'animal':
                        // Animals fly/jump away
                        if (jumpCharacter(intersectObject)) playSound('birdSFX');
                        break;
                    case 'pet':
                        // Pet following behavior
                        playSound('dogSFX');
                        gocharacter(intersectObject);
                        setTimeout(() => {
                            petshown = true;
                            if (petOnCharacter) petOnCharacter.visible = true;
                            playSound('magicSFX');
                        }, 900);
                        break;
                    case 'item':
                        playSound('clickSFX');
                        break;
                    case 'trigger':
                        // Triggers can be various things
                        playSound('clickSFX');
                        break;
                    case 'character':
                        if (jumpCharacter(intersectObject)) playSound('jumpSFX');
                        break;
                    case 'secret':
                        playSound('secretSFX');
                        break;
                    case 'note':
                        // Readable notes on the main map
                        {
                            const noteKey = getConfigKey(intersectObject, 'note');
                            const noteContent = contentPackLoader?.config?.notes?.[noteKey];
                            // Check if note requires a completed task
                            if (noteContent && noteContent.requiresTask && taskManager && !taskManager.isTaskTurnedIn(noteContent.requiresTask)) {
                                if (!soundManager.isMuted) playSound('errorSFX');
                                showSubtitle('subtitle_Guest');
                                setTimeout(() => hideSubtitle(), 2500);
                            }
                            // Check if note is locked for guests
                            else if (noteContent && noteContent.locked && isGuest) {
                                if (!soundManager.isMuted) playSound('errorSFX');
                                showSubtitle('subtitle_Guest');
                                setTimeout(() => hideSubtitle(), 2500);
                            } else {
                                playSound('paperSFX');
                                showModal(noteKey);
                                setIsCharacterReady(false);
                            }
                        }
                        break;
                    default:
                        playSound('clickSFX');
                }
            }
        }
    }
    // Fallback for any other clickable objects
    else {
        // Unhandled object type
    }
}

// Handle special objects with unique behaviors
function handleSpecialObject(objectName, config) {
    if (objectName.startsWith('pet_')) {
        // Pet following behavior
        if (characteronbike === false) {
            playSound(config.sound);
            gocharacter(objectName);
            setTimeout(() => {
                petshown = true;
                if (petOnCharacter) petOnCharacter.visible = true;
                if (petOnCharacterSit) petOnCharacterSit.visible = true;
                if (petOnCharacterDance) petOnCharacterDance.visible = true;
                if (characteronbike === true && petOnCharacterBike) petOnCharacterBike.visible = true;
                playSound(config.magicSound || 'magicSFX');
            }, 900);
        }
    }
    else if (objectName.startsWith('companion_')) {
        // Companion chase behavior (like frog)
        if (getIsCharacterReady()) {
            executeAnimation(objectName, config.animation);
        }
    }
    else if (objectName.startsWith('bin_') || objectName === 'bin') {
        // Bin open/close
        if (getIsCharacterReady()) {
            executeAnimation(objectName, config.animation);
            if (!soundManager.isMuted) {
                playSound(config.sound);
                if (config.soundDelay) {
                    setTimeout(() => playSound(config.sound), config.soundDelay);
                }
            }
        }
    }
    else if (objectName.startsWith('garage_') || objectName === 'garage') {
        // Garage with vehicle reveal
        if (getIsCharacterReady()) {
            executeAnimation(objectName, config.animation);
            if (!soundManager.isMuted) {
                playSound(config.sound);
                if (config.closeSound) {
                    setTimeout(() => playSound(config.closeSound), 2500);
                }
            }
            if (config.reveals && showBike === false) {
                setTimeout(() => {
                    movebike(config.reveals);
                    showBike = true;
                }, config.revealDelay || 800);
            }
        }
    }
    else if (objectName.startsWith('bush_') || objectName === 'bush') {
        // Bush shake
        if (getIsCharacterReady()) {
            executeAnimation(objectName, config?.animation || 'shake');
            if (!soundManager.isMuted) {
                playSound(config?.sound || 'bushSFX');
            }
        }
    }
    else if (objectName.startsWith('vehicle_') || objectName === 'the_bike') {
        // Vehicle (bike) toggle
        if (getIsCharacterReady() === true) {
            playSound(config.sound);
            if (characteronbike === false && showBike === true) {
                characterBike();
                characteronbike = true;
            } else if (characteronbike === true) {
                characterNormal();
                characteronbike = false;
            }
        }
    }
}

function onPointerMove( event ) {
	pointer.x = ( event.clientX / window.innerWidth ) * 2 - 1;
	pointer.y = - ( event.clientY / window.innerHeight ) * 2 + 1;
    
    // Immediate cursor feedback on hover (CSS class on canvas)
    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(intersectObjects, false);
    if (intersects.length > 0) {
        canvas.classList.add('pointer-cursor');
    } else {
        canvas.classList.remove('pointer-cursor');
    }
}
function updateCollisionOctree() {
    colliderOctree = new Octree();
    
    if (currentBuildingId === null) {
        // In main area - use main_collider or Ground_Collider (legacy)
        let mainCollider = scene.getObjectByName("main_collider");
        if (!mainCollider) {
            mainCollider = scene.getObjectByName("Ground_Collider");
        }
        if (mainCollider) {
            colliderOctree.fromGraphNode(mainCollider);
        } else {
        }
    } else {
        // In building - use building collider (b1_collider, b2_collider, etc.)
        const buildingColliderName = `b${currentBuildingId}_collider`;
        let buildingCollider = scene.getObjectByName(buildingColliderName);
        
        // Legacy fallback names
        if (!buildingCollider) {
            const legacyNames = [`Collider_building_${currentBuildingId}`, `building_${currentBuildingId}_collider`];
            for (const name of legacyNames) {
                buildingCollider = scene.getObjectByName(name);
                if (buildingCollider) break;
            }
        }
        
        if (buildingCollider) {
            colliderOctree.fromGraphNode(buildingCollider);
        } else {
            // Fallback: try to find any collider with the building number
            scene.traverse((child) => {
                if (child.name.toLowerCase().includes(`b${currentBuildingId}`) && 
                    child.name.toLowerCase().includes('collider')) {
                    colliderOctree.fromGraphNode(child);
                }
            });
        }
    }
}
// Old place arrays removed - now using buildingConfigs
let fexitz = 0;
let fexitx = 0;
// Generic building state - use currentBuildingId for all building checks
let currentBuildingId = null; // null = main area, "1" = building_1, "2" = building_2, etc.

// Helper functions for building state
function isInBuilding(buildingId) {
  return currentBuildingId === buildingId;
}
function isInMain() {
  return currentBuildingId === null;
}
function isInAnyBuilding() {
  return currentBuildingId !== null;
}

// Building configurations - NOW LOADED FROM CONFIG
// This is populated from gameConfig.buildings when config loads
let buildingConfigs = {};

// Initialize building configs from gameConfig
function initBuildingConfigs() {
  const buildings = gameConfig?.buildings || {};
  
  for (const [buildingKey, buildingDef] of Object.entries(buildings)) {
    if (buildingKey === '_comment') continue;
    
    // Extract building number (e.g., "building_1" -> "1")
    const match = buildingKey.match(/building_(\d+)/);
    const buildingNum = match ? match[1] : buildingKey;
    
    buildingConfigs[buildingNum] = {
      // Place array will be populated by ObjectScanner
      placeArray: [],
      groundOffset: buildingDef.groundOffset || (-50 * parseInt(buildingNum)),
      zOffset: buildingDef.zOffset || (700 + 100 * parseInt(buildingNum)),
      exitPosition: buildingDef.exitPosition || { x: 0, z: 0 },
      spawnPosition: buildingDef.spawnPosition || { x: 0, y: 0, z: 0 },
      enterNames: [`enter_building_${buildingNum}`],
      exitNames: [`exit_building_${buildingNum}`],
      music: buildingDef.music || `building_music_${buildingNum}SFX`,
      subtitle: buildingDef.subtitle || `subtitle_building_${buildingNum}`,
      turnOnLights: () => lightManager.turnOnBuildingLights(buildingNum),
      turnOffLights: () => lightManager.turnOffBuildingLights(buildingNum),
      cameraFlip: () => (parseInt(buildingNum) === 1 ? cameraFlip() : cameraFlip2()),
      lightSwitch: `b${buildingNum}_switch_1`,
      name: buildingDef.name || `Building ${buildingNum}`,
      model: buildingDef.model
    };
  }
}

// Main area place array - NOW POPULATED BY ObjectScanner
// No longer hardcoded - ObjectScanner detects all main area objects
let placeMain = [];

// Get building ID from entrance/exit name
function getBuildingIdFromName(name) {
  const lowerName = name.toLowerCase();
  
  // Check generic format first (enter_building_1, exit_building_2)
  const genericMatch = lowerName.match(/(?:enter|exit)_building_(\d+)/);
  if (genericMatch) return genericMatch[1];
  
  // Check b{n}_ pattern (e.g., b1_exit_1)
  const buildingMatch = lowerName.match(/^b(\d+)_/);
  if (buildingMatch) return buildingMatch[1];
  
  // Legacy name mapping (enter_mixue -> 1, enter_chatime -> 2, etc.)
  const legacyMap = {
    'enter_mixue': '1', 'exit_mixue': '1',
    'enter_chatime': '2', 'exit_chatime': '2',
    'enter_mcdo': '3', 'exit_mcdo': '3',
    'enter_mcdonalds': '3', 'exit_mcdonalds': '3',
    'enter_building_4': '4', 'exit_building_4': '4'
  };
  
  if (legacyMap[lowerName]) return legacyMap[lowerName];
  
  return null;
}

// Generic function to enter any building
function goToBuilding(buildingId) {
  if (tapeplaying || currentBuildingId === buildingId) return;
  
  const config = buildingConfigs[buildingId];
  if (!config) {
    return;
  }
  
  // Handle "coming soon" buildings
  if (config.comingSoon) {
    showSubtitle("subtitle_comingsoon");
    setTimeout(() => hideSubtitle(), 1000);
    if (!soundManager.isMuted) playSound("errorSFX");
    return;
  }
  
  // Check if building has a separate GLB model to load
  const buildingModelPath = contentPackLoader.getBuildingModel(buildingId);
  const hasSeparateModel = buildingModelPath && config.model;
  
    fastFadeBlack(() => {
        // Hide main scene instead of removing (so we can restore it later)
        const mainScene = scene.getObjectByName('main_scene');
        if (mainScene) {
            mainScene.visible = false;
        }

        // If building has a separate model, load it
        if (hasSeparateModel) {
            loader.load(buildingModelPath, (glb) => {
                // Tag the building scene
                glb.scene.name = `building_${buildingId}_scene`;
                glb.scene.userData.buildingId = buildingId;
                scene.add(glb.scene);
                
                // Debug: log all mesh names in building GLB
                const buildingMeshNames = [];
                glb.scene.traverse((child) => {
                    if (child.name) buildingMeshNames.push(child.name);
                });
                
                // Scan for exits in the building
                if (buildingSystem) {
                    buildingSystem.scanBuildingForExits(glb.scene, buildingId);
                }
                
                // Find and setup the building collider and interactive objects
                let interactiveCount = 0;
                glb.scene.traverse((child) => {
                    // Look for building collider
                    if (child.name === `b${buildingId}_collider` || 
                            child.name.toLowerCase().includes('collider')) {
                        if (child.isMesh && child.geometry) {
                            child.updateWorldMatrix(true, true);
                            colliderOctree = new Octree();
                            colliderOctree.fromGraphNode(child);
                            child.visible = false;
                        }
                    }
                    
                    // Skip colliders and root scene
                    if (child === glb.scene || /collider/i.test(child.name)) return;
                    
                    // Store screen original materials (bX_screen_X objects) - not clickable
                    const isScreen = /^b\d+_screen/i.test(child.name);
                    if (isScreen) {
                        if (!window.screenOriginalMaterials) window.screenOriginalMaterials = {};
                        
                        // If it's a direct mesh
                        if (child.isMesh && child.material) {
                            if (Array.isArray(child.material)) {
                                window.screenOriginalMaterials[child.name] = child.material.map(m => ({
                                    color: m.color ? m.color.clone() : null,
                                    emissive: m.emissive ? m.emissive.clone() : null,
                                    emissiveIntensity: m.emissiveIntensity || 0
                                }));
                            } else {
                                window.screenOriginalMaterials[child.name] = {
                                    color: child.material.color ? child.material.color.clone() : null,
                                    emissive: child.material.emissive ? child.material.emissive.clone() : null,
                                    emissiveIntensity: child.material.emissiveIntensity || 0
                                };
                            }
                        }
                        // If it's a group, store materials for all child meshes
                        else if (child.children && child.children.length > 0) {
                            child.traverse((subChild) => {
                                if (subChild.isMesh && subChild.material) {
                                    // Store under both parent name and child name for flexibility
                                    const storeKey = subChild.name || child.name;
                                    if (Array.isArray(subChild.material)) {
                                        window.screenOriginalMaterials[storeKey] = subChild.material.map(m => ({
                                            color: m.color ? m.color.clone() : null,
                                            emissive: m.emissive ? m.emissive.clone() : null,
                                            emissiveIntensity: m.emissiveIntensity || 0
                                        }));
                                    } else {
                                        window.screenOriginalMaterials[storeKey] = {
                                            color: subChild.material.color ? subChild.material.color.clone() : null,
                                            emissive: subChild.material.emissive ? subChild.material.emissive.clone() : null,
                                            emissiveIntensity: subChild.material.emissiveIntensity || 0
                                        };
                                    }
                                }
                            });
                        }
                        return; // Skip adding to interactive objects
                    }
                    
                    // Check if interactive by pattern OR by building-specific prefix (exclude screens)
                    const isInteractive = !isScreen && (interactivePatterns.some(pattern => pattern.test(child.name)) ||
                                          child.name.startsWith(`b${buildingId}_`) ||
                                          /^(exit_|enter_|note|phone|item|tape|secret|switch)/i.test(child.name));
                    
                    if (isInteractive) {
                        // If it's a mesh, add directly
                        if (child.isMesh) {
                            child.userData.clickName = child.name;
                            intersectObjects.push(child);
                            interactiveCount++;
                        } else {
                            // If it's a group, add all child meshes
                            child.traverse((subChild) => {
                                if (subChild.isMesh && subChild !== child) {
                                    subChild.userData.clickName = child.name;
                                    intersectObjects.push(subChild);
                                    interactiveCount++;
                                }
                            });
                            if (interactiveCount > 0) {
                            }
                        }
                    }
                });
                
                finishBuildingEntry(buildingId, config);
            }, 
            (progress) => {
                // Progress callback
            },
            (error) => {
                console.error('[goToBuilding] Error loading building:', error);
                // Fall back to position-based method
                finishBuildingEntry(buildingId, config);
            });
        } else {
            // No separate model - use position-based method (original behavior)
            const buildingPlaceArray = objectScanner 
                ? objectScanner.getBuildingPlaceObjects(buildingId)
                : config.placeArray;
            buildingPlaceArray.forEach((placeName) => {
                const mesh = scene.getObjectByName(placeName);
                if (mesh) {
                    mesh.position.z += config.zOffset || 700;
                    mesh.updateMatrixWorld(true);
                }
            });
            finishBuildingEntry(buildingId, config);
        }
    });
}

// Helper function to finish building entry (shared by both loading methods)
function finishBuildingEntry(buildingId, config) {
  // Update state
  currentBuildingId = buildingId;
  
  // Reset wall state for this building (since GLB is freshly loaded)
  resetWallStateForBuilding(buildingId);
  
  // Sync BuildingSystem state
  if (buildingSystem) {
    buildingSystem.currentBuilding = buildingId;
    buildingSystem.isTransitioning = true;
    // Set cooldowns on all exits to prevent immediate exit
    buildingSystem.exits.forEach((exit) => {
      exit.cooldown = 2.0; // 2 second cooldown
      exit.activated = false;
    });
  }
  
  // Camera
  if (typeof config.cameraFlip === 'function') {
    config.cameraFlip();
  } else {
  }
  
  // Update collision octree FIRST before positioning
  updateCollisionOctree();
  
  // Position character at building spawn position from config (or fallback to 0, 17, 0)
  const spawnPos = config.spawnPosition || { x: 0, y: 17, z: 0 };
  const buildingSpawn = new THREE.Vector3(spawnPos.x, spawnPos.y || 17, spawnPos.z);
  
  character.instance.position.copy(buildingSpawn);
  playerCollider.start
    .copy(buildingSpawn)
    .add(_capsuleStartOffset);
  playerCollider.end
    .copy(buildingSpawn)
    .add(_capsuleEndOffset);
  playerVelocity.set(0, 0, 0);
  character.isMoving = false;
  
  // Lights - use generic method
  lightManager.turnOffMainLights();
  const switchKey = `switch_${buildingId}`;
  const switchState = window.switchStates?.[switchKey] || false;
  if (!switchState && !day) {
    lightManager.turnOnBuildingLights(buildingId);
  }
  
  // Sound
  if (!soundManager.isMuted) {
    playSound(config.music, { loop: true });
    stopAllLocationBgSounds();
  }
  
  // UI
  showSubtitle(config.subtitle);
  setTimeout(() => hideSubtitle(), 1000);
  
  // Physics update
  playerOnFloor = true;
  updateCollisionOctree();
  setTimeout(() => {
    isTransitioning = false;
    // Reset BuildingSystem transition flag
    if (buildingSystem) {
      buildingSystem.isTransitioning = false;
    }
  }, 100);
}

// Generic function to return to main area
function goToMain() {
  if (tapeplaying || currentBuildingId === null) return;
  
  const config = buildingConfigs[currentBuildingId];
  if (!config) {
    return;
  }
  
  const leavingBuildingId = currentBuildingId;
  
  // Sync BuildingSystem state immediately to prevent re-entry
  if (buildingSystem) {
    buildingSystem.currentBuilding = null;
    buildingSystem.isTransitioning = true;
    // Set cooldowns on all entrances to prevent immediate re-entry
    buildingSystem.entrances.forEach((entrance) => {
      entrance.cooldown = 2.0; // 2 second cooldown
      entrance.activated = false;
    });
  }
  
  fastFadeBlack(() => {
    // Check if we loaded a separate building GLB - if so, remove it
    const buildingScene = scene.getObjectByName(`building_${leavingBuildingId}_scene`);
    if (buildingScene) {
      // Remove building objects from intersectObjects
      buildingScene.traverse((child) => {
        const index = intersectObjects.indexOf(child);
        if (index > -1) {
          intersectObjects.splice(index, 1);
        }
      });
      
      // Dispose of geometries, materials, and textures
      buildingScene.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach(m => {
            if (m.map) m.map.dispose();
            if (m.lightMap) m.lightMap.dispose();
            if (m.bumpMap) m.bumpMap.dispose();
            if (m.normalMap) m.normalMap.dispose();
            if (m.emissiveMap) m.emissiveMap.dispose();
            if (m.metalnessMap) m.metalnessMap.dispose();
            if (m.roughnessMap) m.roughnessMap.dispose();
            m.dispose();
          });
        }
      });
      
      scene.remove(buildingScene);
    } else {
      // No separate GLB - use position-based method (original behavior)
      const buildingPlaceArray = objectScanner 
        ? objectScanner.getBuildingPlaceObjects(leavingBuildingId)
        : config.placeArray;
      
      buildingPlaceArray.forEach((placeName) => {
        const mesh = scene.getObjectByName(placeName);
        if (mesh) {
          mesh.position.z -= config.zOffset || 700;
          mesh.updateMatrixWorld(true);
        }
      });
    }
    
    // Show main scene again
    const mainScene = scene.getObjectByName('main_scene');
    if (mainScene) {
      mainScene.visible = true;
    }
    
    // Find the entrance object for this building in the main scene to get exit position
    // The entrance objects are named enter_building_1, enter_building_2, etc.
    let exitPos = new THREE.Vector3(0, 13, 0); // Default fallback
    const entranceObjectName = `enter_building_${leavingBuildingId}`;
    const entranceObject = scene.getObjectByName(entranceObjectName);
    
    if (entranceObject) {
      entranceObject.getWorldPosition(exitPos);
      exitPos.y += 2; // Offset slightly above the entrance trigger
    } else {
      exitPos.set(
        config.exitPosition?.x || 0,
        config.exitPosition?.y || 13,
        config.exitPosition?.z || 0
      );
    }
    
    const fexitx = exitPos.x;
    const fexitz = exitPos.z;
    const exitY = exitPos.y;
    
    // Update state BEFORE updating collision octree
    currentBuildingId = null;
    
    // Camera
    cameraFlip2();
    camflip = true;
    
    // Lights - turn on main area, turn off all buildings using generic method
    lightManager.turnOnMainLights();
    Object.keys(buildingConfigs).forEach(buildingNum => {
      lightManager.turnOffBuildingLights(buildingNum);
    });
    
    // Sound
    if (!soundManager.isMuted) {
      stopAllLocationBgSounds();
      Object.values(buildingConfigs).forEach(cfg => stopSound(cfg.music));
      
      playLocationBgSounds('main');
    }
    
    // UI
    showSubtitle("subtitle_main");
    setTimeout(() => hideSubtitle(), 1000);
    
    // Update collision octree FIRST (before positioning character)
    updateCollisionOctree();
    
    // Position character at exit position from config
    const MainPosition = new THREE.Vector3(fexitx, exitY, fexitz);
    character.instance.position.copy(MainPosition);
    playerCollider.start
      .copy(MainPosition)
      .add(_capsuleStartOffset);
    playerCollider.end
      .copy(MainPosition)
      .add(_capsuleEndOffset);
    playerVelocity.set(0, 0, 0);
    character.isMoving = false;
    playerOnFloor = true;
    
    setTimeout(() => {
      isTransitioning = false;
      // Reset BuildingSystem transition flag
      if (buildingSystem) {
        buildingSystem.isTransitioning = false;
      }
    }, 100);
  });
}

// Legacy function aliases for backward compatibility with other modules
function GOmain() { goToMain(); } // Legacy alias
function Gomixue() { goToBuilding("1"); }
function Gochatime() { goToBuilding("2"); }
function Gomcdo() { goToBuilding("3"); }

// Generic function to teleport character to spawn position
function goin() {
    const spawnPosition = character.spawnPosition.clone().add(new THREE.Vector3(0, 0, 0));
    character.instance.position.copy(spawnPosition);
    playerCollider.start
        .copy(spawnPosition)
        .add(_capsuleStartOffset);
    playerCollider.end
        .copy(spawnPosition)
        .add(_capsuleEndOffset);
    playerVelocity.set(0, 0, 0);
    character.isMoving = false;
}
const fadeOverlay = document.getElementById('fadeOverlay');
let isTransitioning = false;  // Flag to pause physics during building transitions
function fastFadeBlack(callback, fadeInDuration = 170, fadeOutDuration = 250) {
    // Pause physics during transition to prevent falling
    isTransitioning = true;
    
    // Start the black fade overlay (no quality change yet - keep it clean)
    fadeOverlay.classList.add('active');
    
    // Wait until screen is fully black before doing heavy work
    setTimeout(() => {
        // Now screen is black - safe to reduce quality for performance during loading
        const originalPixelRatio = renderer.getPixelRatio();
        shadowUpdateInterval = 20;  // Minimal shadow updates while hidden
        
        if (callback) {
            callback();
        }
        
        // Brief delay then start fade out
        setTimeout(() => {
            // Restore quality BEFORE revealing scene
            shadowUpdateInterval = 2;
            fadeOverlay.classList.remove('active');
        }, 50);
    }, fadeInDuration);
}
function setDayTime() {
    const duration = 2;
    let sun = null;
    let ambientLight = null;
    // Turn off lights based on current location
    if (currentBuildingId) {
        // Use generic fade method for current building
        lightManager.turnOffBuildingLightsFade(currentBuildingId);
    } else {
        turnOffMainLightsFade();
        // Don't restart sounds during cinematic ? endSpaceCinematic handles it
        if (!cinematicActive) {
            stopAllLocationBgSounds();
            playLocationBgSounds('main');
        }
    }
    scene.traverse(function(object) {
        if (object.type === 'DirectionalLight') {
            sun = object;
        }
        if (object.type === 'AmbientLight') {
            ambientLight = object;
        }
    });
    if (!sun) {
        return;
    }
    gsap.to(sun.position, {
        x: -90,
        y: 100,
        z: 60,
        duration: duration,
        ease: "power2.inOut"
    });
    gsap.to(sun, {
        intensity: 1.0,
        duration: duration,
        ease: "power2.inOut"
    });
    gsap.to(sun.color, {
        r: 1.0,
        g: 1.0,
        b: 1.0,
        duration: duration,
        ease: "power2.inOut"
    });
    if (ambientLight) {
        gsap.to(ambientLight, {
            intensity: 0.5,
            duration: duration,
            ease: "power2.inOut"
        });
        gsap.to(ambientLight.color, {
            r: 1.0,
            g: 1.0,
            b: 1.0,
            duration: duration,
            ease: "power2.inOut"
        });
    }
    gsap.to({}, {
        duration: duration,
        ease: "power2.inOut",
        onUpdate: function() {
            const dayColor = new THREE.Color(0.7, 0.9, 1.0);
            renderer.setClearColor(dayColor);
        }
    });
    if (!soundManager.isMuted && !cinematicActive) {
        playSound("click3SFX");
    }
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 80;
    sun.shadow.camera.bottom = -80;
    sun.shadow.camera.updateProjectionMatrix();
}
function setNightTime() {
    const duration = 2;
    let sun = null;
    let ambientLight = null;
    // Turn on lights based on current location and switch state
    if (currentBuildingId) {
        const switchKey = `switch_${currentBuildingId}`;
        const switchState = window.switchStates?.[switchKey] || false;
        if (!switchState) {
            lightManager.turnOnBuildingLightsFade(currentBuildingId);
        }
    } else {
        turnOnMainLightsFade();
        // Don't restart sounds during cinematic ? endSpaceCinematic handles it
        if (!cinematicActive) {
            stopAllLocationBgSounds();
            playLocationBgSounds('main');
        }
    }
    scene.traverse(function(object) {
        if (object.type === 'DirectionalLight') {
            sun = object;
        }
        if (object.type === 'AmbientLight') {
            ambientLight = object;
        }
    });
    // Kill any existing day/night tweens to prevent stacking
    gsap.killTweensOf(sun.position);
    gsap.killTweensOf(sun);
    gsap.killTweensOf(sun.color);
    if (ambientLight) {
        gsap.killTweensOf(ambientLight);
        gsap.killTweensOf(ambientLight.color);
    }
    gsap.to(sun.position, {
        x: 90,
        y: 100,
        z: -60,
        duration: duration,
        ease: "power2.inOut"
    });
    gsap.to(sun, {
        intensity: 0.05,
        duration: duration,
        ease: "power2.inOut"
    });
    gsap.to(sun.color, {
        r: 0.3,
        g: 0.5,
        b: 1.0,
        duration: duration,
        ease: "power2.inOut"
    });
    if (ambientLight) {
        gsap.to(ambientLight, {
            intensity: 0.1,
            duration: duration,
            ease: "power2.inOut"
        });
        gsap.to(ambientLight.color, {
            r: 0.4,
            g: 0.6,
            b: 1.0,
            duration: duration,
            ease: "power2.inOut"
        });
    }
    gsap.to({}, {
        duration: duration,
        ease: "power2.inOut",
        onUpdate: function() {
            const nightColor = new THREE.Color(0.01, 0.02, 0.1);
        }
    });
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 80;
    sun.shadow.camera.bottom = -80;
    sun.shadow.camera.updateProjectionMatrix();
}

// ========== Space Cinematic Sequence ==========
let cinematicActive = false;
let cinematicStarsCtx = null;
let cinematicStars = [];
let cinematicAnimFrame = null;
let cinematicSavedCharPos = null;
let cinematicSavedCamPos = null;
let cinematicMusic = null;

function startSpaceCinematic(cinematicConfig) {
    if (cinematicActive) return;
    cinematicActive = true;

    const text = cinematicConfig.text || '';
    const voice = cinematicConfig.voice || null;
    const typingSpeed = cinematicConfig.typingSpeed || 55;
    cinematicMusic = cinematicConfig.music || null;

    const overlay = document.getElementById('cinematic-overlay');
    const starsCanvas = document.getElementById('cinematic-stars-canvas');
    const textEl = document.getElementById('cinematic-text');

    // Disable all input and hide cursor
    resetAllKeys();
    setIsCharacterReady(false);
    document.body.style.cursor = 'none';
    overlay.style.cursor = 'none';

    // Immediately stop wave sound completely to prevent looping during cinematic
    if (soundManager.sounds['waveSFX']) {
        soundManager.stop('waveSFX');
    }
    
    // Fade out location sounds immediately with smooth duration (4s for early fade start)
    fadeOutAllLocationBgSounds(4000);
    // Fade out additional cinematic audio if specified in config
    if (cinematicConfig.fadeOutSounds) {
        fadeOutSpecificSounds(cinematicConfig.fadeOutSounds, 4000);
    }

    // Setup stars canvas
    starsCanvas.width = window.innerWidth;
    starsCanvas.height = window.innerHeight;
    cinematicStarsCtx = starsCanvas.getContext('2d');

    // Generate stars with drift velocity
    cinematicStars = [];
    for (let i = 0; i < 300; i++) {
        cinematicStars.push({
            x: Math.random() * starsCanvas.width,
            y: Math.random() * starsCanvas.height,
            size: Math.random() * 2.5 + 0.5,
            twinkleSpeed: Math.random() * 2 + 0.5,
            twinkleOffset: Math.random() * Math.PI * 2,
            opacity: Math.random() * 0.6 + 0.4,
            vx: (Math.random() - 0.5) * 0.15,
            vy: -Math.random() * 0.3 - 0.05
        });
    }

    // Reset overlay state
    overlay.classList.remove('hidden');
    overlay.style.opacity = '0';
    textEl.classList.remove('visible');
    textEl.innerHTML = '';

    // Save character and camera positions
    if (character.instance) {
        cinematicSavedCharPos = character.instance.position.clone();
        cinematicSavedCamPos = camera.position.clone();
    }

    // Stars animation loop with movement and twinkle
    function animateStars() {
        const ctx = cinematicStarsCtx;
        const w = starsCanvas.width;
        const h = starsCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const time = performance.now() / 1000;
        for (const star of cinematicStars) {
            // Move stars slowly
            star.x += star.vx;
            star.y += star.vy;
            // Wrap around
            if (star.x < 0) star.x = w;
            if (star.x > w) star.x = 0;
            if (star.y < 0) star.y = h;
            if (star.y > h) star.y = 0;

            // Twinkle effect
            const twinkle = 0.4 + 0.6 * Math.sin(time * star.twinkleSpeed + star.twinkleOffset);
            // Apply fade opacity (used when endSpaceCinematic fades out stars)
            const fadeOpacity = star.fadeOpacity !== undefined ? star.fadeOpacity : 1.0;
            const finalSize = star.size * (0.8 + 0.4 * Math.sin(time * star.twinkleSpeed * 0.7 + star.twinkleOffset));
            const alpha = star.opacity * twinkle * fadeOpacity;

            // Outer glow
            const gradient = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, finalSize * 3);
            gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
            gradient.addColorStop(0.3, `rgba(200, 220, 255, ${alpha * 0.4})`);
            gradient.addColorStop(1, `rgba(150, 180, 255, 0)`);
            ctx.beginPath();
            ctx.arc(star.x, star.y, finalSize * 3, 0, Math.PI * 2);
            ctx.fillStyle = gradient;
            ctx.fill();

            // Bright core
            ctx.beginPath();
            ctx.arc(star.x, star.y, finalSize, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.fill();
        }
        cinematicAnimFrame = requestAnimationFrame(animateStars);
    }

    // Start camera floating up and transition to night
    if (character.instance) {
        // Start night transition as camera begins ascending
        if (day) {
            setNightTime();
            day = false;
        }
        gsap.to(camera.position, {
            y: camera.position.y + 100,
            duration: 8,
            ease: "power1.inOut"
        });
    }

    // Fade overlay starts after 2s (mid-ascent)
    setTimeout(() => {
        overlay.style.opacity = '1';
    }, 2000);

    // Start stars after overlay is mostly opaque and start cinematic music (after ambience fade begins)
    setTimeout(() => {
        animateStars();
        // Play cinematic music with fade in if configured
        if (!soundManager.isMuted && cinematicMusic) {
            soundManager.playWithFade(cinematicMusic, { loop: true, fadeIn: 2000, maxVolume: 0.3 });
        }
    }, 4000);

    // Start typewriter text with voice
    setTimeout(() => {
        textEl.classList.add('visible');
        cinematicTypewriter(textEl, text, voice, typingSpeed);
    }, 5500);
}

function cinematicTypewriter(element, text, voiceSoundId, typingSpeed) {
    const baseDelay = typingSpeed || 55;
    const lines = text.split('\n');
    let currentLine = 0;
    let currentChar = 0;
    let displayedLines = [];
    let totalCharsTyped = 0;
    const totalTextLength = text.replace(/\n/g, '').length;

    function renderCurrentState() {
        let html = '';
        for (let i = 0; i < displayedLines.length; i++) {
            html += displayedLines[i];
            if (i < displayedLines.length - 1) html += '<br>';
        }
        element.innerHTML = '\u201C' + html + '\u201D';
    }

    function typeNext() {
        if (!cinematicActive) return;

        if (currentLine >= lines.length) {
            // Done typing
            renderCurrentState();
            return;
        }

        const line = lines[currentLine];
        if (currentChar === 0) {
            displayedLines.push('');
        }

        if (currentChar < line.length) {
            const char = line[currentChar];
            displayedLines[displayedLines.length - 1] += char;
            renderCurrentState();
            currentChar++;
            totalCharsTyped++;

            // Play voice blip on non-space characters (like dialogue system)
            if (char !== ' ' && voiceSoundId && soundManager && !soundManager.isMuted) {
                soundManager.play(voiceSoundId, { volume: 0.4 });
            }

            // Natural reading pauses (scaled by typingSpeed, with space pause like dialogue)
            let delay = baseDelay;
            if (char === '.') delay = baseDelay * 7;
            else if (char === ',') delay = baseDelay * 4;
            else if (char === '!') delay = baseDelay * 6;
            else if (char === '?') delay = baseDelay * 6;
            else if (char === '\n') delay = baseDelay * 5;
            else if (char === ' ') delay = baseDelay + 80;  // Add 80ms pause on spaces like dialogue
            setTimeout(typeNext, delay);
        } else {
            // Line done - pause between lines like taking a breath
            currentLine++;
            currentChar = 0;
            setTimeout(typeNext, baseDelay * 6);
        }
    }

    typeNext();
}

function endSpaceCinematic() {
    if (!cinematicActive) return;
    const overlay = document.getElementById('cinematic-overlay');
    const textEl = document.getElementById('cinematic-text');

    // Fade out cinematic music and stop voice
    if (cinematicMusic) {
        soundManager.stopWithFade(cinematicMusic, 2500);
    }

    // Fade out text first
    textEl.classList.remove('visible');

    // Create a wrapper object for animating star opacity
    const starFadeState = { opacity: 1 };
    gsap.to(starFadeState, {
        opacity: 0,
        duration: 4,
        ease: "power2.inOut",
        onUpdate: () => {
            // Update all stars' rendered opacity based on fadeState
            if (cinematicStars) {
                for (const star of cinematicStars) {
                    star.fadeOpacity = starFadeState.opacity;
                }
            }
        }
    });

    // Fade out overlay after text starts fading
    setTimeout(() => {
        overlay.style.opacity = '0';

        // Start camera descent and star rush while overlay is fading (stars still animating)
        if (cinematicSavedCamPos) {
            // Make stars rush upward as camera descends for parallax effect
            if (cinematicStars) {
                for (const star of cinematicStars) {
                    star.vy = -(Math.random() * 2 + 1.5);
                }
            }

            // Transition back to day as camera descends
            setDayTime();
            day = true;

            gsap.to(camera.position, {
                x: cinematicSavedCamPos.x,
                y: cinematicSavedCamPos.y,
                z: cinematicSavedCamPos.z,
                duration: 3,
                ease: "power2.inOut",
                onComplete: () => {
                    cinematicSavedCamPos = null;
                    cinematicActive = false;
                    document.body.style.cursor = '';
                    setIsCharacterReady(true);
                    playLocationBgSounds(currentBuildingId || 'main');
                }
            });
        }
    }, 800);

    // Clean up after overlay fade completes
    setTimeout(() => {
        overlay.classList.add('hidden');
        textEl.innerHTML = '';

        if (cinematicAnimFrame) {
            cancelAnimationFrame(cinematicAnimFrame);
            cinematicAnimFrame = null;
        }

        if (!cinematicSavedCamPos) {
            cinematicActive = false;
            document.body.style.cursor = '';
            setIsCharacterReady(true);
            playLocationBgSounds(currentBuildingId || 'main');
        }

        if (character.instance && cinematicSavedCharPos) {
            character.instance.position.copy(cinematicSavedCharPos);
        }
        cinematicSavedCharPos = null;
    }, 5000);
}

// Expose for UIManager
// Expose cinematic functions and character config getter
window.startSpaceCinematic = startSpaceCinematic;
window.endSpaceCinematic = endSpaceCinematic;
window.getLoadedCharacterConfig = function() {
  const charNum = loadedGameCharacterNum;
  const chars = contentPackLoader.getConfig()?.models?.characters || {};
  // Find character by number
  for (const [key, charData] of Object.entries(chars)) {
    if (key === 'main' || key === charNum || key === charNum.toString()) {
      return charData;
    }
  }
  return chars['main'] || null;
};

function optimizeAnimations() {
  if (!character.instance) return;
  
  scene.traverse((object) => {
    if (object.userData.gsapTimeline && character.instance) {
      const distanceToPlayer = object.position.distanceTo(character.instance.position);
      if (distanceToPlayer > 50) {
        // Pause animations for distant objects
        object.userData.gsapTimeline.pause();
      } else if (object.userData.gsapTimeline.paused()) {
        // Resume animations for nearby objects
        object.userData.gsapTimeline.play();
      }
    }
  });
}

// Call it every second
let optimizeAnimationsInterval = setInterval(optimizeAnimations, 1000);
function respawn() {
  // Teleport character to spawn position in main area
  cameraFlip2();
  const spawnPosition = character.spawnPosition.clone();
  character.instance.position.copy(spawnPosition);
  playerCollider.start
      .copy(spawnPosition)
      .add(_capsuleStartOffset);
  playerCollider.end
      .copy(spawnPosition)
      .add(_capsuleEndOffset);
  playerVelocity.set(0, 16, 0);
  character.isMoving = false;
  playerOnFloor = true;
}
function playerCollisions() {
    const result = colliderOctree.capsuleIntersect(playerCollider);
    playerOnFloor = false;
    if(result) {
        playerOnFloor = result.normal.y > 0;
        if (characteronbike) {
            const slopeAngle = Math.abs(result.normal.y);
            if (slopeAngle > 0.7) { 
                playerCollider.translate(result.normal.multiplyScalar(result.depth));
            } else {
                playerCollider.translate(result.normal.multiplyScalar(result.depth * 0.5));
            }
        } else {
            playerCollider.translate(result.normal.multiplyScalar(result.depth));
        }
        if(playerOnFloor) {
            character.isMoving = false;
            if (!characteronbike) {
                playerVelocity.x = 0;
                playerVelocity.z = 0;
            }
        }
    }
}
function updatePlayer() {
  if (!character.instance) return;
  
  // Skip physics during building transitions to prevent falling
  if (isTransitioning) {
    playerVelocity.set(0, 0, 0);
    return;
  }
  
  // Use delta time normalized to 60fps for consistent physics
  const dt = deltaTime / TARGET_DELTA;
  
// Camera flip is now manual only (removed hardcoded position-based auto-flip)
// Use keyboard shortcut or UI button to flip camera
  // Void detection - respawn if fallen too far below spawn point
  const voidThreshold = character.spawnPosition.y - 50; // 50 units below spawn
  if (character.instance.position.y < voidThreshold) {
    // Teleport character back to spawn position
    character.instance.position.copy(character.spawnPosition);
    playerCollider.start.copy(character.spawnPosition).add(_capsuleStartOffset);
    playerCollider.end.copy(character.spawnPosition).add(_capsuleEndOffset);
    playerVelocity.set(0, 0, 0); // Reset velocity
    return;
  }
   if (!playerOnFloor) {
        playerVelocity.y -= GRAVITY * 0.035 * dt;
    }
    playerCollider.translate(playerVelocity.clone().multiplyScalar(0.035 * dt));
    playerCollisions();
    
    // No hardcoded floor clamp - rely on GLB colliders only
    // Void respawn above handles falling through map
    
    character.instance.position.copy(playerCollider.start);
    character.instance.position.y -= CAPSULE_RADIUS;
    let rotationDiff = ((((targetRotation - character.instance.rotation.y) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    let rotationSpeed = characteronbike && isChangingDirection ? 0.2 : 0.15;
    character.instance.rotation.y += rotationDiff * rotationSpeed * dt;
}
function characterDance() {
    if (!characterNormalMesh || !characterDanceMesh) {
        return;
    }
    // Position dance body at character position
    characterDanceMesh.position.copy(characterNormalMesh.position);
    characterDanceMesh.rotation.copy(characterNormalMesh.rotation);
    // Keep dance mesh's original scale (don't copy from normal mesh)
    characterDanceMesh.visible = true;
    characterNormalMesh.visible = false;
    if (characterSitMesh) characterSitMesh.visible = false;
    // Show dance head mesh - DON'T override its position/rotation/scale
    // The head is positioned relative to its parent in the GLB, just make it visible
    if (characterDanceHeadMesh) {
        characterDanceHeadMesh.visible = true;
    }
    character.instance = characterDanceMesh;
    playerCollider.start.copy(characterDanceMesh.position).add(_capsuleStartOffset);
    playerCollider.end.copy(characterDanceMesh.position).add(_capsuleEndOffset);
    dancing1();
}
function characterSit() {
    if (!characterSitMesh || !characterNormalMesh) return;
    characterSitMesh.position.copy(characterNormalMesh.position);
    characterSitMesh.rotation.copy(characterNormalMesh.rotation);
    // Keep sit mesh's original scale (don't copy from normal mesh)
    characterSitMesh.visible = true;
    characterNormalMesh.visible = false;
    character.instance = characterSitMesh;
    playerCollider.start.copy(characterSitMesh.position).add(_capsuleStartOffset);
    playerCollider.end.copy(characterSitMesh.position).add(_capsuleEndOffset);
}
function characterBike() {
    if (!thebikemesh || !characterNormalMesh) return;
    CharacterOnBike.visible = true;
    if (petshown === true) {petOnCharacterBike.visible = true};
    characterNormalMesh.visible = false;
    character.instance = thebikemesh;
    playerCollider.start.copy(thebikemesh.position).add(new THREE.Vector3(0, CAPSULE_RADIUS + 2, 0));
    playerCollider.end.copy(thebikemesh.position).add(new THREE.Vector3(0, CAPSULE_HEIGHT + 0.5, 0));
}
function characterNormal() {
    // Only require characterNormalMesh - others are optional
    if (!characterNormalMesh) {
        return;
    }
    // Hide dance head when returning to normal
    if (characterDanceHeadMesh) characterDanceHeadMesh.visible = false;
    
    // Check which mesh is currently visible to determine where to copy position from
    // DON'T copy scale - each mesh variant keeps its own original scale from GLB
    if (characterDanceMesh && characterDanceMesh.visible === true) {
        // Coming from dance - copy position from dance mesh
        characterNormalMesh.position.copy(characterDanceMesh.position);
        characterNormalMesh.rotation.set(0, characterDanceMesh.rotation.y, 0); // Keep Y rotation, reset X/Z
    } else if (characteronbike === true && thebikemesh) {
        // Dismount from bike with bounds checking
        const bikePos = thebikemesh.position.clone();
        const dismountPos = bikePos.clone().add(new THREE.Vector3(0, 5, 0));
        
        // Clamp position within safe bounds to prevent teleporting
        dismountPos.x = Math.max(-150, Math.min(150, dismountPos.x));
        dismountPos.y = Math.max(0, Math.min(200, dismountPos.y));
        dismountPos.z = Math.max(-150, Math.min(150, dismountPos.z));
        
        characterNormalMesh.position.copy(dismountPos);
        characterNormalMesh.rotation.copy(thebikemesh.rotation);
    } else if (characterSitMesh && characterSitMesh.visible === true) {
        // Coming from sit
        characterNormalMesh.position.copy(characterSitMesh.position);
        characterNormalMesh.rotation.copy(characterSitMesh.rotation);
    }
    // If none visible, keep current position (don't teleport)
    
    characterNormalMesh.visible = true;
    if (petOnCharacterBike) petOnCharacterBike.visible = false;
    if (CharacterOnBike) CharacterOnBike.visible = false;
    if (characterSitMesh) characterSitMesh.visible = false;
    if (characterDanceMesh) characterDanceMesh.visible = false;
    character.instance = characterNormalMesh;
    playerCollider.start.copy(characterNormalMesh.position).add(_capsuleStartOffset);
    playerCollider.end.copy(characterNormalMesh.position).add(_capsuleEndOffset);
}

// Delegate zoom to CameraController
function smoothSetZoom(targetZoom, duration = 0.5) {
    cameraController.smoothSetZoom(targetZoom, duration);
}
// Track wall state per building (true = wall is hidden/moved)
const wallStates = {};

// Reset wall state when entering a building (since GLB is reloaded)
function resetWallStateForBuilding(buildingId) {
  wallStates[buildingId] = false; // Wall starts visible when entering
}

function xwall() {
  // Only toggle the wall of the current building
  if (!currentBuildingId) {
    return;
  }
  
  const wallName = `building_${currentBuildingId}_wall`;
  const wall = scene.getObjectByName(wallName);
  
  if (!wall) {
    return;
  }
  
  // Initialize state if not tracked yet
  if (wallStates[currentBuildingId] === undefined) {
    wallStates[currentBuildingId] = false; // false = wall visible (initial state)
  }
  
  // Toggle: if visible, move down to hide; if hidden, move up to show
  const offset = wallStates[currentBuildingId] ? 50 : -50;
  wall.position.y += offset;
  wall.updateMatrixWorld(true);
  
  wallStates[currentBuildingId] = !wallStates[currentBuildingId];
}

// Screenshot function - takes screenshot with max graphics then restores settings
let isCapturingScreenshot = false;

// Create screenshot UI elements
const screenshotFlash = document.createElement('div');
screenshotFlash.id = 'screenshot-flash';
document.body.appendChild(screenshotFlash);

const screenshotToast = document.createElement('div');
screenshotToast.id = 'screenshot-toast';
document.body.appendChild(screenshotToast);

function showScreenshotFeedback(filename) {
    // Flash effect
    screenshotFlash.classList.add('flash');
    setTimeout(() => screenshotFlash.classList.remove('flash'), 150);
    
    // Toast notification
    screenshotToast.textContent = `Screenshot saved: ${filename}`;
    screenshotToast.classList.add('show');
    setTimeout(() => screenshotToast.classList.remove('show'), 3000);
}

function takeScreenshot() {
    if (isCapturingScreenshot) return;
    isCapturingScreenshot = true;
    
    // Re-render to ensure the buffer has current frame data
    renderer.render(scene, camera);
    const dataURL = renderer.domElement.toDataURL('image/png');
    
    // Generate filename
    const date = new Date();
    const filename = `screenshot_${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2,'0')}${date.getDate().toString().padStart(2,'0')}_${date.getHours().toString().padStart(2,'0')}${date.getMinutes().toString().padStart(2,'0')}${date.getSeconds().toString().padStart(2,'0')}.png`;
    
    // Download the screenshot
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataURL;
    link.click();
    
    // Show visual feedback
    showScreenshotFeedback(filename);
    
    // Play sound feedback
    if (!soundManager.isMuted) playSound('collectSFX');
    
    isCapturingScreenshot = false;
}
let day = true;
// dancing state is managed by animationManager
let lastJumpTime = 0;
let lastMoveTime = 0; 
// Control bindings (remappable) ? saved in localStorage
const defaultControlBindings = {
    up: 'w', down: 's', left: 'a', right: 'd',
    jump: ' ', sit: 'c', rotate: 'r',
    talk: 't', get: 'g', open: 'o',
    time: 'f5', flip: 'f2', spawn: 'f4', screenshot: 'f3',
    zoom_in: 'v', zoom_out: 'z', remove_wall: 'f6'
};
let controlBindings = { ...defaultControlBindings };

// Load saved control bindings
try {
    const saved = localStorage.getItem('controlBindings');
    if (saved) {
        const parsed = JSON.parse(saved);
        controlBindings = { ...defaultControlBindings, ...parsed };
    }
} catch (e) { /* use defaults */ }

const JUMP_COOLDOWN = 200; 
const MOVE_COOLDOWN = 200; 
const keys = {
    [aw]: false,
    [ds]: false,
    [wd]: false,
    [sa]: false,
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    " ": false
};
// Actions that should only fire once per key press (not repeat on hold)
const pressOnceActions = ['time', 'flip', 'spawn', 'sit', 'rotate', 'remove_wall', 'get', 'talk', 'open'];
const keyState = {};

// Reset all movement keys (fixes stuck movement when opening menus)
function resetAllKeys() {
    for (const key in keys) {
        keys[key] = false;
    }
}

// Apply saved control bindings on startup
applyControlBindings();

function onKeyDown(event) {
    // F1 toggles pause menu (works even before game starts)
    if (event.key === 'F1') {
        event.preventDefault();
        if (gamePaused) {
            resumeGame();
        } else {
            // Don't open pause during dialogue or task panel
            if (dialogueManager && dialogueManager.isActive()) return;
            if (typeof taskManager !== 'undefined' && taskManager && taskManager.isActive()) return;
            pauseGame();
        }
        return;
    }
  if (!gameStart) return;
    // Block ALL input when paused or when listening for key rebind
    if (gamePaused) return;
    if (listeningForKey) return;
    // Block ALL keys during cinematic
    if (cinematicActive) return;
    // Block ALL game keys when dialogue or task panel is active
    if (dialogueManager && dialogueManager.isActive()) return;
    if (typeof taskManager !== 'undefined' && taskManager && taskManager.isActive()) return;
    const key = event.key.toLowerCase();
    // Prevent default for F-keys to avoid browser actions
    if (key.startsWith('f') && key.length <= 3 && !isNaN(key.slice(1))) {
        event.preventDefault();
    }
    // Check if this key should only fire once (press-once actions)
    const isOnceKey = pressOnceActions.some(action => key === controlBindings[action]);
    if (isOnceKey && keyState[key]) {
        return;
    }
    if (isOnceKey) {
        keyState[key] = true;
    }
    if (keys.hasOwnProperty(key) || keys.hasOwnProperty(event.key)) {
        keys[key] = true;
        keys[event.key] = true;
    }
    if (key === controlBindings.zoom_in && !isZooming) {
        if (gameConfig?.gameSettings?.zoomEnabled === false) return;
        isZooming = true;
        smoothSetZoom(1.0, 0.5);
    }
    if (key === controlBindings.zoom_out && !isZooming) {
        if (gameConfig?.gameSettings?.zoomEnabled === false) return;
        isZooming = true;
        smoothSetZoom(zoomedInValue, 0.5);
    }
    if (key === controlBindings.get && characteronbike === true) {
      playSound("bikebellSFX");
    }
    if (key === controlBindings.sit && animationManager.dancing === false && characteronbike === false) {
        if (character.instance === characterNormalMesh) {
            characterSit();
        } else {
            characterNormal();
        }
    }
    if (
        character.instance === characterSitMesh &&
        (key === sa || key === ds || key === wd || key === aw || key === controlBindings.jump)
    ) {
        characterNormal();
    }
    if (key === controlBindings.time) {
        if (gameConfig?.gameSettings?.timeToggle === false) return;
        if (day === false) {
            setDayTime();
            if (!soundManager.isMuted) {
                playSound("timeSFX");
                setTimeout(() => {
                    playSound("roosterSFX");
                }, 500);
            }
            day = true;
        } else {
            setNightTime();
            if (!soundManager.isMuted) {
                playSound("timeSFX");
                setTimeout(() => {
                    playSound("wolfSFX");
                }, 500);
            }
            day = false;
        }
        return;
    }
    if (key === controlBindings.flip) {
        if (gameConfig?.gameSettings?.flipCamera === false) return;
        if (camflip === false) {
            cameraFlip();
            camflip = true;
        } else {
            cameraFlip2();
            camflip = false;
        }
        return;
    }
    if (key === controlBindings.spawn) {
        if (gameConfig?.gameSettings?.goToSpawn === false) return;
        respawn();
        if (!soundManager.isMuted) {
            playSound("teleportSFX");
        }
        return;
    }
    if (key === controlBindings.remove_wall) {
        xwall();
        return;
    }
    if (key === controlBindings.screenshot) {
        takeScreenshot();
        return;
    }
    if (key === controlBindings.rotate) {
        if (character.instance) {
            targetRotation += Math.PI / 4;
            if (!soundManager.isMuted) {
                playSound("jump2SFX");
            }
        }
        return;
    }
    if (key === controlBindings.talk) {
        if (nearestDialogueCharacter && dialogueManager && !dialogueManager.isActive()) {
            if (getIsCharacterReady()) {
                setIsCharacterReady(false);
                hideDialogueIndicator();
                resetAllKeys();
                playerVelocity.set(0, 0, 0);
                dialogueManager.start(nearestDialogueCharacter);
            }
        }
        return;
    }
    if (key === controlBindings.get) {
        if (nearestTaskItem && taskManager) {
            // Get display name before collecting
            const itemConfig = taskManager.getItemByModel(nearestTaskItem);
            const itemName = itemConfig ? itemConfig.name : 'Item';
            // Collect the item by its model mesh name
            const collected = taskManager.collectItem(nearestTaskItem);
            if (collected) {
                // Helper to show subtitle
                const showItemSubtitle = () => {
                    const subtitle = document.querySelector('.subtitle');
                    if (subtitle) {
                        subtitle.textContent = itemName + ' obtained!';
                        subtitle.classList.remove('hidden');
                        subtitle.classList.add('show');
                        setTimeout(() => {
                            subtitle.classList.remove('show');
                            setTimeout(() => subtitle.classList.add('hidden'), 500);
                        }, 2000);
                    }
                };
                // Spin item toward player then play sound and show subtitle on arrival
                if (animationManager && character.instance) {
                    animationManager.collectToPlayer(nearestTaskItem, character.instance.position, () => {
                        if (!soundManager.isMuted) playSound('collectSFX');
                        showItemSubtitle();
                    });
                } else {
                    const itemObj = scene.getObjectByName(nearestTaskItem);
                    if (itemObj) itemObj.visible = false;
                    if (!soundManager.isMuted) playSound('collectSFX');
                    showItemSubtitle();
                }
                // Hide indicator
                hideTaskIndicator();
                nearestTaskItem = null;
            }
        }
        return;
    }
    if (key === controlBindings.open) {
        if (nearestInteractItem && taskManager) {
            if (getIsCharacterReady()) {
                const item = taskManager.activateInteract(nearestInteractItem);
                if (item) {
                    // Play trigger animation on the interact mesh
                    if (item.triggerAnimation) {
                        executeAnimation(nearestInteractItem, item.triggerAnimation, item);
                    }
                    // Play trigger sound from config or fallback
                    if (!soundManager.isMuted) playSound(item.triggerSound || 'clickSFX');
                    // Play item animation after configurable delay
                    const delay = item.triggerDelay != null ? item.triggerDelay : 600;
                    if (item.animation && item.model) {
                        setTimeout(() => {
                            executeAnimation(item.model, item.animation, item);
                        }, delay);
                    }
                    // Hide interact indicator
                    hideInteractIndicator();
                    nearestInteractItem = null;
                }
            }
        }
        return;
    }
}

function addSqueezeAnimation() {
    animationManager.addSqueezeAnimation(character);
}

function onKeyUp(event) {
  if (!gameStart) return;
    if (gamePaused) return;
    const key = event.key.toLowerCase();
    const isOnceKey = pressOnceActions.some(action => key === controlBindings[action]);
    if (isOnceKey) {
        keyState[key] = false;
    }
    if (keys.hasOwnProperty(key) || keys.hasOwnProperty(event.key)) {
        keys[key] = false;
        keys[event.key] = false;
    }
    if (keys.hasOwnProperty(key) || keys.hasOwnProperty(event.key)) {
        keys[key] = false;
        keys[event.key] = false;
    }
    if (key === controlBindings.zoom_in && isZooming) {
        isZooming = false;
        smoothSetZoom(defaultZoom, 0.5);
    }
    if (key === controlBindings.zoom_out && isZooming) {
        isZooming = false;
        smoothSetZoom(defaultZoom, 0.5);
    }
    if ([aw, ds, "arrowup", "arrowdown"].includes(key)) {
        playerVelocity.z = 0;
    }
    if ([wd, sa, "arrowleft", "arrowright"].includes(key)) {
        playerVelocity.x = 0;
    }
}
let bikeCurrentSpeed = 0;
let bikeAccelerating = false;
let bikeDecelerating = false;
let bikeBraking = false;
let bikeLastMoving = false;
let bikeAcceleration = 0;
let bikeSoundPlaying = false;
let lastMoveDirection = new THREE.Vector2(0, 1);
let currentMoveDirection = new THREE.Vector2(0, 1);
let isChangingDirection = false;

// handleMovement - now delegates bike physics to BikePhysics module
function handleMovement() {
    if (!character.instance) return;
    if (gamePaused) return;
    // Block movement during dialogue or task panel
    if (dialogueManager && dialogueManager.isActive()) {
        playerVelocity.x = 0;
        playerVelocity.z = 0;
        return;
    }
    if (typeof taskManager !== 'undefined' && taskManager && taskManager.isActive()) {
        playerVelocity.x = 0;
        playerVelocity.z = 0;
        return;
    }
    
    // Calculate dt for frame-rate independence
    const dt = deltaTime / TARGET_DELTA;
    
    const currentTime = Date.now();
    const canJump = currentTime - lastJumpTime > JUMP_COOLDOWN;
    let isMoving = false;
    let soundPlayed = false;
    const walkSpeed = MOVE_SPEED;
    
    // Jump handling (walking mode)
    if (!characteronbike && (keys[controlBindings.jump] || keys["ArrowUp"]) && playerOnFloor && canJump) {
        addSqueezeAnimation();
        playerVelocity.y = JUMP_HEIGHT + 3;
        if (!soundManager.isMuted && !soundPlayed) {
            playSound("jump2SFX");
            soundPlayed = true;
        }
        lastJumpTime = currentTime;
        keys[controlBindings.jump] = false;
        keys["ArrowUp"] = false;
    } else if (characteronbike && keys[controlBindings.jump]) {
        bikeBraking = true;
    } else {
        bikeBraking = false;
    }
    
    // Calculate movement direction
    let forwardMovement = 0;
    let rightMovement = 0;
    if (keys[aw]) { forwardMovement += 1; isMoving = true; }
    if (keys[ds]) { forwardMovement -= 1; isMoving = true; }
    if (keys[wd]) { rightMovement -= 1; isMoving = true; }
    if (keys[sa]) { rightMovement += 1; isMoving = true; }
    
    // Update direction vectors
    const prevMoveDirection = new THREE.Vector2(currentMoveDirection.x, currentMoveDirection.y);
    if (isMoving) {
        let moveVectorLength = Math.sqrt(forwardMovement * forwardMovement + rightMovement * rightMovement);
        if (moveVectorLength > 0) {
            currentMoveDirection.x = rightMovement / moveVectorLength;
            currentMoveDirection.y = forwardMovement / moveVectorLength;
            const dotProduct = prevMoveDirection.x * currentMoveDirection.x + 
                              prevMoveDirection.y * currentMoveDirection.y;
            isChangingDirection = dotProduct < 0.8;
        }
    }
    
    if (characteronbike) {
        // Delegate bike physics to BikePhysics module
        const bikeResult = bikePhysics.handleBikeMovement(isMoving, currentMoveDirection, keys[" "], isChangingDirection, dt);
        bikeCurrentSpeed = bikeResult.bikeCurrentSpeed;
        bikeAcceleration = bikeResult.bikeAcceleration;
        
        // Apply bike velocity
        if (isMoving && !bikeBraking) {
            playerVelocity.z = bikeResult.velocity.z;
            playerVelocity.x = bikeResult.velocity.x;
            targetRotation = bikeResult.targetRotation;
        } else if (bikeCurrentSpeed > 0) {
            playerVelocity.z = bikeResult.velocity.z;
            playerVelocity.x = bikeResult.velocity.x;
        }
        
        // Small upward velocity to keep bike grounded
        if (bikeCurrentSpeed > 0.1 && playerOnFloor) {
            playerVelocity.y = 0.5;
        }
        
        // Rotate wheels
        if (bikeAcceleration > 0) {
            bikePhysics.rotateWheels(playerVelocity, dt);
        }
        
        if (isMoving) {
            lastMoveDirection.copy(currentMoveDirection);
        }
    } else {
        // Walking mode - stop bike sound if any
        bikePhysics.stopBikeSound();
        
        if (isMoving) {
            playerVelocity.z = currentMoveDirection.y * walkSpeed;
            playerVelocity.x = currentMoveDirection.x * walkSpeed;
            targetRotation = Math.atan2(playerVelocity.z, -playerVelocity.x);
            
            // Hop while walking
            if (playerOnFloor && currentTime - lastMoveTime > MOVE_COOLDOWN) {
                addSqueezeAnimation();
                playerVelocity.y = JUMP_HEIGHT;
                if (!soundManager.isMuted && !soundPlayed) {
                    playSound("jump2SFX");
                }
                lastMoveTime = currentTime;
            }
            lastMoveDirection.copy(currentMoveDirection);
        }
    }
}

// Delegate brake visuals to BikePhysics
function applyBrakeVisuals(intensity) {
    bikePhysics.applyBrakeVisuals(intensity);
}

// Delegate wheel rotation to BikePhysics
function rotateWheels(speedFactor = 1.0) {
    bikePhysics.rotateWheels(playerVelocity);
}
let secretfound = false;

// Generic collectible check - uses gameLogic.collectedItems
function checkSecretFound() {
  // Use gameLogic's generic collectible system
  if (gameLogic && gameLogic.checkAllCollected() && !secretfound) {
    secretfound = true;
    showSubtitle("subtitle_secretfound");
    playSound("winSFX");
    setTimeout(() => {
        hideSubtitle();
    }, 5000);
  }
}
// Modal and phone exit button listeners are in UIManager.js
window.addEventListener('resize', HandleResize); 
window.addEventListener('click', onClick); 
window.addEventListener( 'pointermove', onPointerMove, { passive: true });  
// Use document events only (not window + document - causes double processing)
document.addEventListener('keydown', onKeyDown);
document.addEventListener('keyup', onKeyUp);

// FPS counter variables
let frameCount = 0;
let lastFpsUpdate = performance.now();
const fpsElement = document.getElementById('fps-counter');
let showFps = false;

// FPS limiting variables
let targetFps = 60;
let fpsInterval = 1000 / 60;
let lastFrameTime = performance.now();

// ===== PAUSE MENU SYSTEM =====
let gamePaused = false;
const pauseOverlay = document.getElementById('pause-overlay');
const pausePages = document.querySelectorAll('.pause-page');
const pageHistory = []; // Stack for back navigation

// Pause menu element references
const sfxToggle = document.getElementById('sfx-toggle');
const musicToggle = document.getElementById('music-toggle');
const fullscreenToggle = document.getElementById('fullscreen-toggle');
const pmFpsToggle = document.getElementById('pm-fps-toggle');
const pmPerformanceMode = document.getElementById('pm-performance-mode');
const pmDarkMode = document.getElementById('pm-dark-mode');
const shadowQualitySelect = document.getElementById('pm-shadow-quality');
const renderQualitySelect = document.getElementById('pm-render-quality');
const fpsLimitSelect = document.getElementById('pm-fps-limit');
const aboutContent = document.getElementById('about-content');

// Key display name helper
function getKeyDisplayName(key) {
    if (key === ' ') return 'SPACE';
    if (key.startsWith('f') && key.length <= 3 && !isNaN(key.slice(1))) return key.toUpperCase();
    return key.toUpperCase();
}

// Apply control bindings to key-bind buttons in UI + update proximity indicators
function updateControlBindingsUI() {
    document.querySelectorAll('.key-bind').forEach(btn => {
        const action = btn.dataset.action;
        if (controlBindings[action] !== undefined) {
            btn.textContent = getKeyDisplayName(controlBindings[action]);
        }
    });
    // Update proximity indicator keys to match current bindings
    const talkKeyEl = document.querySelector('#dialogue-indicator .dialogue-indicator-key');
    const getKeyEl = document.querySelector('#task-indicator .dialogue-indicator-key');
    const openKeyEl = document.querySelector('#interact-indicator .dialogue-indicator-key');
    if (talkKeyEl) talkKeyEl.textContent = getKeyDisplayName(controlBindings.talk);
    if (getKeyEl) getKeyEl.textContent = getKeyDisplayName(controlBindings.get);
    if (openKeyEl) openKeyEl.textContent = getKeyDisplayName(controlBindings.open);
}
updateControlBindingsUI();

// Apply control bindings to movement keys
function applyControlBindings() {
    if (!camflip) {
        sa = controlBindings.up;
        wd = controlBindings.down;
        ds = controlBindings.left;
        aw = controlBindings.right;
    } else {
        aw = controlBindings.up;
        ds = controlBindings.down;
        wd = controlBindings.right;
        sa = controlBindings.left;
    }
    rebuildKeysObject();
}

// Rebuild keys object when bindings change
function rebuildKeysObject() {
    // Remove old movement + jump keys (keep arrows)
    for (const key in keys) {
        if (key !== 'ArrowUp' && key !== 'ArrowDown' && key !== 'ArrowLeft' && key !== 'ArrowRight') {
            delete keys[key];
        }
    }
    // Add current movement keys + jump key
    keys[aw] = false;
    keys[ds] = false;
    keys[wd] = false;
    keys[sa] = false;
    keys[controlBindings.jump] = false;
}

// Navigate to a pause menu page
function showPausePage(pageName) {
    pausePages.forEach(p => p.classList.remove('active'));
    const target = document.querySelector(`.pause-page[data-page="${pageName}"]`);
    if (target) target.classList.add('active');
}

// Open pause menu
function pauseGame() {
    if (gamePaused) return;
    gamePaused = true;
    resetAllKeys();
    playerVelocity.set(0, 0, 0);
    pageHistory.length = 0;
    showPausePage('pause');
    // Hide resume button if game hasn't started yet
    const resumeBtn = document.getElementById('btn-resume');
    if (resumeBtn) resumeBtn.style.display = gameStart ? '' : 'none';
    pauseOverlay.classList.remove('hidden');
}

// Close pause menu
function resumeGame() {
    if (!gamePaused) return;
    gamePaused = false;
    pageHistory.length = 0;
    pauseOverlay.classList.add('hidden');
    resetAllKeys();
}

// Navigate forward to a sub-page (push current to stack)
function navigateTo(fromPage, toPage) {
    pageHistory.push(fromPage);
    showPausePage(toPage);
}

// Go back in navigation stack
function navigateBack() {
    if (pageHistory.length > 0) {
        const prev = pageHistory.pop();
        showPausePage(prev);
    } else {
        resumeGame();
    }
}

// === Pause Menu Button Handlers ===
// Play menu click sound helper
function playMenuClick() {
    if (!soundManager.isMuted) playSound('click2SFX');
}

document.getElementById('btn-resume').addEventListener('click', () => { playMenuClick(); resumeGame(); });

document.getElementById('btn-restart').addEventListener('click', () => {
    playMenuClick();
    if (window.electronAPI?.reloadWindow) {
        window.electronAPI.reloadWindow();
    } else {
        window.location.reload();
    }
});

document.getElementById('btn-settings').addEventListener('click', () => { playMenuClick(); navigateTo('pause', 'settings'); });
document.getElementById('btn-about').addEventListener('click', () => { playMenuClick(); navigateTo('pause', 'about'); });

document.getElementById('btn-exit').addEventListener('click', () => {
    playMenuClick();
    if (window.electronAPI?.isElectron) {
        window.close();
    }
});

// Settings page
document.getElementById('btn-graphics').addEventListener('click', () => { playMenuClick(); navigateTo('settings', 'graphics'); });
document.getElementById('btn-controls').addEventListener('click', () => { playMenuClick(); navigateTo('settings', 'controls'); });

document.getElementById('btn-content-pack').addEventListener('click', async () => {
    playMenuClick();
    contentPackLoader.clearSavedPath();
    localStorage.setItem('forceContentPackSelection', 'true');
    window.location.reload();
});

// Back buttons
document.getElementById('btn-settings-back').addEventListener('click', () => { playMenuClick(); navigateBack(); });
document.getElementById('btn-graphics-back').addEventListener('click', () => { playMenuClick(); navigateBack(); });
document.getElementById('btn-controls-back').addEventListener('click', () => { playMenuClick(); navigateBack(); });
document.getElementById('btn-about-back').addEventListener('click', () => { playMenuClick(); navigateBack(); });

// Electron-only settings (DevTools)
if (window.electronAPI?.isElectron) {
    const electronSettings = document.getElementById('electron-settings');
    if (electronSettings) electronSettings.style.display = 'block';
    
    const devtoolsBtn = document.getElementById('devtools-btn');
    if (devtoolsBtn) {
        devtoolsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.electronAPI.toggleDevTools) {
                window.electronAPI.toggleDevTools();
            }
        });
    }
}

// === Sound toggles (SFX & Music separate) ===
sfxToggle.addEventListener('change', (e) => {
    e.stopPropagation();
    playMenuClick();
    if (e.target.checked) {
        soundManager.unmuteSfx();
    } else {
        soundManager.muteSfx();
    }
});
sfxToggle.addEventListener('click', (e) => e.stopPropagation());

musicToggle.addEventListener('change', (e) => {
    e.stopPropagation();
    playMenuClick();
    if (e.target.checked) {
        soundManager.unmuteMusic();
    } else {
        soundManager.muteMusic();
    }
});
musicToggle.addEventListener('click', (e) => e.stopPropagation());

// === Fullscreen toggle ===
fullscreenToggle.addEventListener('change', (e) => {
    e.stopPropagation();
    playMenuClick();
    if (e.target.checked) {
        document.documentElement.requestFullscreen().catch(() => {});
    } else {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
});
fullscreenToggle.addEventListener('click', (e) => e.stopPropagation());
// Sync toggle when user exits fullscreen via browser/F11/ESC
document.addEventListener('fullscreenchange', () => {
    fullscreenToggle.checked = !!document.fullscreenElement;
});

// === Graphics page handlers ===
pmFpsToggle.addEventListener('change', (e) => {
    playMenuClick();
    showFps = e.target.checked;
    if (showFps) {
        fpsElement.classList.remove('hidden');
    } else {
        fpsElement.classList.add('hidden');
    }
});

fpsLimitSelect.addEventListener('change', (e) => {
    const value = parseInt(e.target.value);
    if (value === 0) {
        targetFps = 0;
        fpsInterval = 0;
    } else {
        targetFps = value;
        fpsInterval = 1000 / value;
    }
});

// === Dark Mode toggle ===
let darkModeEnabled = false;
let lightThemeColors = null; // Store original theme colors
let darkThemeColors = null;  // Store dark mode colors from config

function applyDarkMode(enabled) {
    const root = document.documentElement;
    if (enabled && darkThemeColors) {
        // Apply dark mode colors
        if (darkThemeColors.accentColor) root.style.setProperty('--accent-color', darkThemeColors.accentColor);
        if (darkThemeColors.accentColorLight) root.style.setProperty('--accent-color-light', darkThemeColors.accentColorLight);
        if (darkThemeColors.accentColorDark) root.style.setProperty('--accent-color-dark', darkThemeColors.accentColorDark);
        if (darkThemeColors.bgDark) root.style.setProperty('--bg-dark', darkThemeColors.bgDark);
        if (darkThemeColors.bgDarker) root.style.setProperty('--bg-darker', darkThemeColors.bgDarker);
        if (darkThemeColors.textColor) root.style.setProperty('--text-color', darkThemeColors.textColor);
        document.body.classList.add('dark-mode');
    } else if (lightThemeColors) {
        // Restore light mode colors
        if (lightThemeColors.accentColor) root.style.setProperty('--accent-color', lightThemeColors.accentColor);
        if (lightThemeColors.accentColorLight) root.style.setProperty('--accent-color-light', lightThemeColors.accentColorLight);
        if (lightThemeColors.accentColorDark) root.style.setProperty('--accent-color-dark', lightThemeColors.accentColorDark);
        if (lightThemeColors.bgDark) root.style.setProperty('--bg-dark', lightThemeColors.bgDark);
        if (lightThemeColors.bgDarker) root.style.setProperty('--bg-darker', lightThemeColors.bgDarker);
        if (lightThemeColors.textColor) root.style.setProperty('--text-color', lightThemeColors.textColor);
        document.body.classList.remove('dark-mode');
    }
}

pmDarkMode.addEventListener('change', (e) => {
    playMenuClick();
    darkModeEnabled = e.target.checked;
    applyDarkMode(darkModeEnabled);
    localStorage.setItem('darkMode', darkModeEnabled ? 'true' : 'false');
});

// Dark mode will be restored after config loads (in initGame)

// Render Quality (pixel ratio ? separate from shadow)
let currentRenderQuality = 0.7;
renderQualitySelect.addEventListener('change', (e) => {
    currentRenderQuality = parseFloat(e.target.value);
    renderer.setPixelRatio(currentRenderQuality);
});

// Performance Mode
let performanceMode = false;
pmPerformanceMode.addEventListener('change', (e) => {
    playMenuClick();
    performanceMode = e.target.checked;
    if (performanceMode) {
        // Disable expensive features
        lightManager.disableAreaLights();
        if (dynamicLightSystem) dynamicLightSystem.dimLights(0.3);
        animationManager.setIdleAnimationsEnabled(false);
        renderer.setPixelRatio(0.5);
        renderQualitySelect.value = '0.5';
        currentRenderQuality = 0.5;
        shadowUpdateInterval = 10;
        RAYCAST_INTERVAL = 4;
        COLLISION_INTERVAL = 2;
        renderer.toneMappingExposure = 4.0;
        gsap.ticker.fps(30);
        shadowQualitySelect.value = 'low';
        shadowQualitySelect.dispatchEvent(new Event('change'));
    } else {
        // Re-enable features
        lightManager.enableAreaLights();
        if (dynamicLightSystem) dynamicLightSystem.restoreLights();
        animationManager.setIdleAnimationsEnabled(true);
        renderer.setPixelRatio(0.7);
        renderQualitySelect.value = '0.7';
        currentRenderQuality = 0.7;
        renderer.toneMappingExposure = 8.0;
        RAYCAST_INTERVAL = 2;
        COLLISION_INTERVAL = 1;
        gsap.ticker.fps(60);
        shadowQualitySelect.value = 'normal';
        shadowQualitySelect.dispatchEvent(new Event('change'));
    }
});

// Shadow quality settings
let currentShadowQuality = 'normal';

// Function to reset shadows to selective mode (not all objects)
function resetSelectiveShadows() {
    // Use generic patterns for character/pet detection (character_, pet_on_character_)
    const shadowCasters = ['character_', 'pet_on_character_', 'the_bike', 'bike', 
        'frog', 'crow', 'dove', 'duck', 'panda', 'grimace',
        'building', 'tree', 'lamp', 'bench', 'table', 'chair', 'wheel'];
    const noShadowObjects = ['ground', 'floor', 'road', 'grass', 'sky', 'water', 'decal', 
        'particle', 'light', 'helper', 'collider', 'trigger'];
    
    scene.traverse((obj) => {
        if (obj.isMesh) {
            const nameLower = obj.name.toLowerCase();
            const parentNameLower = obj.parent?.name?.toLowerCase() || '';
            
            // Check config-driven noShadow list
            const configNoShadow = Array.isArray(gameConfig?.noShadow) ? gameConfig.noShadow : [];
            const isConfigNoShadow = configNoShadow.some(name => {
                if (!name) return false;
                const n = String(name).toLowerCase();
                return nameLower === n || parentNameLower === n;
            });
            
            const shouldCastShadow = shadowCasters.some(s => 
                nameLower.includes(s.toLowerCase()) || parentNameLower.includes(s.toLowerCase())
            );
            const shouldNotCastShadow = noShadowObjects.some(s => 
                nameLower.includes(s) || parentNameLower.includes(s)
            ) || isConfigNoShadow;
            
            obj.castShadow = shouldCastShadow && !shouldNotCastShadow;
            obj.receiveShadow = !shouldNotCastShadow;
        }
    });
    
    // ENSURE ground NEVER receives shadows (even after quality changes)
    if (ground) ground.receiveShadow = false;
}

// Disable most shadows for low-end devices (only character casts shadow)
function disableMostShadows() {
    // Use generic pattern for character meshes (character_1, character_1_sit, etc.)
    const essentialShadowCasters = ['character_'];
    
    scene.traverse((obj) => {
        if (obj.isMesh) {
            const nameLower = obj.name.toLowerCase();
            const shouldCastShadow = essentialShadowCasters.some(s => nameLower.includes(s.toLowerCase()));
            obj.castShadow = shouldCastShadow;
            obj.receiveShadow = false;  // Disable shadow receiving for max perf
        }
    });
    
    if (ground) ground.receiveShadow = false;
}

// Shadow quality dropdown
shadowQualitySelect.addEventListener('change', (e) => {
    const quality = e.target.value;
    currentShadowQuality = quality;
    resetAllKeys(); // Stop movement when changing shadow quality
    
    // Dispose old shadow map first
    if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
    }
    
    switch (quality) {
        case 'low':
            // Low quality - for mobile/low-end devices
            renderer.shadowMap.type = THREE.BasicShadowMap;
            sun.shadow.mapSize.width = 256;  // Much smaller shadow map
            sun.shadow.mapSize.height = 256;
            sun.shadow.camera.left = -100;  // Tighter shadow frustum
            sun.shadow.camera.right = 100;
            sun.shadow.camera.top = 60;
            sun.shadow.camera.bottom = -60;
            sun.shadow.camera.near = 20;
            sun.shadow.camera.far = 250;
            sun.shadow.bias = -0.005;
            sun.shadow.normalBias = 0.04;
            sun.shadow.radius = 1;
            shadowUpdateInterval = 8;  // Update every 8 frames for max performance
            COLLISION_INTERVAL = 2;  // Skip collision frames on low-end
            RAYCAST_INTERVAL = 3;  // Raycast less often
            // Disable shadows on most objects for low-end
            disableMostShadows();
            break;
            
        case 'normal':
            // Normal quality - balanced performance
            renderer.shadowMap.type = THREE.BasicShadowMap;
            sun.shadow.mapSize.width = 1024;
            sun.shadow.mapSize.height = 1024;
            sun.shadow.camera.left = -150;
            sun.shadow.camera.right = 150;
            sun.shadow.camera.top = 80;
            sun.shadow.camera.bottom = -80;
            sun.shadow.camera.near = 10;
            sun.shadow.camera.far = 300;
            sun.shadow.bias = -0.001;
            sun.shadow.normalBias = 0.02;
            sun.shadow.radius = 1;
            shadowUpdateInterval = 3;  // Update every 3 frames
            // Reset shadows to selective mode
            resetSelectiveShadows();
            break;
            
        case 'high':
            // High quality - soft shadows
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            sun.shadow.mapSize.width = 2048;
            sun.shadow.mapSize.height = 2048;
            sun.shadow.camera.left = -150;
            sun.shadow.camera.right = 150;
            sun.shadow.camera.top = 80;
            sun.shadow.camera.bottom = -80;
            sun.shadow.camera.near = 10;
            sun.shadow.camera.far = 300;
            sun.shadow.bias = -0.0005;
            sun.shadow.normalBias = 0.01;
            sun.shadow.radius = 1.5;
            shadowUpdateInterval = 2;  // Update every 2 frames
            // Reset shadows to selective mode
            resetSelectiveShadows();
            break;
            
        case 'ultra':
            // Ultra quality - soft shadows with high blur for high-end desktops
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            sun.shadow.mapSize.width = 4096;
            sun.shadow.mapSize.height = 4096;
            sun.shadow.camera.left = -150;
            sun.shadow.camera.right = 150;
            sun.shadow.camera.top = 80;
            sun.shadow.camera.bottom = -80;
            sun.shadow.camera.near = 10;
            sun.shadow.camera.far = 300;
            sun.shadow.bias = -0.0002;
            sun.shadow.normalBias = 0.02;
            sun.shadow.radius = 4;  // Higher blur for soft shadow edges
            shadowUpdateInterval = 1;  // Update EVERY frame for smooth shadows
            // Enable shadows on ALL objects for Ultra quality (except ground and config noShadow)
            const configNoShadow = Array.isArray(gameConfig?.noShadow) ? gameConfig.noShadow : [];
            scene.traverse((obj) => {
                if (obj.isMesh) {
                    const nameLower = (obj.name || '').toLowerCase();
                    const parentNameLower = (obj.parent?.name || '').toLowerCase();
                    const isConfigNoShadow = configNoShadow.some(name => {
                        if (!name) return false;
                        const n = String(name).toLowerCase();
                        return nameLower === n || parentNameLower === n;
                    });
                    if (isConfigNoShadow) {
                        obj.castShadow = false;
                        obj.receiveShadow = false;
                    } else {
                        obj.castShadow = true;
                        obj.receiveShadow = true;
                    }
                }
            });
            // ALWAYS protect ground from receiving shadows
            if (ground) ground.receiveShadow = false;
            break;
    }
    
    // Update shadow camera projection
    sun.shadow.camera.updateProjectionMatrix();
    
    // Force shadow map recreation
    renderer.shadowMap.needsUpdate = true;
});
// === Key binding remapping ===
let listeningForKey = null; // The key-bind button currently waiting for input

document.querySelectorAll('.key-bind').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        // Clear any previous listener
        if (listeningForKey) {
            listeningForKey.classList.remove('listening');
            listeningForKey.textContent = controlBindings[listeningForKey.dataset.action].toUpperCase();
        }
        listeningForKey = btn;
        btn.classList.add('listening');
        btn.textContent = '...';
    });
});

// Listen for key press to rebind
document.addEventListener('keydown', function keyBindListener(e) {
    if (!listeningForKey) return;
    e.preventDefault();
    e.stopPropagation();
    
    const action = listeningForKey.dataset.action;
    const newKey = e.key.toLowerCase();
    
    // Don't allow Escape, F1 (pause menu), or special keys
    if (newKey === 'escape' || newKey === 'f1' || newKey === 'tab' || newKey === 'enter') {
        listeningForKey.classList.remove('listening');
        listeningForKey.textContent = getKeyDisplayName(controlBindings[action]);
        listeningForKey = null;
        return;
    }
    
    // Check for conflicts with other bindings
    const conflict = Object.entries(controlBindings).find(
        ([act, key]) => key === newKey && act !== action
    );
    if (conflict) {
        // Swap: give conflicting action our old key
        controlBindings[conflict[0]] = controlBindings[action];
    }
    
    controlBindings[action] = newKey;
    listeningForKey.classList.remove('listening');
    listeningForKey = null;
    
    // Save to localStorage
    localStorage.setItem('controlBindings', JSON.stringify(controlBindings));
    
    // Update all key-bind button text
    updateControlBindingsUI();
    
    // Apply new bindings to movement system
    applyControlBindings();
}, true);

// Reset keys when window loses focus (prevents stuck movement)
window.addEventListener('blur', resetAllKeys);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetAllKeys();
});

// Performance optimization variables
let shadowUpdateCounter = 0;
let shadowUpdateInterval = 3;  // Update shadows every N frames (adjusted by quality)
let lastAnimateTime = performance.now();
let deltaTime = 0.016;  // Default to ~60fps
const TARGET_DELTA = 1/60;  // Target 60fps delta for normalization

// Additional performance optimizations
let raycastCounter = 0;
let RAYCAST_INTERVAL = 2;  // Only raycast every N frames
let currentCursor = 'default';  // Cached cursor state to avoid redundant DOM writes
let collisionCounter = 0;
let COLLISION_INTERVAL = 1;  // Collision check interval (increase on low-end)
let isPlayerMoving = false;  // Track if player is actually moving
let debugLoggedOnce = false;  // For one-time debug output

// Object pooling for reusable vectors (avoid GC)
const _tempVec3 = new THREE.Vector3();
const _tempVec3_2 = new THREE.Vector3();

function animate() {
    requestAnimationFrame(animate);
    
    // FPS limiting
    if (targetFps > 0) {
        const now = performance.now();
        const elapsed = now - lastFrameTime;
        if (elapsed < fpsInterval) {
            return;  // Skip this frame
        }
        lastFrameTime = now - (elapsed % fpsInterval);
    }

    // FPS calculation (only when enabled)
    if (showFps) {
        frameCount++;
        const now = performance.now();
        if (now - lastFpsUpdate >= 1000) {
            const fps = Math.round(frameCount * 1000 / (now - lastFpsUpdate));
            if (fpsElement) fpsElement.textContent = `FPS: ${fps}`;
            frameCount = 0;
            lastFpsUpdate = now;
        }
    }

    // Calculate delta time for frame-rate independent movement
    const currentTime = performance.now();
    deltaTime = Math.min((currentTime - lastAnimateTime) / 1000, 0.05);
    lastAnimateTime = currentTime;

    // When paused, still render scene but skip game logic
    if (gamePaused) {
        renderer.render(scene, camera);
        return;
    }

    // Update GLB animation mixers (for main_animated_x looping animations)
    for (let i = 0; i < glbAnimationMixers.length; i++) {
        glbAnimationMixers[i].update(deltaTime);
    }

    // Update shadows only every N frames (interval depends on quality setting)
    shadowUpdateCounter++;
    if (shadowUpdateCounter >= shadowUpdateInterval) {
        renderer.shadowMap.needsUpdate = true;
        shadowUpdateCounter = 0;
    }

    // Sync game state with gameLogic (using generic collectible system)
    gameLogic.syncState({
      characteronbike,
      currentBuildingId, // Generic building state
      isInMain: isInMain(),
      camflip
      // Collectibles are now tracked in gameLogic.collectedItems
    });
    
    // One-time check at start for model loading validation
    if (!debugLoggedOnce && modelLoaded) {
        debugLoggedOnce = true;
    }

    // Track if player is moving for optimized updates
    const prevPos = _tempVec3.copy(character.instance ? character.instance.position : _tempVec3);
    
    handleMovement(); 
    
    // Only run collision detection when moving (major perf gain)
    collisionCounter++;
    if (collisionCounter >= COLLISION_INTERVAL || isPlayerMoving) {
        updatePlayer();
        collisionCounter = 0;
    }
    
    // Check if player actually moved
    if (character.instance) {
        isPlayerMoving = !prevPos.equals(character.instance.position);
        
        // Update dynamic systems with player position (only every 5 frames for performance)
        if (isPlayerMoving && shadowUpdateCounter % 5 === 0) {
            // Update trigger system
            if (triggerSystem) {
                triggerSystem.update(character.instance.position, deltaTime);
            }
            
            // Update building system (enter/exit detection)
            if (buildingSystem) {
                buildingSystem.update(character.instance.position, deltaTime);
            }
            
            // Update interactive system (proximity detection)
            if (interactiveSystem) {
                interactiveSystem.update(character.instance.position);
            }
            
            // Update pet system (following behavior)
            if (petSystem) {
                petSystem.update(character.instance.position, deltaTime);
            }
        }
        
        // Consolidated proximity check (dialogue + task + interact in 1 traverse)
        dialogueProximityCounter++;
        if (dialogueProximityCounter >= 15) {
            dialogueProximityCounter = 0;
            updateAllProximities(character.instance.position);
        }
    }
    
    // Only check secrets occasionally (not every frame)
    if (shadowUpdateCounter === 0) {
        gameLogic.checkSecretFound();
        const gameState = gameLogic.getState();
        if (gameState.secretfound) secretfound = true;
    }
    
    // Camera follow - delegate to CameraController (skip during cinematic)
    if(character.instance && !cinematicActive) {
        cameraController.followCharacter(character.instance.position);
    }

    // Periodic raycasting for click-target detection & cursor update
    // (runs every RAYCAST_INTERVAL frames regardless of mouse movement,
    //  so cursor reverts when character walks away from a clickable model)
    raycastCounter++;
    if (raycastCounter >= RAYCAST_INTERVAL) {
        raycastCounter = 0;
        raycaster.setFromCamera(pointer, camera);
        const intersects = raycaster.intersectObjects(intersectObjects, false);
        if (intersects.length > 0) {
            if (currentCursor !== 'pointer') {
                canvas.classList.add('pointer-cursor');
                currentCursor = 'pointer';
            }
            if (intersects[0].object.userData.clickName) {
                intersectObject = intersects[0].object.userData.clickName;
            } 
            else if (intersects[0].object.parent) {
                intersectObject = intersects[0].object.parent.name;
            }
            else {
                intersectObject = intersects[0].object.name;
            }
        } else {
            if (currentCursor !== 'pointer') {
                // already default, skip
            } else {
                canvas.classList.remove('pointer-cursor');
                currentCursor = 'default';
            }
            intersectObject = "";
        }
    }

    // Auto-detect slow devices and enable performance mode
    if (!autoDetectDone) autoDetectPerformance();

    renderer.render(scene, camera);
}

// Auto-detect slow device and suggest performance mode
let fpsHistory = [];
let autoDetectDone = false;
function autoDetectPerformance() {
    if (autoDetectDone || !gameStart) return;
    
    // Collect FPS samples for first 5 seconds of gameplay
    if (fpsHistory.length < 300) {  // ~5 seconds at 60fps
        const currentFps = 1000 / (deltaTime * 1000);
        if (currentFps > 0 && currentFps < 200) {  // Reasonable range
            fpsHistory.push(currentFps);
        }
    } else if (!autoDetectDone) {
        autoDetectDone = true;
        const avgFps = fpsHistory.reduce((a, b) => a + b, 0) / fpsHistory.length;
        
        // If average FPS < 30, auto-enable performance mode
        if (avgFps < 30 && !performanceMode) {
            performanceModeToggle.checked = true;
            performanceModeToggle.dispatchEvent(new Event('change'));
            
            // Also switch to Low shadow quality
            shadowQualitySelect.value = 'low';
            shadowQualitySelect.dispatchEvent(new Event('change'));
        }
        fpsHistory = [];  // Clear memory
    }
}

// Content Pack Selection UI
function setupContentPackUI() {
    const selectBtn = document.getElementById('selectContentPackBtn');
    const errorDiv = document.getElementById('contentPackError');
    const errorText = document.getElementById('contentPackErrorText');
    const statusDiv = document.getElementById('contentPackStatus');
    const packName = document.getElementById('contentPackName');
    const packVersion = document.getElementById('contentPackVersion');
    
    selectBtn.addEventListener('click', async () => {
        try {
            // Hide previous errors
            errorDiv.classList.add('hidden');
            statusDiv.classList.add('hidden');
            
            // Open folder picker
            const folderPath = await contentPackLoader.selectContentPack();
            
            if (!folderPath) {
                return; // User cancelled
            }
            
            selectBtn.textContent = '? Loading...';
            selectBtn.disabled = true;
            
            // Try to load the content pack
            const config = await contentPackLoader.load(folderPath);
            
            if (config) {
                // Show success
                statusDiv.classList.remove('hidden');
                packName.textContent = config.game?.name || 'Content Pack';
                packVersion.textContent = `v${config.game?.version || '1.0.0'}`;
                
                // Initialize the game with the loaded content pack
                initGame();
                
                // Wait a moment then proceed to login screen
                setTimeout(() => {
                    hideContentPackScreen();
                    showLoginScreen();
                }, 1000);
            } else {
                throw new Error('Invalid content pack - missing config.json or required fields');
            }
        } catch (error) {
            console.error('[ContentPack] Selection error:', error);
            errorDiv.classList.remove('hidden');
            errorText.textContent = error.message || 'Failed to load content pack';
            selectBtn.textContent = '?? Select Content Pack Folder';
            selectBtn.disabled = false;
        }
    });
}

function hideContentPackScreen() {
    const screen = document.getElementById('contentPackScreen');
    if (screen) {
        screen.classList.add('hidden');
    }
}

function showContentPackScreen() {
    const screen = document.getElementById('contentPackScreen');
    if (screen) {
        screen.classList.remove('hidden');
    }
}

// Initialize dynamic trigger and light systems from model
function initDynamicSystems(glbScene) {
    const config = contentPackLoader.getFullConfig();
    
    // Initialize TriggerSystem
    triggerSystem = new TriggerSystem(scene, config);
    triggerSystem.setCallbacks({
        onCameraFlip: () => cameraFlip(),
        onCameraFlip2: () => cameraFlip2(),
        onPlaySound: (id) => playSound(id),
        onStopSound: (id) => stopSound(id),
        onShowSubtitle: (id) => showSubtitle(id),
        onHideSubtitle: () => hideSubtitle(),
        onStartMusic: (id) => {
            playSound(id);
        },
        onStopMusic: () => {
            // Stop all location music (generic approach)
            const soundsConfig = config?.sounds || {};
            for (const soundId of Object.keys(soundsConfig)) {
                if (soundId.startsWith('music_') || soundId.includes('music')) {
                    stopSound(soundId);
                }
            }
        },
        onTeleport: (dest) => {
            if (character.instance && dest) {
                character.instance.position.set(dest.x, dest.y, dest.z);
                playerCollider.start.set(dest.x, dest.y + CAPSULE_RADIUS, dest.z);
                playerCollider.end.set(dest.x, dest.y + CAPSULE_HEIGHT, dest.z);
            }
        },
        onShowModal: (modalId) => {
            if (uiManager) uiManager.showModal(modalId);
        },
        onCustomAction: (name, config) => {
        }
    });
    triggerSystem.scanForTriggers(glbScene);
    
    // Initialize DynamicLightSystem
    dynamicLightSystem = new DynamicLightSystem(scene, config);
    dynamicLightSystem.scanForLights(glbScene);
    
    // Initialize SceneManager for building model switching
    sceneManager = new SceneManager(scene, config);
    sceneManager.setContentPackPath(contentPackLoader.basePath || '');
    sceneManager.mainModel = { scene: glbScene }; // Store reference to main model
    sceneManager.setCallbacks({
        onModelLoaded: (id, glb) => {
            // Re-initialize dynamic systems for the new model
            if (id !== 'main') {
                initBuildingDynamicSystems(glb.scene, id);
            }
        },
        onModelUnloaded: (id) => {
        }
    });
    
    // Initialize BuildingSystem for enter_building_* and exit_building_* objects
    buildingSystem = new BuildingSystem(scene, config);
    buildingSystem.setSceneManager(sceneManager); // Connect to SceneManager for model switching
    buildingSystem.setCallbacks({
        onEnterBuilding: (building) => {
        },
        onExitBuilding: (building) => {
        },
        onBuildingLoaded: (building, glb) => {
            // Initialize systems for the building model
            initBuildingDynamicSystems(glb.scene, building.id);
        },
        onMainLoaded: (glb) => {
        },
        onPlaySound: (id) => playSound(id),
        onStartMusic: (id) => playSound(id),
        onStopMusic: () => {
            // Stop all music (generic)
            const soundsConfig = config?.sounds || {};
            for (const soundId of Object.keys(soundsConfig)) {
                if (soundId.startsWith('music_') || soundId.includes('music')) {
                    stopSound(soundId);
                }
            }
        },
        onShowSubtitle: (text) => showSubtitle(text),
        onHideSubtitle: () => hideSubtitle(),
        onCameraFlip: () => cameraFlip(),
        onCameraFlip2: () => cameraFlip2(),
        onTeleport: (dest) => {
            if (character.instance && dest) {
                character.instance.position.set(dest.x, dest.y, dest.z);
                playerCollider.start.set(dest.x, dest.y + CAPSULE_RADIUS, dest.z);
                playerCollider.end.set(dest.x, dest.y + CAPSULE_HEIGHT, dest.z);
            }
        },
        onShowLoading: () => {
            // Show loading indicator
            const loadingScreen = document.getElementById('loading-screen');
            if (loadingScreen) loadingScreen.style.display = 'flex';
        },
        onHideLoading: () => {
            // Hide loading indicator
            const loadingScreen = document.getElementById('loading-screen');
            if (loadingScreen) loadingScreen.style.display = 'none';
        }
    });
    buildingSystem.scanForBuildings(glbScene);
    
    // Initialize InteractiveSystem for int_* objects
    interactiveSystem = new InteractiveSystem(scene, config);
    interactiveSystem.setCallbacks({
        onShowNote: (noteId) => showModal(noteId),
        onShowPhone: (phoneId) => showPhone(phoneId),
        onPlayTape: (tapeId) => {
            // Handle tape playback
            const tapeConfig = config?.tapes?.[tapeId];
            if (tapeConfig) {
                playSound('tapeSFX');
                setTimeout(() => {
                    if (tapeConfig.voiceover) playSound(tapeConfig.voiceover);
                    if (tapeConfig.subtitle) showSubtitle(tapeConfig.subtitle);
                }, 1000);
            }
        },
        onCollectSecret: (secretId) => {
            // Handle secret collection
            playSound('magicSFX');
        },
        onToggleSwitch: (switchId, state) => {
            playSound('clickSFX');
        },
        onRingBell: (bellId) => {
            playSound('bellSFX');
        },
        onInteract: (objectId, objConfig) => {
        },
        onPlaySound: (id) => playSound(id),
        onShowSubtitle: (text) => showSubtitle(text),
        onHideSubtitle: () => hideSubtitle(),
        onShowModal: (modalId) => showModal(modalId),
        onCustomAction: (action, cfg) => {
        }
    });
    interactiveSystem.scanForInteractives(glbScene);
    
    // Initialize PetSystem for pet_* and animal_* objects
    petSystem = new PetSystem(scene, config);
    petSystem.setCallbacks({
        onPetInteract: (petId, pet) => {
        },
        onPetFollow: (petId, pet) => {
        },
        onPetStopFollow: (petId, pet) => {
        },
        onPlaySound: (id) => playSound(id),
        onShowSubtitle: (text) => {
            showSubtitle(text);
            setTimeout(() => hideSubtitle(), 2000);
        }
    });
    petSystem.scanForPets(glbScene);
    
}

// Initialize dynamic systems for a building model (called when entering a building)
function initBuildingDynamicSystems(glbScene, buildingId) {
    const config = contentPackLoader.getFullConfig();
    
    
    // Clear existing interactive objects and pets (they're in the main model)
    if (interactiveSystem) {
        interactiveSystem.clear();
    }
    
    // Scan the building model for interactive objects
    if (interactiveSystem) {
        interactiveSystem.scanForInteractives(glbScene);
    }
    
    // Scan for pets in the building
    if (petSystem) {
        petSystem.pets.clear();
        petSystem.scanForPets(glbScene);
    }
    
    // Scan for triggers in the building
    if (triggerSystem) {
        triggerSystem.triggers.clear();
        triggerSystem.scanForTriggers(glbScene);
    }
    
    // Scan for lights in the building
    if (dynamicLightSystem) {
        // Keep existing lights, just add new ones from building
        dynamicLightSystem.scanForLights(glbScene);
    }
    
    // Scan for exits in the building
    if (buildingSystem) {
        buildingSystem.scanBuildingForExits(glbScene, buildingId);
    }
}

// Restore main area dynamic systems (called when exiting a building)
function restoreMainDynamicSystems() {
    const config = contentPackLoader.getFullConfig();
    const mainScene = sceneManager?.mainModel?.scene;
    
    if (!mainScene) {
        return;
    }
    
    
    // Re-scan main model for all dynamic objects
    if (interactiveSystem) {
        interactiveSystem.clear();
        interactiveSystem.scanForInteractives(mainScene);
    }
    
    if (petSystem) {
        petSystem.pets.clear();
        petSystem.scanForPets(mainScene);
    }
    
    if (triggerSystem) {
        triggerSystem.triggers.clear();
        triggerSystem.scanForTriggers(mainScene);
    }
    
    // Building exits should be cleared when returning to main area
    if (buildingSystem) {
        buildingSystem.clearExits();
        buildingSystem.scanForBuildings(mainScene);
    }
}

// Apply theme colors from config to CSS variables
function applyThemeFromConfig(config) {
    const theme = config?.theme;
    const darkMode = config?.darkMode;
    
    // Store light theme colors (from config or defaults)
    lightThemeColors = {
        accentColor: theme?.accentColor || '#c7b7a7',
        accentColorLight: theme?.accentColorLight || '#d4c8ba',
        accentColorDark: theme?.accentColorDark || '#a89888',
        bgDark: theme?.bgDark || '#2c2c36',
        bgDarker: theme?.bgDarker || '#1a1a22',
        textColor: theme?.textColor || '#e0d6cc'
    };
    
    // Store dark theme colors (from config darkMode section or generate darker versions)
    darkThemeColors = darkMode ? {
        accentColor: darkMode.accentColor || '#888899',
        accentColorLight: darkMode.accentColorLight || '#9999aa',
        accentColorDark: darkMode.accentColorDark || '#666677',
        bgDark: darkMode.bgDark || '#121218',
        bgDarker: darkMode.bgDarker || '#0a0a0e',
        textColor: darkMode.textColor || '#c0c0cc'
    } : {
        // Default dark mode colors if not configured
        accentColor: '#888899',
        accentColorLight: '#9999aa',
        accentColorDark: '#666677',
        bgDark: '#121218',
        bgDarker: '#0a0a0e',
        textColor: '#c0c0cc'
    };
    
    const root = document.documentElement;
    
    // Apply light theme by default
    if (lightThemeColors.accentColor) root.style.setProperty('--accent-color', lightThemeColors.accentColor);
    if (lightThemeColors.accentColorLight) root.style.setProperty('--accent-color-light', lightThemeColors.accentColorLight);
    if (lightThemeColors.accentColorDark) root.style.setProperty('--accent-color-dark', lightThemeColors.accentColorDark);
    if (lightThemeColors.bgDark) root.style.setProperty('--bg-dark', lightThemeColors.bgDark);
    if (lightThemeColors.bgDarker) root.style.setProperty('--bg-darker', lightThemeColors.bgDarker);
    if (lightThemeColors.textColor) root.style.setProperty('--text-color', lightThemeColors.textColor);
    
    
    // Restore dark mode state from localStorage after colors are loaded
    const savedDarkMode = localStorage.getItem('darkMode');
    if (savedDarkMode === 'true') {
        darkModeEnabled = true;
        pmDarkMode.checked = true;
        applyDarkMode(true);
    }
}

// Populate About page content from config or use default
function populateAboutContent(config) {
    const aboutEl = document.getElementById('about-content');
    if (!aboutEl) return;
    
    const gameInfo = config?.game || {};
    const aboutConfig = config?.about;
    
    // If about is configured in config, use it
    if (aboutConfig && aboutConfig.content) {
        aboutEl.innerHTML = aboutConfig.content.map(line => 
            `<p class="about-text">${line}</p>`
        ).join('');
        return;
    }
    
    // Default about content
    const gameName = gameInfo.name || 'Memory City';
    const gameVersion = gameInfo.version || '1.0.0';
    const defaultAbout = [
        `<strong>${gameName}</strong>`,
        `Version: ${gameVersion}`,
        '',
        ' A 3D memory game made.',
        '',
        ' Built with:',
        ' Three.js (3D rendering)',
        ' GSAP (animations)',
        ' Howler.js (audio)',
        '',
        ' Music & Sound:',
        ' Background music and ambient sounds',
        ' Sound effects for interactions',
        '',
        ' Made by: <strong>zen</strong>',
        '',
        ' Thank you for playing!'
    ];
    
    aboutEl.innerHTML = defaultAbout.map(line => 
        `<p class="about-text">${line || '&nbsp;'}</p>`
    ).join('');
}

// Initialize game after content pack is loaded
async function initGame() {
    // Get config from content pack loader
    gameConfig = contentPackLoader.config;
    
    if (!gameConfig) {
        console.error('[Game] No config loaded');
        showContentPackScreen();
        return;
    }
    
    // Apply theme colors from config
    applyThemeFromConfig(gameConfig);
    
    // Populate About page from config or default
    populateAboutContent(gameConfig);
    
    // Initialize building configs from gameConfig
    initBuildingConfigs();
    
    // Initialize UI manager with content pack
    uiManager = new UIManager(soundManager, contentPackLoader);

    // Initialize dialogue manager
    dialogueManager = new DialogueManager(soundManager, contentPackLoader);
    dialogueManager.init();

    // Initialize task manager
    taskManager = new TaskManager(soundManager, contentPackLoader);
    taskManager.init();
    taskManager.loadTasksFromConfig(gameConfig);
    window.taskManager = taskManager; // Expose for DialogueManager choice filtering

    // Register dialogue action handler
    window.dialogueAction = function(action) {
        if (action && action.startsWith('showTask:') && taskManager) {
            const taskId = action.split(':')[1];
            taskManager.open(taskId);
        }
    };

    // Handle task completion action (subtitle + any reward logic)
    window.taskCompleteAction = function(onComplete) {
        // Show subtitle on task completion
        const subtitle = document.querySelector('.subtitle');
        if (subtitle) {
            subtitle.textContent = onComplete || 'Task Complete!';
            subtitle.classList.remove('hidden');
            subtitle.classList.add('show');
            setTimeout(() => {
                subtitle.classList.remove('show');
                setTimeout(() => subtitle.classList.add('hidden'), 500);
            }, 3000);
        }
        // Play completion trigger animation (e.g. open chest)
        if (taskManager && taskManager.currentTurnedInTaskId) {
            const task = taskManager.tasks[taskManager.currentTurnedInTaskId];
            if (task && task.completionTrigger) {
                const ct = task.completionTrigger;
                if (ct.triggerAnimation) {
                    executeAnimation(ct.trigger || ct.model || ct.mesh, ct.triggerAnimation, ct);
                }
                if (!soundManager.isMuted) playSound('collectSFX');
            }
        }
    };

    // Override dialogue response dynamically when task is complete
    window.getDialogueOverride = function(choice) {
        if (choice.action && choice.action.startsWith('showTask:') && taskManager) {
            const taskId = choice.action.split(':')[1];
            if (taskManager.isTaskTurnedIn(taskId)) {
                const task = taskManager.tasks[taskId];
                return task && task.completionResponse ? task.completionResponse : null;
            }
        }
        return null;
    };
    
    // Update page elements from config
    document.title = gameConfig.game?.title || 'Memory City';
    
    // Update login title
    const loginTitle = document.getElementById('login-title');
    if (loginTitle) {
        loginTitle.textContent = `Welcome to ${gameConfig.game?.name || 'Memory City'}`;
    }
    
    // Update game title image from content pack (gametitle.webp)
    const titleImg = document.querySelector('.title-image');
    if (titleImg && contentPackLoader) {
        const gameTitlePath = contentPackLoader.getAssetPath('media/gametitle.webp');
        // Try to load from content pack, fall back to default
        const testImg = new Image();
        testImg.onload = () => {
            titleImg.src = gameTitlePath;
            titleImg.alt = gameConfig.game?.name || 'Game Title';
        };
        testImg.onerror = () => {
        };
        testImg.src = gameTitlePath;
    }
    
    // Update What's New panel from config
    populateWhatsNew(gameConfig);
    
    // Initialize sound manager with content pack config
    soundManager.init();
    if (contentPackLoader.contentPath) {
      soundManager.setContentPackPath(contentPackLoader.contentPath);
    } else {
      // Embedded config - extract base path from model paths
      // e.g., "contentpacks/franzencity_pack/models/main.glb" -> "contentpacks/franzencity_pack"
      const mainPath = gameConfig.models?.main;
      if (mainPath && mainPath.includes('/')) {
        const parts = mainPath.split('/');
        if (parts.length >= 3) {
          const basePath = parts.slice(0, -2).join('/'); // Remove "models/main.glb"
          soundManager.setEmbeddedBasePath(basePath);
        }
      }
    }
    if (gameConfig.sounds) {
      soundManager.loadSoundConfig(gameConfig.sounds);
      // Log the resolved paths for debugging
      for (const [key] of Object.entries(gameConfig.sounds)) {
        const id = key + 'SFX';
      }
    }
    
    // Register wave sound settings from config (loopDelay, volume)
    if (gameConfig.gameSettings?.waveSound) {
      soundManager.registerGameSoundSettings('waveSFX', gameConfig.gameSettings.waveSound);
    }

    // Preload essential game sounds to avoid first-play stutter
    soundManager.preloadGroup('essential');
    
    // Load location sounds configuration (config-driven)
    if (gameConfig.locationSounds) {
      soundManager.setLocationSoundsConfig(gameConfig.locationSounds);
    }
    
    // Load the 3D main model from content pack
    loadMainModel();
    
}

// Populate What's New panel from config
function populateWhatsNew(config) {
    const header = document.getElementById('whats-new-header');
    const content = document.getElementById('whats-new-content');
    
    if (!header || !content || !config?.whatsNew) return;
    
    // Set header
    header.textContent = `What's New in ${config.game?.name || 'Memory City'} v${config.game?.version || '1.0.0'}`;
    
    // Build content HTML
    let html = '';
    for (const section of config.whatsNew) {
        html += `<div class="whats-new-version">${section.version}</div>`;
        for (const item of section.items) {
            html += `<div class="whats-new-item">${item}</div>`;
        }
    }
    
    content.innerHTML = html;
}

// Check for existing content pack or show selection screen
async function startApp() {
    const loadingScreen = document.getElementById('loadingScreen');
    const enterButton = document.querySelector('.enter-button');
    const contentPackScreen = document.getElementById('contentPackScreen');
    
    // Make sure loading screen is visible and content pack is hidden initially
    if (loadingScreen) loadingScreen.classList.remove('hidden');
    if (contentPackScreen) contentPackScreen.classList.add('hidden');
    
    // Check if user wants to force selection (from Change Content Pack button)
    const forceSelection = localStorage.getItem('forceContentPackSelection');
    if (forceSelection) {
        localStorage.removeItem('forceContentPackSelection');
        loadingScreen.classList.add('hidden');
        showContentPackScreen();
        setupContentPackUI();
        return;
    }
    
    // First, try to load embedded config (in current folder)
    const embeddedConfig = await contentPackLoader.loadEmbedded();
    
    if (embeddedConfig) {
        // Embedded config found, start loading the game
        initGame();
        
        // enterButton click takes user to login after loading completes
        enterButton.addEventListener('click', () => {
            playSound("collectSFX");
            // Hide loading screen instantly to avoid flash/cut
            loadingScreen.style.display = 'none';
            loadingScreen.remove();
            showLoginScreen();
        }, { once: true });
        return;
    }
    
    // Check if we have a saved external content pack
    const savedPath = contentPackLoader.getSavedPath();
    
    if (savedPath) {
        // Try to load the saved content pack
        const config = await contentPackLoader.load(savedPath);
        
        if (config) {
            // Content pack loaded successfully, start loading the game
            initGame();
            
            // enterButton click takes user to login after loading completes
            enterButton.addEventListener('click', () => {
                playSound("collectSFX");
                // Hide loading screen instantly to avoid flash/cut
                loadingScreen.style.display = 'none';
                loadingScreen.remove();
                showLoginScreen();
            }, { once: true });
            return;
        }
    }
    
    // No config found - hide loading screen and show selection screen
    loadingScreen.classList.add('hidden');
    showContentPackScreen();
    setupContentPackUI();
}

// Start the app
startApp();
