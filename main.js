import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Octree } from "three/addons/math/Octree.js";
import { Capsule } from "three/addons/math/Capsule.js";
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RectAreaLightHelper } from 'three/addons/helpers/RectAreaLightHelper.js';

// Import modular components
import { soundManager as importedSoundManager, sounds as importedSounds } from './js/SoundManager.js';
import { UIManager } from './js/UIManager.js';
import { AnimationManager } from './js/AnimationManager.js';
import { LightManager } from './js/LightManager.js';
import { InputManager } from './js/InputManager.js';
import { GameLogic } from './js/GameLogic.js';
import { CameraController } from './js/CameraController.js';
import { PlayerMovement } from './js/PlayerMovement.js';
import { BikePhysics } from './js/BikePhysics.js';

// Use imported sound manager
const soundManager = importedSoundManager;
const sounds = importedSounds;

// Initialize UI manager (animationManager will be initialized after scene is created)
const uiManager = new UIManager(soundManager);
let animationManager = null; // Will be initialized after scene is created
const lightManager = new LightManager(THREE);
const inputManager = new InputManager();
const gameLogic = new GameLogic(THREE);
const cameraController = new CameraController(THREE);
const playerMovement = new PlayerMovement(THREE);
const bikePhysics = new BikePhysics(THREE);

// Global variables
let isEfren = false;
let isFrancine = false;
let isGuest = false;
let gameStart = false;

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
    const keys = cameraController.getKeyMappings();
    camflip = state.camflip;
    cx = state.cx; cy = state.cy; cz = state.cz;
    aw = keys.aw; ds = keys.ds; wd = keys.wd; sa = keys.sa;
}
function cameraFlip2() {
    cameraController.cameraFlip2();
    // Sync local vars from controller
    const state = cameraController.getState();
    const keys = cameraController.getKeyMappings();
    camflip = state.camflip;
    cx = state.cx; cy = state.cy; cz = state.cz;
    aw = keys.aw; ds = keys.ds; wd = keys.wd; sa = keys.sa;
}
let playerVelocity = new THREE.Vector3(0, 0, 0);
let playerOnFloor = false;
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
    depth: true
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 0.7));
renderer.shadowMap.type = THREE.BasicShadowMap;  // Faster than PCFSoftShadowMap
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;  // Manual shadow update for performance
renderer.toneMapping = THREE.ReinhardToneMapping;
renderer.toneMappingExposure = 8.0;
renderer.info.autoReset = false;  // Manual reset for debugging

// Initialize GameLogic with scene objects
gameLogic.init(scene, camera, character, playerCollider, colliderOctree);
gameLogic.setCallbacks({
  onCameraFlip: () => cameraFlip(),
  onCameraFlip2: () => cameraFlip2(),
  onGOcity: () => GOcity(),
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

// Initialize PlayerMovement
playerMovement.init(scene, character, playerCollider, colliderOctree);
playerMovement.setCallbacks({
  onCameraFlip: () => cameraFlip(),
  onCameraFlip2: () => cameraFlip2(),
  onGOcity: () => GOcity(),
  onAddSqueezeAnimation: () => addSqueezeAnimation(),
  onPlaySound: (id) => playSound(id),
  soundManager: soundManager
});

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
    // Show subtitle after closing What's New
    showSubtitle("subtitle_city");
    setTimeout(() => {
        hideSubtitle();
    }, 3000);
    if (!soundManager.isMuted) {
        playSound("magicSFX");
    }
}

whatsNewCloseBtn.addEventListener('click', hideWhatsNew);
whatsNewOverlay.addEventListener('click', hideWhatsNew);

let intersectObjects = [];
let intersectObject = "";
const intersectNames = [
    "note",
    "Phone_one", 
    "Phone_two",
    "dove",
    "mixue",
    "exit_mixue",
    "bell",
    "register",
    "tape",
    "secret_icecream",
    "switch_one",
    "speaker",
    "enter_mixue",
    "enter_chatime",
    "enter_mcdo",
    "enter_compark",
    "frog",
    "pet",
    "bin",
    "garage",
    "secret_apple",
    "ball",
    "bike",
    "panda",
    "note_two",
    "Phone_three", 
    "crow",
    "exit_chatime",
    "bell2",
    "register2",
    "tape_two",
    "secret_milktea",
    "switch_two",
    "speaker2",
    "flowers",
    "exit_mcdo",
    "note_three",
    "Phone_four",
    "tape_three",
    "secret_burger",
    "switch_three",
    "speaker3",
    "grimace",
    "duck",
];
const lightObjects = [
  "light1",
  "light2",
  "light3",
];
const lightObjects2 = [
  "light4",
  "light5",
];
const lightObjects3 = [
  "light6",
  "light7",
];

// Pass light objects to LightManager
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
enterButton.addEventListener("click", () => {
  gsap.to(loadingScreen, {
    opacity: 0,
    duration: 0,
    onComplete: () => {
      loadingScreen.remove();
        playSound("collectSFX");
      showLoginScreen();
    },
  });
});
function showLoginScreen() {
  const loginScreen = document.getElementById("loginScreen");
  loginScreen.classList.remove("hidden");
  document.getElementById("loginButton").addEventListener("click", handleLogin);
  document.getElementById("guestButton").addEventListener("click", handleGuestLogin);
}
function handleLogin() {
  const username = document.getElementById("name").value.toLowerCase();
  const password = document.getElementById("password").value;
  const loginMessage = document.getElementById("loginMessage");
  if (username === "efren" && password === "zen28") {
    isEfren = true;
    isFrancine = false;
    isGuest = false;
    loginSuccess();
  } 
  else if (username === "francine" && password === "shin09") {
    isEfren = false;
    isFrancine = true;
    isGuest = false;
    loginSuccess();
  } 
  else {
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
  
  camera.position.set(
    character.instance.position.x,
    character.instance.position.y + 80,
    character.instance.position.z
  );
  camera.lookAt(character.instance.position);
  camera.zoom = 1.0;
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
    
    // Show What's New popup
    showWhatsNew();
  });
}
function handleGuestLogin() {
  isEfren = false;
  isFrancine = false;
  isGuest = true;
  loginSuccess();
}
function loginSuccess() {
    playSound("collectSFX");
    startCameraTransition();
    setTimeout(() => {
    playSound("windSFX");
    }, 1000);
    const loginScreen = document.getElementById("loginScreen");
    const loginButton = document.getElementById("loginButton");
    const guestButton = document.getElementById("guestButton");
    loginButton.removeEventListener("click", handleLogin);
    guestButton.removeEventListener("click", handleGuestLogin);
    gsap.to(loginScreen, {
        opacity: 0,
        duration: 0.3,
        onComplete: () => {
            loginScreen.classList.add("hidden");
            loginScreen.remove();
            if (!soundManager.isMuted) {
                playSound("ambientSFX", { loop: true });
            }
            turnOffMixueLights();
            turnOffChatimeLights();
            turnOffMcdoLights();
            turnOffCityLights();
        }
    });
}
const loader = new GLTFLoader(manager);
let characterNormalMesh = null;
let characterSitMesh = null;
let characterDanceMesh = null;
let thebikemesh = null;
loader.load('franzencity(optimize).glb',
    function (glb) {
        scene.add(glb.scene);
        glb.scene.traverse((child) => {
            if (child.name === "pet_on_character") {
      petOnCharacter = child;
      petOnCharacter.visible = false;
    }
    if (child.name === "pet_on_character_sit") {
      petOnCharacterSit = child;
      petOnCharacterSit.visible = false;
    }
    if (child.name === "pet_on_character_bike") {
      petOnCharacterBike = child;
      petOnCharacterBike.visible = false;
    }
        if (child.name === "Character_bike") {
      CharacterOnBike = child;
      CharacterOnBike.visible = false;
    }
    if (child.name === "pet_on_character_dance") {
      petOnCharacterDance = child;
      petOnCharacterDance.visible = false;
    }
            if (child.name === "Character") { 
                character.spawnPosition.copy(child.position);
                character.instance = child;
                characterNormalMesh = child;
                playerCollider.start
                    .copy(child.position)
                    .add(new THREE.Vector3(0, CAPSULE_RADIUS, 0));
                playerCollider.end
                    .copy(child.position)
                    .add(new THREE.Vector3(0, CAPSULE_HEIGHT, 0));
            }
            if (child.name === "Character_sit") {
                characterSitMesh = child;
                characterSitMesh.visible = false;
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
            if (child.name === "Character_dance") {
                characterDanceMesh = child;
                characterDanceMesh.visible = false;
            }
            if (child.name === "Ground_Collider") {
                colliderOctree.fromGraphNode(child);
                child.visible = false;
            }
            if (intersectNames.includes(child.name)) {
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
                const shadowCasters = ['Character', 'Character_sit', 'Character_dance', 'Character_bike', 
                    'pet_on_character', 'the_bike', 'bike', 'frog', 'crow', 'dove', 'duck', 'panda', 'grimace',
                    'building', 'tree', 'lamp', 'bench', 'table', 'chair', 'wheel'];
                const noShadowObjects = ['ground', 'floor', 'road', 'grass', 'sky', 'water', 'decal', 
                    'particle', 'light', 'helper', 'collider', 'trigger'];
                
                const nameLower = child.name.toLowerCase();
                const parentNameLower = child.parent?.name?.toLowerCase() || '';
                
                // Check if object should cast shadows
                const shouldCastShadow = shadowCasters.some(s => 
                    nameLower.includes(s.toLowerCase()) || parentNameLower.includes(s.toLowerCase())
                );
                const shouldNotCastShadow = noShadowObjects.some(s => 
                    nameLower.includes(s) || parentNameLower.includes(s)
                );
                
                child.castShadow = shouldCastShadow && !shouldNotCastShadow;
                child.receiveShadow = !shouldNotCastShadow;  // Most objects receive shadows
                
                // Frustum culling optimization
                child.frustumCulled = true;
                
                if (child.parent && intersectNames.includes(child.parent.name)) {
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
        
        // Store light materials quickly (no lag)
        lightManager.storeOriginalMaterials(scene, lightObjects);
        lightManager.storeOriginalMaterials2(scene, lightObjects2);
        lightManager.storeOriginalMaterials3(scene, lightObjects3);
        // Update BikePhysics with bike mesh references
        bikePhysics.setBikeMesh(thebikemesh, CharacterOnBike);
        
        // DEFER idle animations until game is fully playable (2+ seconds)
        // This prevents GSAP compilation lag on startup
        setTimeout(() => {
            setupIdleAnimations();
        }, 2000);
    }
);
let petOnCharacter = null;
let petOnCharacterSit = null;
let petOnCharacterDance = null;
let petOnCharacterBike = null;
let CharacterOnBike = null;
scene.traverse(child => {
  if (child.name === "pet_on_character") {
    petOnCharacter = child;
  }
  if (child.name === "pet_on_character_sit") {
    petOnCharacterSit = child;
  }
  if (child.name === "pet_on_character_dance") {
    petOnCharacterDance = child;
  }
  if (child.name === "pet_on_character_bike") {
    petOnCharacterBike = child;
  }
  if (child.name === "Character_bike") {
    CharacterOnBike = child;
  }
});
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
const groundGeometry = new THREE.PlaneGeometry(500, 500);
const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 12.5;
ground.position.z = 0;
ground.receiveShadow = false;
scene.add(ground);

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
  animationManager.jumpCharacter(meshID);
}

function jumpCharacter2(meshID) {
  animationManager.jumpCharacter2(meshID);
}

function jumpCharacter3(meshID) {
  animationManager.jumpCharacter3(meshID);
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

// Wrapper functions for light controls (delegate to lightManager)
function turnOnMcdoLights() {
  lightManager.turnOnMcdoLights();
}
function turnOffMcdoLights() {
  lightManager.turnOffMcdoLights();
}
function turnOnMcdoLightsFade() {
  lightManager.turnOnMcdoLightsFade();
}
function turnOffMcdoLightsFade() {
  lightManager.turnOffMcdoLightsFade();
}
function turnOnChatimeLights() {
  lightManager.turnOnChatimeLights();
}
function turnOffChatimeLights() {
  lightManager.turnOffChatimeLights();
}
function turnOnChatimeLightsFade() {
  lightManager.turnOnChatimeLightsFade();
}
function turnOffChatimeLightsFade() {
  lightManager.turnOffChatimeLightsFade();
}
function turnOffMixueLightsFade() {
  lightManager.turnOffMixueLightsFade();
}
function turnOffCityLightsFade() {
  lightManager.turnOffCityLightsFade();
}
function turnOnMixueLightsFade() {
  lightManager.turnOnMixueLightsFade();
}
function turnOnCityLightsFade() {
  lightManager.turnOnCityLightsFade();
}
function turnOffMixueLights() {
  lightManager.turnOffMixueLights();
}
function turnOffCityLights() {
  lightManager.turnOffCityLights();
}
function turnOnMixueLights() {
  lightManager.turnOnMixueLights();
}
function turnOnCityLights() {
  lightManager.turnOnCityLights();
}
function lightOn() {
  lightManager.lightOn(day, frommixue, fromchatime, frommcdo);
}
function lightOff() {
  lightManager.lightOff(frommixue, fromchatime, frommcdo);
}
function forceLightObjectsRestore() {
  lightManager.forceLightObjectsRestore();
}
function forceLightObjectsRestore3() {
  lightManager.forceLightObjectsRestore3();
}
  function tapestop() {
    characterDance();
    if (frommixue === true) {
    setTimeout(() => {
        playSound("mixuemusicSFX");
        playSound("tapeSFX");
        hideSubtitle();
        danceback();  // Stop dance animations BEFORE switching character
        characterNormal();
        setIsCharacterReady(true);
        tapeplaying = false;
        }, 21000);
  } else if (fromchatime === true) {
    setTimeout(() => {
        playSound("chatimemusicSFX");
        playSound("tapeSFX");
        hideSubtitle();
        danceback();  // Stop dance animations BEFORE switching character
        characterNormal();
        setIsCharacterReady(true);
        tapeplaying = false;
        }, 46000);
  } else if (frommcdo === true) {
    setTimeout(() => {
        playSound("mcdomusicSFX");
        playSound("tapeSFX");
        hideSubtitle();
        stopSound("vr3SFX");
        danceback();  // Stop dance animations BEFORE switching character
        characterNormal();
        setIsCharacterReady(true);
        tapeplaying = false;
        }, 30000);
  }
}
function notforguest() {
    if (!soundManager.isMuted) {
        playSound("errorSFX");
    }
    showSubtitle("subtitle_Guest");
    setTimeout(() => {
        hideSubtitle();
    }, 2500);
  }
let switch_three = false;
let switch_one = false;
let switch_two = false;
let itemapple = false;
let itemicecream = false;
let itemmilktea = false;
let itemburger = false;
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

// Objects that need click cooldown protection (transitions, etc.)
const cooldownObjects = [
    "exit_mixue", "exit_chatime", "exit_mcdo",
    "enter_mixue", "enter_chatime", "enter_mcdo", "enter_compark"
];

function onClick(event) {
    // Ignore clicks on settings panel, modals, or other UI elements
    if (settingsPanel && settingsPanel.contains(event.target)) return;
    if (settingsButton && settingsButton.contains(event.target)) return;
    if (whatsNewPanel && whatsNewPanel.contains(event.target)) return;
    if (whatsNewOverlay && whatsNewOverlay.contains(event.target)) return;
    
    // Do a fresh raycast to verify object is still under cursor
    const currentObject = getCurrentIntersectedObject();
    if (currentObject !== "") {
        // Check click cooldown for transition objects
        if (cooldownObjects.includes(currentObject)) {
            const now = Date.now();
            if (now - lastClickTime < CLICK_COOLDOWN) {
                return; // Ignore click - too soon after last click
            }
            lastClickTime = now;
        }
        
        // Update intersectObject with fresh value
        intersectObject = currentObject;
        
        if (["mixue", "grimace"].includes(intersectObject)) {
            jumpCharacter(intersectObject);
            if (!soundManager.isMuted) {
                playSound("jumpSFX");
            }
        } else if (["dove","bell","register","secret_icecream",
          "frog", "secret_apple", "bin", "garage", "ball", "panda",
          "crow","bell2","register2","secret_milktea","flowers",
           "secret_burger", "duck"].includes(intersectObject)) {
            if (getIsCharacterReady()) {
                // Don't set isCharacterReady=false here - animation functions handle it internally
                // Play animations regardless of mute state, only sounds are conditional
                if (intersectObject === "dove") {
                    if (!soundManager.isMuted) {
                        playSound("birdSFX");
                        playSound("flapSFX");
                    }
                    jumpCharacter2(intersectObject);
                } else if (intersectObject === "panda") {
                    if (!soundManager.isMuted) playSound("jumpSFX");
                    jumpCharacter2(intersectObject);
                } else if (intersectObject === "crow") {
                    if (!soundManager.isMuted) {
                        playSound("crowSFX");
                        playSound("flapSFX");
                    }
                    jumpCharacter2(intersectObject);
                } else if (intersectObject === "duck") {
                    if (!soundManager.isMuted) {
                        playSound("duckSFX");
                        playSound("flapSFX");
                    }
                    jumpCharacter3(intersectObject);
                } else if (intersectObject === "bell" || intersectObject === "bell2") {
                    if (!soundManager.isMuted) playSoundWithVolume("bellSFX");
                    jumpCharacter2(intersectObject);
                } else if (intersectObject === "register" || intersectObject === "register2") {
                    if (!soundManager.isMuted) playSound("moneySFX");
                    jumpCharacter2(intersectObject);
                } else if (intersectObject === "secret_icecream") {
                    if (!soundManager.isMuted) playSound("machineSFX");
                    shake(intersectObject);
                    if (itemicecream === false) {
                        secretreveal("item_icecream");
                    }
                    itemicecream = true;
                } else if (intersectObject === "secret_milktea") {
                    if (!soundManager.isMuted) playSound("clickSFX");
                    secretrevealmilktea(intersectObject);
                    if (itemmilktea === false) {
                        secretreveal("item_milktea");
                    }
                    itemmilktea = true;
                } else if (intersectObject === "secret_apple") {
                    if (!soundManager.isMuted) playSound("bushSFX");
                    shake(intersectObject);
                    if (itemapple === false) {
                        secretreveal("item_apple");
                    }
                    itemapple = true;
                } else if (intersectObject === "secret_burger") {
                    if (!soundManager.isMuted) playSound("clickSFX");
                    secretrevealburger(intersectObject);
                    if (itemburger === false) {
                        secretreveal("item_burger");
                    }
                    itemburger = true;
                } else if (intersectObject === "frog") {
                    if (characteronbike === false) {
                        chaseCharacter();
                    } else {
                        characterNormal();
                        characteronbike = false;
                        chaseCharacter();
                    }
                } else if (intersectObject === "flowers") {
                    if (!soundManager.isMuted) playSound("magicSFX");
                    jumpCharacter2(intersectObject);
                } else if (intersectObject === "bin") {
                    binopen(intersectObject);
                    if (!soundManager.isMuted) {
                        playSound("closeSFX");
                        setTimeout(() => {
                            playSound("closeSFX");
                        }, 2000);
                    }
                } else if (intersectObject === "garage") {
                    garageopen(intersectObject);
                    if (!soundManager.isMuted) {
                        playSound("garageSFX");
                        setTimeout(() => {
                            playSound("closeSFX");
                        }, 2500);
                    }
                    if (showBike === false) {
                        setTimeout(() => {
                            movebike("the_bike");
                            showBike = true;
                        }, 800);
                    }
                } else if (intersectObject === "ball") {
                    if (!soundManager.isMuted) playSound("jumpSFX");
                    jumpCharacter2(intersectObject);
                }
            }
      } else if (["pet"].includes(intersectObject) && characteronbike === false) {
                playSound("clickSFX");
                gocharacter(intersectObject);
                setTimeout(() => {
                  petshown = true;
                  if (petOnCharacter) petOnCharacter.visible = true;
                  if (petOnCharacterSit) petOnCharacterSit.visible = true;
                  if (petOnCharacterDance) petOnCharacterDance.visible = true;
                  if (characteronbike === true) petOnCharacterBike.visible = true;
                  playSound("magicSFX");
                }, 900);
          } else if (["Phone_one", "Phone_two", "Phone_three", "Phone_four"].includes(intersectObject)) {
    if (getIsCharacterReady()) {
      if (isGuest === false) {
        showPhone(intersectObject);
        if (!soundManager.isMuted) {
            playSound("phoneSFX");
        }
        setIsCharacterReady(false);
      } else {
        notforguest();
      }
    }
        } else if (["exit_mixue", "exit_chatime", "exit_mcdo"].includes(intersectObject)) {
            GOcity();
            if (tapeplaying === false) {
            if (!soundManager.isMuted) {
              playSound("chimeSFX");
            }
           } else {
              playSound("errorSFX");
            }
        } else if (["enter_compark"].includes(intersectObject)) {
                showSubtitle("subtitle_Compark");
                setTimeout(() => {
                hideSubtitle();
                }, 1000);
              if (!soundManager.isMuted) {
                  playSound("errorSFX");
              }
        } else if (["enter_chatime"].includes(intersectObject) && fromchatime === false) {
        fromchatime = true;
          if (characteronbike === true) {
            characterNormal();
            characteronbike = false;
          }
              Gochatime();
              if (!soundManager.isMuted) {
                  playSound("chimeSFX");
              }
        } else if (["enter_mixue"].includes(intersectObject) && frommixue === false) {
        frommixue = true;
            if (characteronbike === true) {
            characterNormal();
            characteronbike = false;
          }
            Gomixue();
            if (!soundManager.isMuted) {
              playSound("chimeSFX");
          }
            } else if (["enter_mcdo"].includes(intersectObject) && frommcdo === false) {
        frommcdo = true;
            if (characteronbike === true) {
            characterNormal();
            characteronbike = false;
          }
            Gomcdo();
            if (!soundManager.isMuted) {
              playSound("chimeSFX");
          }
        } else if (["tape","tape_two", "tape_three"].includes(intersectObject)) {
        if (!soundManager.isMuted) {
            if (getIsCharacterReady()) {
        setIsCharacterReady(false);
        playSound("tapeSFX");
        stopSound("mixuemusicSFX");
        stopSound("chatimemusicSFX");
        stopSound("mcdomusicSFX");
        tapeplaying = true;
        if (intersectObject === "tape") {
            setTimeout(() => {
            playSound("vr1SFX");
            showSubtitle("subtitle_tape");
        }, 1000);
        tapestop();
      } else if (intersectObject === "tape_two") {
        setTimeout(() => {
            playSound("vr2SFX");
            showSubtitle("subtitle_tape_two");
        }, 1000);
        tapestop();
      } else if (intersectObject === "tape_three") {
        setTimeout(() => {
            playSound("vr3SFX");
            showSubtitle("subtitle_tape_three");
        }, 1000);
        tapestop();
      }
     }
    }
        } else if (["note", "note_two", "note_three"].includes(intersectObject)){
            if (getIsCharacterReady()) {
              if (isGuest === false) {
            showModal(intersectObject);
            if (!soundManager.isMuted) {
                playSound("paperSFX");
                }
            setIsCharacterReady(false);
            } else {
                notforguest();
          }
        }
        } else if (["speaker","speaker2","speaker3"].includes(intersectObject)){
            if (!soundManager.isMuted) {
                playSound("phoneSFX");
              if ((!sounds.mixuemusicSFX || !sounds.mixuemusicSFX.playing()) && ["speaker"].includes(intersectObject)) {
                playSound("mixuemusicSFX", { loop: true });
              } else if ((!sounds.chatimemusicSFX || !sounds.chatimemusicSFX.playing()) && ["speaker2"].includes(intersectObject)) {
                playSound("chatimemusicSFX", { loop: true });
              } else if ((!sounds.mcdomusicSFX || !sounds.mcdomusicSFX.playing()) && ["speaker3"].includes(intersectObject)) {
                playSound("mcdomusicSFX", { loop: true });
              } else {
                stopSound("mixuemusicSFX");
                stopSound("chatimemusicSFX");
                stopSound("mcdomusicSFX");
              }
            }
        } else if (["bike"].includes(intersectObject)) {
          if (getIsCharacterReady() === true) {
          playSound("bikebellSFX");
          if (characteronbike === false && showBike === true) {
          characterBike();
          characteronbike = true;
        } else if (characteronbike === true) {
          characterNormal();
          characteronbike = false;
        }
          }
        } else if (["switch_one", "switch_two", "switch_three"].includes(intersectObject)) {
          playSound("switchSFX");
          if (frommixue === true) {
            if (switch_one === true) {
                lightOn();
                switch_one = false;
                if (!soundManager.isMuted) {
                  playSound("electricSFX");
                }
            } else {
                lightOff();
                switch_one = true;
            }
          } else if (fromchatime === true) {
            if (switch_two === true) {
                lightOn();
                switch_two = false;
                if (!soundManager.isMuted) {
                  playSound("electricSFX");
                }
            } else {
                lightOff();
                switch_two = true;
            }
          } else if (frommcdo === true) {
            if (switch_three === true) {
                lightOn();
                switch_three = false;
                if (!soundManager.isMuted) {
                    playSound("electricSFX");
                }
            } else {
                lightOff();
                switch_three = true;
          }
       }
     }
   }
 }
function onPointerMove( event ) {
	pointer.x = ( event.clientX / window.innerWidth ) * 2 - 1;
	pointer.y = - ( event.clientY / window.innerHeight ) * 2 + 1;
    
    // Update cursor style based on what's being hovered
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
    const groundCollider = scene.getObjectByName("Ground_Collider");
    if (groundCollider) {
        colliderOctree.fromGraphNode(groundCollider);
    }
    scene.traverse((child) => {
        if (child.name !== "Ground_Collider" && child.name.includes("Collider")) {
            colliderOctree.fromGraphNode(child);
        }
    });
}
const placeMixue = [
    "note",
    "Phone_one", 
    "Phone_two",
    "dove",
    "mixue",
    "exit_mixue",
    "bell",
    "register",
    "tape",
    "secret_icecream",
    "switch_one",
    "speaker",
    "light1",
    "light2",
    "light3",
    "Place_mixue",
    "item_icecream",
    "wall_mixue",
];
const placeChatime = [
    "note_two",
    "Phone_three", 
    "crow",
    "exit_chatime",
    "bell2",
    "register2",
    "tape_two",
    "secret_milktea",
    "switch_two",
    "speaker2",
    "light4",
    "light5",
    "Place_chatime",
    "item_milktea",
    "flowers",
    "wall_chatime"
];
const placeMcdo = [
    "note_three",
    "Phone_four", 
    "exit_mcdo",
    "bell3",
    "register3",
    "tape_three",
    "secret_burger",
    "switch_three",
    "speaker3",
    "light6",
    "light7",
    "Place_mcdo",
    "item_burger",
    "grimace",
    "duck",
    "wall_mcdo",
];
const placeCity = [
    "enter_mixue",
    "enter_mcdo",
    "enter_chatime",
    "enter_compark",
    "compark",
    "Building_mixue",
    "Building_mcdo",
    "Building_chatime",
    "building1",
    "building2",
    "house1",
    "frog",
    "bush",
    "icecream",
    "milktea",
    "sign",
    "pet",
    "bin",
    "item_apple",
    "secret_apple",
    "bike",
    "ball",
    "garage",
    "the_bike",
    "panda",
];
let fexitz = 0;
let fexitx = 0;
let frommixue = false;
let fromchatime = false;
let frommcdo = false;
function GOcity() {
  if (tapeplaying === false) {
    fastFadeBlack(() => {
        if (frommixue === true) {
            placeMixue.forEach((placeM) => {
                const mesh = scene.getObjectByName(placeM);
                if (mesh) {
                    mesh.position.z -= 800;
                    mesh.updateMatrixWorld(true);
                }
            });
            placeCity.forEach((placeC) => {
                const mesh = scene.getObjectByName(placeC);
                if (mesh) {
                    mesh.position.z += 800;
                    mesh.updateMatrixWorld(true);
                }
            });
            const groundCollider = scene.getObjectByName("Ground_Collider");
            if (groundCollider) {
                groundCollider.position.y += 50;
                groundCollider.updateMatrixWorld(true);
            }
        } else if (fromchatime === true) {
            placeChatime.forEach((placeCh) => {
                const mesh = scene.getObjectByName(placeCh);
                if (mesh) {
                    mesh.position.z -= 900;
                    mesh.updateMatrixWorld(true);
                }
            });
            placeCity.forEach((placeC) => {
                const mesh = scene.getObjectByName(placeC);
                if (mesh) {
                    mesh.position.z += 800;
                    mesh.updateMatrixWorld(true);
                }
            });
            const groundCollider = scene.getObjectByName("Ground_Collider");
            if (groundCollider) {
                groundCollider.position.y += 100;
                groundCollider.updateMatrixWorld(true);
            }
        } else if (frommcdo === true) {
            placeMcdo.forEach((placeMc) => {
                const mesh = scene.getObjectByName(placeMc);
                if (mesh) {
                    mesh.position.z -= 1000;
                    mesh.updateMatrixWorld(true);
                }
            });
            placeCity.forEach((placeC) => {
                const mesh = scene.getObjectByName(placeC);
                if (mesh) {
                    mesh.position.z += 800;
                    mesh.updateMatrixWorld(true);
                }
            });
            const groundCollider = scene.getObjectByName("Ground_Collider");
            if (groundCollider) {
                groundCollider.position.y += 150;
                groundCollider.updateMatrixWorld(true);
            }
        }
        cameraFlip2();
        camflip = true;
        turnOnCityLights();
        turnOffMixueLights();
        turnOffChatimeLights();
        turnOffMcdoLights();
        if (!soundManager.isMuted) {
            stopSound("ambientSFX");
            stopSound("nightambientSFX");
            stopSound("mixuemusicSFX");
            stopSound("chatimemusicSFX");
            stopSound("mcdomusicSFX");
            if (day === true) {
                playSound("ambientSFX", { loop: true });
            } else if (day === false) {
                playSound("nightambientSFX", { loop: true });
            }
        }
        showSubtitle("subtitle_city");
        setTimeout(() => {
            hideSubtitle();
        }, 1000);
        if (frommixue === true) {
            fexitx = -12.7;
            fexitz = -22.6;
            frommixue = false;
        } else if (fromchatime === true) {
            fexitx = -98.9;
            fexitz = -23.6;
            fromchatime = false;
        } else if (frommcdo === true) {
            fexitx = 87.0;
            fexitz = -63.6;
            frommcdo = false;
        } else {
            fexitx = 0;
            fexitz = 0;
        }
        const CityPosition = character.spawnPosition.clone().add(new THREE.Vector3(fexitx, 5, fexitz));
        character.instance.position.copy(CityPosition);
        playerCollider.start
            .copy(CityPosition)
            .add(new THREE.Vector3(0, CAPSULE_RADIUS, 0));
        playerCollider.end
            .copy(CityPosition)
            .add(new THREE.Vector3(0, CAPSULE_HEIGHT, 0));
        playerVelocity.set(0, 0, 0);
        character.isMoving = false;
        playerOnFloor = true;  // Force grounded state
        // Update octree immediately, then enable physics after a frame
        updateCollisionOctree();
        setTimeout(() => {
            isTransitioning = false;  // Re-enable physics after octree is ready
        }, 100);
    });
  }
}
function Gomixue() {
    fastFadeBlack(() => {
        const groundCollider = scene.getObjectByName("Ground_Collider");
        if (groundCollider) {
            groundCollider.position.y -= 50;
            groundCollider.updateMatrixWorld(true);
        }
        placeMixue.forEach((placeM) => {
            const mesh = scene.getObjectByName(placeM);
            if (mesh) {
                mesh.position.z += 800;
                mesh.updateMatrixWorld(true);
            }
        });
        placeCity.forEach((placeC) => {
            const mesh = scene.getObjectByName(placeC);
            if (mesh) {
                mesh.position.z -= 800;
                mesh.updateMatrixWorld(true);
            }
        });
        cameraFlip();
        turnOffCityLights()
        if (switch_one === false && day === false) {
            turnOnMixueLights()
        }
        if (!soundManager.isMuted) {
            playSound("mixuemusicSFX", { loop: true });
            stopSound("ambientSFX");
            stopSound("nightambientSFX");
        }
        showSubtitle("subtitle_mixue");
        setTimeout(() => {
            hideSubtitle();
        }, 1000);
        goin();
        playerOnFloor = true;  // Force grounded state
        // Update octree immediately, then enable physics after a frame
        updateCollisionOctree();
        setTimeout(() => {
            isTransitioning = false;  // Re-enable physics after octree is ready
        }, 100);
    });
}
function Gochatime() {
    fastFadeBlack(() => {
        const groundCollider = scene.getObjectByName("Ground_Collider");
        if (groundCollider) {
            groundCollider.position.y -= 100;
            groundCollider.updateMatrixWorld(true);
        }
        placeChatime.forEach((placeCh) => {
            const mesh = scene.getObjectByName(placeCh);
            if (mesh) {
                mesh.position.z += 900;
                mesh.updateMatrixWorld(true);
            }
        });
        placeCity.forEach((placeC) => {
            const mesh = scene.getObjectByName(placeC);
            if (mesh) {
                mesh.position.z -= 800;
                mesh.updateMatrixWorld(true);
            }
        });
        cameraFlip2();
        turnOffCityLights()
        if (switch_two === false && day === false) {
            turnOnChatimeLights()
        }
        if (!soundManager.isMuted) {
            playSound("chatimemusicSFX", { loop: true });
            stopSound("ambientSFX");
            stopSound("nightambientSFX");
        }
        showSubtitle("subtitle_chatime");
        setTimeout(() => {
            hideSubtitle();
        }, 1000);
        goin();
        playerOnFloor = true;  // Force grounded state
        // Update octree immediately, then enable physics after a frame
        updateCollisionOctree();
        setTimeout(() => {
            isTransitioning = false;  // Re-enable physics after octree is ready
        }, 100);
    });
}
function Gomcdo() {
    fastFadeBlack(() => {
        const groundCollider = scene.getObjectByName("Ground_Collider");
        if (groundCollider) {
            groundCollider.position.y -= 150;
            groundCollider.updateMatrixWorld(true);
        }
        placeMcdo.forEach((placeMc) => {
            const mesh = scene.getObjectByName(placeMc);
            if (mesh) {
                mesh.position.z += 1000;
                mesh.updateMatrixWorld(true);
            }
        });
        placeCity.forEach((placeC) => {
            const mesh = scene.getObjectByName(placeC);
            if (mesh) {
                mesh.position.z -= 800;
                mesh.updateMatrixWorld(true);
            }
        });
        goin();
        cameraFlip2();
        turnOffCityLights()
        if (switch_three === false && day === false) {
            turnOnMcdoLights()
        }
        if (!soundManager.isMuted) {
            playSound("mcdomusicSFX", { loop: true });
            stopSound("ambientSFX");
            stopSound("nightambientSFX");
        }
        showSubtitle("subtitle_mcdo");
        setTimeout(() => {
            hideSubtitle();
        }, 1000);
        playerOnFloor = true;  // Force grounded state
        // Update octree immediately, then enable physics after a frame
        updateCollisionOctree();
        setTimeout(() => {
            isTransitioning = false;  // Re-enable physics after octree is ready
        }, 100);
    });
}
function goin() {
      const MixuePosition = character.spawnPosition.clone().add(new THREE.Vector3(0, 0, 0));
    character.instance.position.copy(MixuePosition);
    playerCollider.start
        .copy(MixuePosition)
        .add(new THREE.Vector3(0, CAPSULE_RADIUS, 0));
    playerCollider.end
        .copy(MixuePosition)
        .add(new THREE.Vector3(0, CAPSULE_HEIGHT, 0));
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
    if (frommixue === true) {
        turnOffMixueLightsFade();
    } else if (fromchatime === true) {
        turnOffChatimeLightsFade();
    } else if (frommcdo === true) {
        turnOffMcdoLightsFade();
    } else {
        turnOffCityLightsFade();
        stopSound("nightambientSFX");
        if (!sounds.ambientSFX || !sounds.ambientSFX.playing()) {
            playSound("ambientSFX");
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
    if (!soundManager.isMuted) {
        playSound("click3SFX");
    }
    sun.shadow.camera.left = -200;
    sun.shadow.camera.right = 200;
    sun.shadow.camera.top = 200;
    sun.shadow.camera.bottom = -200;
    sun.shadow.camera.updateProjectionMatrix();
}
function setNightTime() {
    const duration = 2;
    let sun = null;
    let ambientLight = null;
    if (frommixue === true && switch_one === false) {
        turnOnMixueLightsFade();
    } else if (fromchatime === true && switch_two === false) {
        turnOnChatimeLightsFade();
    } else if (frommcdo === true && switch_three === false) {
        turnOnMcdoLightsFade();
    } else if (frommixue === false && fromchatime === false && frommcdo === false) {
        turnOnCityLightsFade();
        stopSound("ambientSFX");
        if (!sounds.nightambientSFX || !sounds.nightambientSFX.playing()) {
            playSound("nightambientSFX");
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
    sun.shadow.camera.left = -200;
    sun.shadow.camera.right = 200;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    sun.shadow.camera.updateProjectionMatrix();
}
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
setInterval(optimizeAnimations, 1000);
function respawn() {
  cameraFlip2();
  GOcity();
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
  
if (frommixue === false && fromchatime === false && frommcdo === false) {
  if (character.instance.position.z > 3 && character.instance.position.z < 9) {
    if (camflip === false) {
        cameraFlip();
    return;
    }
  } else if (character.instance.position.z < 2 && character.instance.position.z > -4) {
    if (camflip === true) {
        cameraFlip2();
    return;
    }
  }
}
  if (character.instance.position.y < -20) {
    GOcity();
    return;
  }
   if (!playerOnFloor) {
        playerVelocity.y -= GRAVITY * 0.035 * dt;
    }
    playerCollider.translate(playerVelocity.clone().multiplyScalar(0.035 * dt));
    playerCollisions();
    
    // Clamp character to ground if clipping through floor
    if (character.instance.position.y < 1) {
        character.instance.position.y = 1;
        playerVelocity.y = 0;
        playerOnFloor = true;
        playerCollider.start.y = 1 + CAPSULE_RADIUS;
        playerCollider.end.y = 1 + CAPSULE_HEIGHT;
    }
    
    character.instance.position.copy(playerCollider.start);
    character.instance.position.y -= CAPSULE_RADIUS;
    let rotationDiff = ((((targetRotation - character.instance.rotation.y) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    let rotationSpeed = characteronbike && isChangingDirection ? 0.2 : 0.15;
    character.instance.rotation.y += rotationDiff * rotationSpeed * dt;
}
function characterDance() {
    if (!characterNormalMesh || !characterSitMesh || !characterDanceMesh) return;
    characterDanceMesh.position.copy(characterNormalMesh.position);
    characterDanceMesh.rotation.copy(characterNormalMesh.rotation);
    characterDanceMesh.scale.copy(characterNormalMesh.scale);
    characterDanceMesh.visible = true;
    characterNormalMesh.visible = false;
    characterSitMesh.visible = false;
    character.instance = characterDanceMesh;
    playerCollider.start.copy(characterDanceMesh.position).add(new THREE.Vector3(0, CAPSULE_RADIUS, 0));
    playerCollider.end.copy(characterDanceMesh.position).add(new THREE.Vector3(0, CAPSULE_HEIGHT, 0));
    dancing1();
}
function characterSit() {
    if (!characterSitMesh || !characterNormalMesh) return;
    characterSitMesh.position.copy(characterNormalMesh.position);
    characterSitMesh.rotation.copy(characterNormalMesh.rotation);
    characterSitMesh.scale.copy(characterNormalMesh.scale);
    characterSitMesh.visible = true;
    characterNormalMesh.visible = false;
    character.instance = characterSitMesh;
    playerCollider.start.copy(characterSitMesh.position).add(new THREE.Vector3(0, CAPSULE_RADIUS, 0));
    playerCollider.end.copy(characterSitMesh.position).add(new THREE.Vector3(0, CAPSULE_HEIGHT, 0));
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
    if (!characterSitMesh || !characterNormalMesh || !characterDanceMesh || !thebikemesh) return;
    
    // Check which mesh is currently visible to determine where to copy position from
    if (characterDanceMesh.visible === true) {
        // Coming from dance - copy position from dance mesh
        characterNormalMesh.position.copy(characterDanceMesh.position);
        characterNormalMesh.rotation.set(0, characterDanceMesh.rotation.y, 0); // Keep Y rotation, reset X/Z
        characterNormalMesh.scale.copy(characterDanceMesh.scale);
    } else if (characteronbike === true) {
        // Dismount from bike with bounds checking
        const bikePos = thebikemesh.position.clone();
        const dismountPos = bikePos.clone().add(new THREE.Vector3(0, 5, 0));
        
        // Clamp position within safe bounds to prevent teleporting
        dismountPos.x = Math.max(-150, Math.min(150, dismountPos.x));
        dismountPos.y = Math.max(0, Math.min(200, dismountPos.y));
        dismountPos.z = Math.max(-150, Math.min(150, dismountPos.z));
        
        characterNormalMesh.position.copy(dismountPos);
        characterNormalMesh.rotation.copy(thebikemesh.rotation);
        characterNormalMesh.scale.copy(thebikemesh.scale);
    } else if (characterSitMesh.visible === true) {
        // Coming from sit
        characterNormalMesh.position.copy(characterSitMesh.position);
        characterNormalMesh.rotation.copy(characterSitMesh.rotation);
        characterNormalMesh.scale.copy(characterSitMesh.scale);
    }
    // If none visible, keep current position (don't teleport)
    
    characterNormalMesh.visible = true;
    petOnCharacterBike.visible = false
    CharacterOnBike.visible = false;
    characterSitMesh.visible = false;
    characterDanceMesh.visible = false;
    character.instance = characterNormalMesh;
    playerCollider.start.copy(characterNormalMesh.position).add(new THREE.Vector3(0, CAPSULE_RADIUS, 0));
    playerCollider.end.copy(characterNormalMesh.position).add(new THREE.Vector3(0, CAPSULE_HEIGHT, 0));
}

// Delegate zoom to CameraController
function smoothSetZoom(targetZoom, duration = 0.5) {
    cameraController.smoothSetZoom(targetZoom, duration);
}
let isPlaceMoved = false;
function xwall() {
  const walls = [
    scene.getObjectByName("wall_chatime"),
    scene.getObjectByName("wall_mixue"),
    scene.getObjectByName("wall_mcdo")
  ];
  const offset = isPlaceMoved ? 50 : -50;
  walls.forEach(wall => {
    if (wall) {
      wall.position.y += offset;
      wall.updateMatrixWorld(true);
    }
  });
  isPlaceMoved = !isPlaceMoved;
}
let day = true;
// dancing state is managed by animationManager
let lastJumpTime = 0;
let lastMoveTime = 0; 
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
const keysPressOnce = ['0', '9', '8', 'c', 'r', 'x', 'e']; 
const keyState = {}; 
keysPressOnce.forEach(key => {
    keyState[key] = false;
});

// Reset all movement keys (fixes stuck movement when opening menus)
function resetAllKeys() {
    for (const key in keys) {
        keys[key] = false;
    }
}

function onKeyDown(event) {
  if (!gameStart) return;
    const key = event.key.toLowerCase();
    if (keysPressOnce.includes(key) && keyState[key]) {
        return;
    }
    if (keysPressOnce.includes(key)) {
        keyState[key] = true;
    }
    if (keys.hasOwnProperty(key) || keys.hasOwnProperty(event.key)) {
        keys[key] = true;
        keys[event.key] = true;
    }
    if (event.key.toLowerCase() === "v" && !isZooming) {
        isZooming = true;
        smoothSetZoom(1.0, 0.5);
    }
    if (event.key.toLowerCase() === "z" && !isZooming) {
        isZooming = true;
        smoothSetZoom(zoomedInValue, 0.5);
    }
    if (event.key.toLowerCase() === "e" && characteronbike === true) {
      playSound("bikebellSFX");
    }
    if (event.key.toLowerCase() === "c" && animationManager.dancing === false && characteronbike === false) {
        if (character.instance === characterNormalMesh) {
            characterSit();
        } else {
            characterNormal();
        }
    }
    if (
        character.instance === characterSitMesh &&
        (key === "w" || key === "a" || key === "s" || key === "d" || key === " ")
    ) {
        characterNormal();
    }
    if (key === "0") {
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
    if (key === "9") {
        if (camflip === false) {
            cameraFlip();
            camflip = true;
        } else {
            cameraFlip2();
            camflip = false;
        }
        return;
    }
    if (key === "8") {
        respawn();
        if (!soundManager.isMuted) {
            playSound("teleportSFX");
        }
        return;
    }
    if (key === "x") {
        xwall();
        return;
    }
    if (key === "r") {
        if (character.instance) {
            targetRotation += Math.PI / 4;
            if (!soundManager.isMuted) {
                playSound("jump2SFX");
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
    const key = event.key.toLowerCase();
    if (keysPressOnce.includes(key)) {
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
    if (event.key.toLowerCase() === "v" && isZooming) {
        isZooming = false;
        smoothSetZoom(defaultZoom, 0.5);
    }
    if (event.key.toLowerCase() === "z" && isZooming) {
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
    
    // Calculate dt for frame-rate independence
    const dt = deltaTime / TARGET_DELTA;
    
    const currentTime = Date.now();
    const canJump = currentTime - lastJumpTime > JUMP_COOLDOWN;
    let isMoving = false;
    let soundPlayed = false;
    const walkSpeed = MOVE_SPEED;
    
    // Jump handling (walking mode)
    if (!characteronbike && (keys[" "] || keys["ArrowUp"]) && playerOnFloor && canJump) {
        addSqueezeAnimation();
        playerVelocity.y = JUMP_HEIGHT + 3;
        if (!soundManager.isMuted && !soundPlayed) {
            playSound("jump2SFX");
            soundPlayed = true;
        }
        lastJumpTime = currentTime;
        keys[" "] = false;
        keys["ArrowUp"] = false;
    } else if (characteronbike && keys[" "]) {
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
function checkSecretFound() {
  if (itemapple === true && itemicecream === true && itemmilktea === true && itemburger === true && secretfound === false) {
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
window.addEventListener( 'pointermove', onPointerMove );  
window.addEventListener("keydown", onKeyDown); 
window.addEventListener("keyup", onKeyUp);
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

// Settings panel functionality
const settingsButton = document.getElementById('settings-button');
const settingsPanel = document.getElementById('settings-panel');
const muteToggle = document.getElementById('mute-toggle');
const fpsToggle = document.getElementById('fps-toggle');
const fpsLimitSelect = document.getElementById('fps-limit');
const shadowQualitySelect = document.getElementById('shadow-quality');

settingsButton.addEventListener('click', () => {
    settingsPanel.classList.toggle('hidden');
    resetAllKeys(); // Stop movement when opening settings
});

// Mute toggle
muteToggle.addEventListener('change', (e) => {
    e.stopPropagation();
    if (e.target.checked) {
        soundManager.mute();
    } else {
        soundManager.unmute();
    }
});

// Prevent click events on mute toggle from propagating
muteToggle.addEventListener('click', (e) => {
    e.stopPropagation();
});

fpsToggle.addEventListener('change', (e) => {
    showFps = e.target.checked;
    if (showFps) {
        fpsElement.classList.remove('hidden');
    } else {
        fpsElement.classList.add('hidden');
    }
});

// FPS limit setting
fpsLimitSelect.addEventListener('change', (e) => {
    const value = parseInt(e.target.value);
    if (value === 0) {
        targetFps = 0;  // Unlimited
        fpsInterval = 0;
    } else {
        targetFps = value;
        fpsInterval = 1000 / value;
    }
    resetAllKeys(); // Stop movement when changing FPS
});
// Reset keys when clicking on FPS select
fpsLimitSelect.addEventListener('focus', resetAllKeys);
fpsLimitSelect.addEventListener('mousedown', resetAllKeys);

// Shadow quality settings
let currentShadowQuality = 'normal';

// Function to reset shadows to selective mode (not all objects)
function resetSelectiveShadows() {
    const shadowCasters = ['Character', 'Character_sit', 'Character_dance', 'Character_bike', 
        'pet_on_character', 'the_bike', 'bike', 'frog', 'crow', 'dove', 'duck', 'panda', 'grimace',
        'building', 'tree', 'lamp', 'bench', 'table', 'chair', 'wheel'];
    const noShadowObjects = ['ground', 'floor', 'road', 'grass', 'sky', 'water', 'decal', 
        'particle', 'light', 'helper', 'collider', 'trigger'];
    
    scene.traverse((obj) => {
        if (obj.isMesh) {
            const nameLower = obj.name.toLowerCase();
            const parentNameLower = obj.parent?.name?.toLowerCase() || '';
            
            const shouldCastShadow = shadowCasters.some(s => 
                nameLower.includes(s.toLowerCase()) || parentNameLower.includes(s.toLowerCase())
            );
            const shouldNotCastShadow = noShadowObjects.some(s => 
                nameLower.includes(s) || parentNameLower.includes(s)
            );
            
            obj.castShadow = shouldCastShadow && !shouldNotCastShadow;
            obj.receiveShadow = !shouldNotCastShadow;
        }
    });
    
    // ENSURE ground NEVER receives shadows (even after quality changes)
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
            renderer.setPixelRatio(0.5);  // Lower pixel ratio for performance
            sun.shadow.mapSize.width = 512;
            sun.shadow.mapSize.height = 512;
            sun.shadow.camera.left = -200;
            sun.shadow.camera.right = 200;
            sun.shadow.camera.top = 200;
            sun.shadow.camera.bottom = -200;
            sun.shadow.camera.near = 10;
            sun.shadow.camera.far = 400;
            sun.shadow.bias = -0.003;
            sun.shadow.normalBias = 0.03;
            sun.shadow.radius = 1;
            shadowUpdateInterval = 5;  // Update every 5 frames for performance
            // Reset shadows to selective mode
            resetSelectiveShadows();
            break;
            
        case 'normal':
            // Normal quality - balanced performance
            renderer.shadowMap.type = THREE.BasicShadowMap;
            renderer.setPixelRatio(0.7);  // Balanced pixel ratio
            sun.shadow.mapSize.width = 1024;
            sun.shadow.mapSize.height = 1024;
            sun.shadow.camera.left = -200;
            sun.shadow.camera.right = 200;
            sun.shadow.camera.top = 200;
            sun.shadow.camera.bottom = -200;
            sun.shadow.camera.near = 10;
            sun.shadow.camera.far = 400;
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
            renderer.setPixelRatio(1.0);  // Higher pixel ratio for better quality
            sun.shadow.mapSize.width = 2048;
            sun.shadow.mapSize.height = 2048;
            sun.shadow.camera.left = -200;
            sun.shadow.camera.right = 200;
            sun.shadow.camera.top = 200;
            sun.shadow.camera.bottom = -200;
            sun.shadow.camera.near = 10;
            sun.shadow.camera.far = 400;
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
            renderer.setPixelRatio(1.5);  // Maximum pixel ratio for crisp display
            sun.shadow.mapSize.width = 4096;
            sun.shadow.mapSize.height = 4096;
            sun.shadow.camera.left = -200;
            sun.shadow.camera.right = 200;
            sun.shadow.camera.top = 200;
            sun.shadow.camera.bottom = -200;
            sun.shadow.camera.near = 10;
            sun.shadow.camera.far = 400;
            sun.shadow.bias = -0.0002;
            sun.shadow.normalBias = 0.02;
            sun.shadow.radius = 4;  // Higher blur for soft shadow edges
            shadowUpdateInterval = 1;  // Update EVERY frame for smooth shadows
            // Enable shadows on ALL objects for Ultra quality (except ground)
            scene.traverse((obj) => {
                if (obj.isMesh) {
                    obj.castShadow = true;
                    obj.receiveShadow = true;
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
// Reset keys when clicking on Shadow quality select
shadowQualitySelect.addEventListener('focus', resetAllKeys);
shadowQualitySelect.addEventListener('mousedown', resetAllKeys);

// Close settings panel when clicking outside
document.addEventListener('click', (e) => {
    if (!settingsPanel.contains(e.target) && !settingsButton.contains(e.target)) {
        settingsPanel.classList.add('hidden');
    }
});

// Reset keys when window loses focus (prevents stuck movement)
window.addEventListener('blur', resetAllKeys);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetAllKeys();
});

// Performance optimization variables
let shadowUpdateCounter = 0;
let shadowUpdateInterval = 3;  // Update shadows every N frames (adjusted by quality)
let lastPointerX = 0;
let lastPointerY = 0;
let pointerMoved = false;
let lastAnimateTime = performance.now();
let deltaTime = 0.016;  // Default to ~60fps
const TARGET_DELTA = 1/60;  // Target 60fps delta for normalization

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
    deltaTime = Math.min((currentTime - lastAnimateTime) / 1000, 0.05);  // Cap at 50ms to prevent huge jumps (min 20fps)
    lastAnimateTime = currentTime;

    // Update shadows only every N frames (interval depends on quality setting)
    shadowUpdateCounter++;
    if (shadowUpdateCounter >= shadowUpdateInterval) {
        renderer.shadowMap.needsUpdate = true;
        shadowUpdateCounter = 0;
    }

    // Sync game state with gameLogic
    gameLogic.syncState({
      characteronbike,
      frommixue,
      fromchatime,
      frommcdo,
      camflip,
      itemapple,
      itemicecream,
      itemmilktea,
      itemburger
    });

    handleMovement(); 
    updatePlayer();
    gameLogic.checkSecretFound();
    
    // Update secretfound from gameLogic
    const gameState = gameLogic.getState();
    if (gameState.secretfound) secretfound = true;
    
    // Camera follow - delegate to CameraController
    if(character.instance) {
        cameraController.followCharacter(character.instance.position);
    }

    // Optimized raycasting - only when pointer moves
    if (pointer.x !== lastPointerX || pointer.y !== lastPointerY) {
        lastPointerX = pointer.x;
        lastPointerY = pointer.y;
        pointerMoved = true;
    }
    
    if (pointerMoved) {
        raycaster.setFromCamera(pointer, camera);
        const intersects = raycaster.intersectObjects(intersectObjects, false);  // false = no recursive
        if (intersects.length > 0) {
            document.body.style.cursor = 'pointer';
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
            document.body.style.cursor = 'default';
            intersectObject = "";
        }
        pointerMoved = false;
    }

    renderer.render(scene, camera);
}

// Initialize sound manager
soundManager.init();

// Defer animation start until after assets load (done in loader.load success callback)
