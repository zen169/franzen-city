import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Octree } from "three/addons/math/Octree.js";
import { Capsule } from "three/addons/math/Capsule.js";
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RectAreaLightHelper } from 'three/addons/helpers/RectAreaLightHelper.js';
// app/layout.tsx or app/layout.js
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics /> {/* Place this before the closing body tag */}
      </body>
    </html>
  );
}

// Sound optimization system
class SoundManager {
  constructor() {
    this.sounds = {};
    this.activeSounds = new Set();
    this.isMuted = false;
    this.soundGroups = {
      essential: ['ambientSFX', 'clickSFX', 'jumpSFX', 'teleportSFX', 'paperSFX', 'collectSFX'],
      environment: ['nightambientSFX', 'windSFX', 'birdSFX', 'crowSFX', 'frogSFX', 'roosterSFX'],
      music: ['mixuemusicSFX', 'chatimemusicSFX', 'mcdomusicSFX'],
      effects: ['magicSFX', 'jump2SFX', 'phoneSFX', 'flapSFX', 'moneySFX', 'bellSFX', 'chimeSFX', 'tapeSFX'],
      ambient: ['vr1SFX', 'vr2SFX', 'vr3SFX', 'machineSFX', 'wolfSFX', 'switchSFX', 'flipSFX', 'electricSFX', 'errorSFX']
    };
    
    // Track loaded status
    this.loaded = {
      essential: false,
      environment: false,
      music: false,
      effects: false,
      ambient: false
    };
    
    // Sound definitions (paths, volumes, etc.)
    this.soundDefinitions = {
      // Essential sounds (load immediately)
      ambientSFX: { src: ["./sfx/ambient.ogg"], volume: 5.0, loop: true },
      clickSFX: { src: ["./sfx/clicksfx.ogg"], volume: 0.5 },
      jumpSFX: { src: ["./sfx/jumpsfx.ogg"], volume: 0.6 },
      teleportSFX: { src: ["./sfx/teleportsfx.ogg"], volume: 0.4 },
      paperSFX: { src: ["./sfx/papersfx.ogg"], volume: 0.9 },
      collectSFX: { src: ["./sfx/collectsfx.ogg"], volume: 0.6 },
      
      // Environment sounds
      nightambientSFX: { src: ["./sfx/nightambience.ogg"], volume: 2.0, loop: true },
      windSFX: { src: ["./sfx/windsfx.ogg"], volume: 0.5 },
      birdSFX: { src: ["./sfx/birdsfx.ogg"], volume: 0.5 },
      crowSFX: { src: ["./sfx/crowsfx.ogg"], volume: 0.8 },
      frogSFX: { src: ["./sfx/frogsfx.ogg"], volume: 0.5 },
      roosterSFX: { src: ["./sfx/roostersfx.ogg"], volume: 0.5 },
      
      // Music sounds
      mixuemusicSFX: { src: ["./sfx/mixuemusic.ogg"], volume: 0.2, loop: true },
      chatimemusicSFX: { src: ["./sfx/chatimemusicsfx.ogg"], volume: 0.4, loop: true },
      mcdomusicSFX: { src: ["./sfx/mcdomusicsfx.ogg"], volume: 0.3, loop: true },
      
      // Effect sounds
      magicSFX: { src: ["./sfx/magicsfx.ogg"], volume: 0.5 },
      jump2SFX: { src: ["./sfx/jump2sfx.ogg"], volume: 0.8 },
      phoneSFX: { src: ["./sfx/phonesfx.ogg"], volume: 0.6 },
      flapSFX: { src: ["./sfx/flapsfx.ogg"], volume: 0.8 },
      moneySFX: { src: ["./sfx/cashsfx.ogg"], volume: 1.1 },
      bellSFX: { src: ["./sfx/bellsfx.ogg"], volume: 0.7 },
      chimeSFX: { src: ["./sfx/chimesfx.ogg"], volume: 0.7 },
      tapeSFX: { src: ["./sfx/tapesfx.ogg"], volume: 1.2 },
      
      // Ambient sounds
      vr1SFX: { src: ["./sfx/vr1.ogg"], volume: 0.2 },
      vr2SFX: { src: ["./sfx/vr2.ogg"], volume: 0.6 },
      vr3SFX: { src: ["./sfx/vr3.ogg"], volume: 0.4 },
      machineSFX: { src: ["./sfx/machinesfx.ogg"], volume: 0.5 },
      wolfSFX: { src: ["./sfx/wolfsfx.ogg"], volume: 0.7 },
      switchSFX: { src: ["./sfx/switchsfx.ogg"], volume: 0.5 },
      flipSFX: { src: ["./sfx/flipsfx.ogg"], volume: 0.5 },
      electricSFX: { src: ["./sfx/electricsfx.ogg"], volume: 0.8 },
      errorSFX: { src: ["./sfx/errorsfx.ogg"], volume: 0.8 },
      
      // Remaining sounds (load on demand)
      duckSFX: { src: ["./sfx/ducksfx.ogg"], volume: 0.4 },
      garageSFX: { src: ["./sfx/garagesfx.ogg"], volume: 0.7 },
      bikeSFX: { src: ["./sfx/bikesfx.ogg"], volume: 0.4, loop: true },
      closeSFX: { src: ["./sfx/closesfx.ogg"], volume: 0.2 },
      winSFX: { src: ["./sfx/winsfx.ogg"], volume: 0.2 },
      bushSFX: { src: ["./sfx/bushsfx.ogg"], volume: 0.4 },
      bikebellSFX: { src: ["./sfx/bikebellsfx.ogg"], volume: 0.4 },
      timeSFX: { src: ["./sfx/timesfx.ogg"], volume: 0.9 }
    };
    
    this.soundFormat = this.detectOptimalAudioFormat();
  }
  
  // Initialize the sound manager with essential sounds first
  init() {
    // Load essential sounds immediately
    this.loadSoundGroup('essential');
    
    // Load other groups in sequence to avoid memory spikes
    setTimeout(() => this.loadSoundGroup('environment'), 3000);
    setTimeout(() => this.loadSoundGroup('music'), 6000);
    setTimeout(() => this.loadSoundGroup('effects'), 9000);
    setTimeout(() => this.loadSoundGroup('ambient'), 12000);
    
    // Set up audio processing
    this.setupAudioProcessing();
    
    // Set up garbage collection for unused sounds
    setInterval(() => this.cleanupUnusedSounds(), 60000); // Check every minute
  }
  
  // Load a group of sounds
  loadSoundGroup(groupName) {
    if (!this.soundGroups[groupName] || this.loaded[groupName]) return;
    
    this.soundGroups[groupName].forEach(soundId => {
      if (!this.sounds[soundId]) {
        const def = this.soundDefinitions[soundId];
        if (!def) return;
        
        // Use original file paths since we don't have format conversion
        const settings = {
          src: def.src,
          volume: def.volume || 0.5,
          preload: true,
          loop: def.loop || false,
        };
        
        // Create the Howl object
        this.sounds[soundId] = new Howl(settings);
      }
    });
    
    this.loaded[groupName] = true;
  }
  
  // Detect best audio format for browser
  detectOptimalAudioFormat() {
    // For now, stick with .ogg since that's what we have
    return 'ogg';
  }
  
  // Set up audio processing (compression, etc.)
  setupAudioProcessing() {
    try {
      const audioContext = Howler.ctx;
      
      if (audioContext) {
        // Create compressor to prevent sound clipping
        const compressor = audioContext.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-24, audioContext.currentTime);
        compressor.knee.setValueAtTime(30, audioContext.currentTime);
        compressor.ratio.setValueAtTime(12, audioContext.currentTime);
        compressor.attack.setValueAtTime(0.003, audioContext.currentTime);
        compressor.release.setValueAtTime(0.25, audioContext.currentTime);
        
        // Connect to audio output
        compressor.connect(audioContext.destination);
        
        // Connect Howler to compressor
        const gainNode = Howler.masterGain;
        gainNode.disconnect();
        gainNode.connect(compressor);
        
      }
    } catch (e) {
      console.warn('Advanced audio processing unavailable:', e);
    }
  }
  
  // Lazy-load a sound when needed
  loadSound(soundId) {
    if (this.sounds[soundId]) return Promise.resolve(this.sounds[soundId]);
    
    return new Promise((resolve, reject) => {
      const def = this.soundDefinitions[soundId];
      if (!def) {
        reject(`Sound definition not found: ${soundId}`);
        return;
      }
      
      // Create new sound
      this.sounds[soundId] = new Howl({
        src: def.src,
        volume: def.volume || 0.5,
        preload: true,
        loop: def.loop || false,
        onload: () => resolve(this.sounds[soundId]),
        onloaderror: (id, error) => reject(error)
      });
    });
  }
  
  // Play a sound with smart management
  play(soundId, options = {}) {
    if (this.isMuted) return null;
    
    // Get or load the sound
    const playSound = () => {
      const sound = this.sounds[soundId];
      if (!sound) return null;
      
      // Play the sound and track it
      const id = sound.play();
      if (options.volume !== undefined) {
        sound.volume(options.volume, id);
      }
      
      this.activeSounds.add(id);
      
      // Remove from active sounds when finished
      sound.once('end', () => {
        this.activeSounds.delete(id);
      }, id);
      
      return id;
    };
    
    // If sound is already loaded, play it
    if (this.sounds[soundId]) {
      return playSound();
    }
    
    // Otherwise load it first
    this.loadSound(soundId)
      .then(() => playSound())
      
    return null;
  }
  
  // Play sound with volume fade
  playWithFade(soundId, options = {}) {
    const { fadeIn = 1000, maxVolume = 0.1 } = options;
    
    if (this.isMuted) return null;
    
    // Start with zero volume and fade in
    const playOptions = { ...options, volume: 0 };
    const id = this.play(soundId, playOptions);
    
    if (id !== null) {
      const sound = this.sounds[soundId];
      if (sound) {
        sound.fade(0, maxVolume, fadeIn, id);
      }
    }
    
    return id;
  }
  
  // Stop a sound
  stop(soundId) {
    if (this.sounds[soundId]) {
      this.sounds[soundId].stop();
    }
  }
  
  // Clean up unused sounds
  cleanupUnusedSounds() {
    Object.keys(this.sounds).forEach(soundId => {
      const sound = this.sounds[soundId];
      if (!sound.playing() && !sound._loop) {
        // Only clean up non-looping sounds that aren't playing
        // and aren't in the essential group
        if (!this.soundGroups.essential.includes(soundId)) {
          sound.unload();
          delete this.sounds[soundId];
        }
      }
    });
  }
  
  // Set master volume
  setMasterVolume(volume) {
    Howler.volume(volume);
  }
  
  // Get access to raw sound object for advanced operations
  getSound(soundId) {
    return this.sounds[soundId];
  }
}

// Initialize the sound manager
const soundManager = new SoundManager();

// Legacy compatibility - create sounds object that proxies to soundManager
const sounds = new Proxy({}, {
  get(target, prop) {
    return soundManager.getSound(prop);
  }
});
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
function cameraFlip() {
    cx = -30;
    cy = 56.5;
    cz = -30;
    cameraOffset.set(cx, cy, cz);
    aw = "w";
    ds = "s";
    wd = "d";
    sa = "a";
    camflip = true;
    if (!soundManager.isMuted) {
        playSound("flipSFX");
    }
}
function cameraFlip2() {
    cx = -30;
    cy = 56.5;
    cz = 30;
    cameraOffset.set(cx, cy, cz);
    aw = "d";
    ds = "a";
    wd = "s";
    sa = "w";
    camflip = false;
    if (!soundManager.isMuted) {
        playSound("flipSFX");
    }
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
const renderer = new THREE.WebGLRenderer({canvas: canvas, antialias: true});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 0.7));
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ReinhardToneMapping;
renderer.toneMappingExposure = 8.0;
const modalContent = {
    "note": {
        title: "Mixue",
        theme: "default",
        content:"We'd always pass, just walk on by,\n" +
                "With \"next time\" said and hopeful sigh.\n" +
                "But time would slip, the day would end,\n" +
                "No Ice Cream date, just plans we'd send.\n\n" +
                "So when we finally went, I felt light,\n" +
                "A simple stop, but it felt right.\n" +
                "We sat, we laughed, forgot the stress,\n" +
                "A quiet break, a sweet recess.\n\n" +
                "Some \"us\" time too, with stolen glance,\n" +
                "And silly smiles when there's a chance\n" +
                "Hoping no one saw our fun,\n" +
                "But even if, no harm was done.\n\n" +
                "A moment small, but filled with grace,\n" +
                "Just you and me, in this tiny place.\n\n"
    },
    "note_two": {
        title: "Chatime",
        theme: "purple-theme",
        content: "We slipped from duties, broke away for a while,\n" +
                "Just to steal a moment, just to share a smile.\n" +
                "And then soft, shy, and sweet on the cheek \n" +
                "A kiss bloomed from a joke we used to speak.\n\n" +
                "I never thought it would come to be,\n" +
                "Yet there it was, a spark set free.\n" +
                "Butterflies fluttered, my heart skipped a beat,\n" +
                "In that small touch, the moment was complete.\n\n" +
                "So no, it's not the date I'll keep\n" +
                "It's the memory of you, running deep.\n" +
                "A late Valentine, yet nothing missed\n" +
                "For love began with that cheek kissed twist.\n\n"
    },
    "note_three": {
        title: "McDonald's",
        theme: "yellow-theme",
        content: "I’m not so good with fancy lines, \n" +
                "Or writing poems filled with signs. \n" +
                "But I can code, create, and play, \n" +
                "So I built our story in my own way. \n\n" +
                "You said you want our story kept \n" +
                "The times we laughed, the nights we slept. \n" +
                "The hugs, the talks, the little things, \n" +
                "The joy and calm your presence brings. \n\n" +
                "So I built a world that we can see, \n" +
                "A game that holds our history. \n" +
                "With days and nights, with rain and sun, \n" +
                "All the times we've shared as one. \n\n" +
                "You can tap and walk around, \n" +
                "Hear our songs, and see the ground \n" +
                "Where we once stood, where we first met \n" +
                "A place that says, I won’t forget. \n\n" +
                "It’s more than play, it’s more than fun, \n" +
                "It shows you that you’re still the one. \n" +
                "Now and later, far or near, \n" +
                "Our love will always live right here."
    }
};
const subtitles = {
    "subtitle_city": {
    text: "Franzen city",
    },
    "subtitle_mixue": {
        text: "Mixue/Lipa",
    },
    "subtitle_chatime": {
        text: "Chatime/Lipa",
    },
    "subtitle_mcdo": {
        text: "McDonald's/Lipa",
    },
    "subtitle_Compark": {
        text: "COMING SOON!",
    },
    "subtitle_tape": {
        text: "♪  Love me not  -  Ravyn Lenae  ♪",
    },
    "subtitle_tape_two": {
        text: "♪  A New Kind of Love  -  Frou Frou  ♪",
    },
    "subtitle_tape_three": {
        text: "♪  Bad  -  Wave to earth  ♪",
    },
    "subtitle_test": {
        text: "The mesh is clickable!",
    },
    "subtitle_secretfound": {
        text: "CONGRATULATIONS! You found all the secrets!",
    },
    "subtitle_Guest": {
        text: "you don't have access to this feature",
    }
};
const phoneContent = {
    "Phone_one": {
        title: "Mixue",
        date: "April 30, 2025 / Mixue, Lipa",
        photos: [
            { src: "./media/mixue/mixue2.webp", fullsize: "./media/mixue/mixue2.webp" },
            { src: "./media/mixue/mixue2.1.webp", fullsize: "./media/mixue/mixue2.1.webp" },
            { src: "./media/mixue/mixue2.2.webp", fullsize: "./media/mixue/mixue2.2.webp" },
            { src: "./media/mixue/mixue2.3.webp", fullsize: "./media/mixue/mixue2.3.webp" }
        ]
    },
    "Phone_two": {
        title: "Mixue 2",
        date: "May 14, 2025 / Mixue, Lipa",
        photos: [
            { src: "./media/mixue/mixue1.webp", fullsize: "./media/mixue/mixue1.webp" },
            { src: "./media/mixue/mixue1.1.webp", fullsize: "./media/mixue/mixue1.1.webp" },
            { src: "./media/mixue/mixue1.2.webp", fullsize: "./media/mixue/mixue1.2.webp" },
            { src: "./media/mixue/mixue1.3.webp", fullsize: "./media/mixue/mixue1.3.webp" }
        ]
    },
    "Phone_three": {
        title: "Chatime",
        date: "February 15, 2025 / Chatime, Lipa",
        photos: [
            { src: "./media/chatime/chatime1.webp", fullsize: "./media/chatime/chatime1.webp" },
            { src: "./media/chatime/chatime1.1.webp", fullsize: "./media/chatime/chatime1.1.webp" },
            { src: "./media/chatime/chatime1.2.webp", fullsize: "./media/chatime/chatime1.2.webp" },
            { src: "./media/chatime/chatime1.3.webp", fullsize: "./media/chatime/chatime1.3.webp" }
        ]
    },
    "Phone_four": {
        title: "Mcdonalds",
        date: "February 9, 2025 / Mcdonalds, Lipa",
        photos: [
            { src: "./media/mcdo/mcdo1.jpg", fullsize: "./media/mcdo/mcdo1.jpg" },
            { src: "./media/mcdo/mcdo1.1.jpg", fullsize: "./media/mcdo/mcdo1.1.jpg" },
            { src: "./media/mcdo/mcdo1.2.jpg", fullsize: "./media/mcdo/mcdo1.2.jpg" },
            { src: "./media/mcdo/mcdo1.3.jpg", fullsize: "./media/mcdo/mcdo1.3.jpg" }
        ]
    }
};
const subtitleElement = document.querySelector('.subtitle');
const modal = document.querySelector('.modal');
const modalTitle = document.querySelector('.modal-title');
const modalNoteContent = document.querySelector('.modal-note');
const modalExitButton = document.querySelector('.modal-exit-button');
const phone = document.querySelector('.phone');
const phoneTitle = document.querySelector('.album-title');
const phoneDate = document.querySelector('.album-date');
const phoneCovers = document.querySelector('.album-covers');
const phoneExitButton = document.querySelector('.phone-exit-button');
const phoneBgOverlay = document.querySelector('.phone-bg-overlay');
const photoViewer = document.querySelector('.photo-viewer');
const fullPhoto = document.querySelector('.full-photo');
const photoCloseButton = document.querySelector('.photo-close-button');
const albumCovers = document.querySelectorAll('.album-cover');
albumCovers.forEach(cover => {
    cover.addEventListener('click', () => {
        const fullSizeSrc = cover.getAttribute('data-fullsize');
        fullPhoto.src = fullSizeSrc;
        photoViewer.classList.remove('hidden');
        photoViewer.classList.add('show');
        if (!soundManager.isMuted) {
            playSound("clickSFX");
        }
    });
});
photoCloseButton.addEventListener('click', () => {
    photoViewer.classList.remove('show');
    photoViewer.classList.add('hidden');
    if (!soundManager.isMuted) {
        playSound("clickSFX");
    }
});
photoViewer.addEventListener('click', (e) => {
    if (e.target === photoViewer) {
        photoViewer.classList.remove('show');
        photoViewer.classList.add('hidden');
        if (!soundManager.isMuted) {
            playSound("clickSFX");
        }
    }
});
function showModal(id){
    modalBgOverlay.classList.remove("hidden");
    const content = modalContent[id];
    if (content) {
        modal.classList.remove('purple-theme', 'yellow-theme');
        if (content.theme && content.theme !== 'default') {
            modal.classList.add(content.theme);
        }
        modalTitle.textContent = content.title;
        modalNoteContent.innerHTML = content.content.replace(/\n/g, '<br>');
        modal.classList.toggle('hidden');
    }
}
function hideModal() {
    modalBgOverlay.classList.add("hidden");
    modal.classList.toggle('hidden');
    modal.classList.remove('purple-theme', 'yellow-theme');
    if (!soundManager.isMuted) {
        playSound("paperSFX");
    }
    isCharacterReady = true;
}
function showPhone(phoneId) {
    const content = phoneContent[phoneId];
    if (content) {
        phoneTitle.textContent = content.title;
        phoneDate.textContent = content.date;
        phoneCovers.innerHTML = '';
        content.photos.forEach((photo, index) => {
            const img = document.createElement('img');
            img.src = photo.src;
            img.alt = `Photo ${index + 1}`;
            img.className = 'album-cover';
            img.setAttribute('data-fullsize', photo.fullsize);
            img.addEventListener('click', () => {
                fullPhoto.src = photo.fullsize;
                photoViewer.classList.remove('hidden');
                photoViewer.classList.add('show');
                if (!soundManager.isMuted) {
                    playSound("clickSFX");
                }
            });
            phoneCovers.appendChild(img);
        });
        phoneBgOverlay.classList.remove('hidden');
        phone.classList.add('show');
    }
}
function hidePhone() {
    phoneBgOverlay.classList.add('hidden');
    phone.classList.remove('show');
    if (!soundManager.isMuted) {
        playSound("phoneSFX");
    }
    isCharacterReady = true;
}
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
const originalMaterials = {};
const originalMaterials2 = {};
const originalMaterials3 = {};
function storeOriginalMaterials() {
    lightObjects.forEach(lightName => {
        const lightMesh = scene.getObjectByName(lightName);
        if (lightMesh && lightMesh.material) {
            if (Array.isArray(lightMesh.material)) {
                originalMaterials[lightName] = lightMesh.material.map(mat => ({
                    color: mat.color.clone(),
                    emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
                    emissiveIntensity: mat.emissiveIntensity || 0
                }));
            } else {
                originalMaterials[lightName] = {
                    color: lightMesh.material.color.clone(),
                    emissive: lightMesh.material.emissive ? lightMesh.material.emissive.clone() : new THREE.Color(0x000000),
                    emissiveIntensity: lightMesh.material.emissiveIntensity || 0
                };
            }
        }
    });
}
function storeOriginalMaterials2Enhanced() {
  lightObjects2.forEach(lightName => {
    const obj = scene.getObjectByName(lightName);
    if (obj) {
      storeObjectMaterials(obj, lightName);
      obj.traverse(child => {
        if (child !== obj && child.material) {
          storeObjectMaterials(child, child.name || `${lightName}_child`);
        }
      });
    } else {
    }
  });
}
  function storeObjectMaterials(object, storageKey) {
    if (object.material) {
      if (Array.isArray(object.material)) {
        originalMaterials2[storageKey] = object.material.map(mat => ({
          color: mat.color.clone(),
          emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: mat.emissiveIntensity || 0,
          map: mat.map,
          transparent: mat.transparent,
          opacity: mat.opacity
        }));
      } else {
        originalMaterials2[storageKey] = {
          color: object.material.color.clone(),
          emissive: object.material.emissive ? object.material.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: object.material.emissiveIntensity || 0,
          map: object.material.map,
          transparent: object.material.transparent,
          opacity: object.material.opacity
        };
      }
    }
  }
function storeOriginalMaterials3Enhanced() {
  lightObjects3.forEach(lightName => {
    const obj = scene.getObjectByName(lightName);
    if (obj) {
      storeObjectMaterials3(obj, lightName);
      obj.traverse(child => {
        if (child !== obj && child.material) {
          storeObjectMaterials3(child, child.name || `${lightName}_child`);
        }
      });
    } else {
    }
  });
}
  function storeObjectMaterials3(object, storageKey) {
    if (object.material) {
      if (Array.isArray(object.material)) {
        originalMaterials3[storageKey] = object.material.map(mat => ({
          color: mat.color.clone(),
          emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: mat.emissiveIntensity || 0,
          map: mat.map,
          transparent: mat.transparent,
          opacity: mat.opacity
        }));
      } else {
        originalMaterials3[storageKey] = {
          color: object.material.color.clone(),
          emissive: object.material.emissive ? object.material.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: object.material.emissiveIntensity || 0,
          map: object.material.map,
          transparent: object.material.transparent,
          opacity: object.material.opacity
        };
      }
    }
  }
function forceLightObjectsRestore() {
  lightObjects2.forEach(lightName => {
    const obj = scene.getObjectByName(lightName);
    if (obj) {
      restoreObjectMaterials(obj, lightName);
      obj.traverse(child => {
        if (child !== obj && child.material) {
          restoreObjectMaterials(child, child.name || `${lightName}_child`);
        }
      });
    }
  });
} 
function forceLightObjectsRestore3() {
  lightObjects3.forEach(lightName => {
    const obj = scene.getObjectByName(lightName);
    if (obj) {
      restoreObjectMaterials3(obj, lightName);
      obj.traverse(child => {
        if (child !== obj && child.material) {
          restoreObjectMaterials3(child, child.name || `${lightName}_child`);
        }
      });
    }
  });
}
function restoreObjectMaterials(object, storageKey) {
  const originalMat = originalMaterials2[storageKey];
  if (originalMat && object.material) {
    if (Array.isArray(object.material)) {
      object.material.forEach((mat, index) => {
        if (originalMat[index]) {
          mat.color.copy(originalMat[index].color);
          if (mat.emissive && originalMat[index].emissive) {
            mat.emissive.copy(originalMat[index].emissive);
          }
          mat.emissiveIntensity = originalMat[index].emissiveIntensity;
          mat.map = originalMat[index].map;
          mat.transparent = originalMat[index].transparent;
          mat.opacity = originalMat[index].opacity;
          mat.needsUpdate = true;
        }
      });
    } else {
      object.material.color.copy(originalMat.color);
      if (object.material.emissive && originalMat.emissive) {
        object.material.emissive.copy(originalMat.emissive);
      }
      object.material.emissiveIntensity = originalMat.emissiveIntensity;
      object.material.map = originalMat.map;
      object.material.transparent = originalMat.transparent;
      object.material.opacity = originalMat.opacity;
      object.material.needsUpdate = true;
    }
    }
  } 
function restoreObjectMaterials3(object, storageKey) {
    const originalMat = originalMaterials3[storageKey];
    if (originalMat && object.material) {
        if (Array.isArray(object.material)) {
            object.material.forEach((mat, index) => {
                if (originalMat[index]) {
                    mat.color.copy(originalMat[index].color);
                    if (mat.emissive && originalMat[index].emissive) {
                        mat.emissive.copy(originalMat[index].emissive);
                    }
                    mat.emissiveIntensity = originalMat[index].emissiveIntensity;
                    mat.map = originalMat[index].map;
                    mat.transparent = originalMat[index].transparent;
                    mat.opacity = originalMat[index].opacity;
                    mat.needsUpdate = true;
                }
            });
        } else {
            object.material.color.copy(originalMat.color);
            if (object.material.emissive && originalMat.emissive) {
                object.material.emissive.copy(originalMat.emissive);
            }
            object.material.emissiveIntensity = originalMat.emissiveIntensity;
            object.material.map = originalMat.map;
            object.material.transparent = originalMat.transparent;
            object.material.opacity = originalMat.opacity;
            object.material.needsUpdate = true;
        }
    }
  }
const modalBgOverlay = document.querySelector('.modal-bg-overlay');
const loadingScreen = document.getElementById("loadingScreen");
const loadingText = document.querySelector(".loading-text");
const enterButton = document.querySelector(".enter-button");
const instructions = document.querySelector(".instructions");
const manager = new THREE.LoadingManager();
manager.onLoad = function () {
  const t1 = gsap.timeline();
  t1.to(loadingText, {
    opacity: 0,
    duration: 0,
  });
  t1.to(enterButton, {
    opacity: 1,
    duration: 0,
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
  const titleScreen = document.getElementById("titleScreen");
  const titleImageContainer = titleScreen.querySelector(".title-image-container");
  titleScreen.classList.remove("hidden");
  const defaultCameraPosition = new THREE.Vector3(cx, cy, cz);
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
            showSubtitle("subtitle_city");
            setTimeout(() => {
                hideSubtitle();
            }, 3000);
            if (!soundManager.isMuted) {
                playSound("magicSFX");
            }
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
                playSound("ambientSFX");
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
        console.log('Model loaded successfully:', glb);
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
            setupIdleAnimations();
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
                child.castShadow = true;
                child.receiveShadow = true;
                if (child.parent && intersectNames.includes(child.parent.name)) {
                    child.userData.clickName = child.parent.name;
                    intersectObjects.push(child);
                }
            }
        });
        setTimeout(() => {
            storeOriginalMaterials();
            storeOriginalMaterials2Enhanced();
            storeOriginalMaterials3Enhanced();
        }, 100);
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
sun.shadow.mapSize.width = 512;
sun.shadow.mapSize.height = 512;
sun.shadow.camera.left = -200;
sun.shadow.camera.right = 200;
sun.shadow.camera.top = 100;
sun.shadow.camera.bottom = -100;
sun.shadow.camera.near = 0.1;
sun.shadow.camera.far = 500;  
sun.shadow.bias = -0.001;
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
let isCharacterReady = true;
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}
function setupIdleAnimations() {
  const objectNames = ["panda","mixue", "Character", "dove", "frog", "crow", "grimace", "duck", "Character_sit", "pet_on_character", "pet_on_character_sit", "Character_dance", "pet_on_character_dance", "Character_bike", "pet_on_character_bike"];
  objectNames.forEach(name => {
    const object = scene.getObjectByName(name);
    if (object) {
      const originalScale = {
        x: object.scale.x,
        y: object.scale.y,
        z: object.scale.z
      };
      const duration = 1.2 + Math.random() * 0.6;
      const objectTimeline = gsap.timeline({
        repeat: -1,
        yoyo: true,
        onStart: () => {
          object.scale.set(originalScale.x, originalScale.y, originalScale.z);
        }
      });
      objectTimeline.to(object.scale, {
        y: originalScale.y * 1.2,
        x: originalScale.x * 0.95,
        z: originalScale.z * 0.95,
        duration: duration,
        ease: "sine.inOut"
      });
    }
  });
  const pet = scene.getObjectByName("pet");
  if (pet && petOnCharacter && petOnCharacter.visible === true) {
    const originalScale = {
      x: pet.scale.x,
      y: pet.scale.y,
      z: pet.scale.z
    };
    const duration = 1.2 + Math.random() * 0.6;
    const petTimeline = gsap.timeline({
      repeat: -1,
      yoyo: true,
      onStart: () => {
        pet.scale.set(originalScale.x, originalScale.y, originalScale.z);
      }
    });
    petTimeline.to(pet.scale, {
      y: originalScale.y * 1.2,
      x: originalScale.x * 0.95,
      z: originalScale.z * 0.95,
      duration: duration,
      ease: "sine.inOut"
    });
  }
}
function jumpCharacter(meshID) {
    const mesh = scene.getObjectByName(meshID);
    const jumpDuration = 0.5;
    const t1 = gsap.timeline();
t1.to(mesh.position, {
    y: mesh.position.y + 7,
    duration: jumpDuration * 0.5,
    ease: "power2.out",
});
t1.to(mesh.rotation, {
    y: mesh.rotation.y + Math.PI * 2,
    duration: jumpDuration * 1.5,
    ease: "power2.inout",
}, "<");
t1.to(mesh.scale, {
    y: 5.15,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
}, "<");
t1.to(mesh.scale, {
y: 2.4,
    duration: jumpDuration * 0.45,
    ease: "power2.in",
}, jumpDuration * 0.25);
t1.to(mesh.position, {
    y: 12.8,
    duration: jumpDuration * 0.5,
    ease: "power2.in",
}, "<");
}
function jumpCharacter2(meshID) {
  if (!isCharacterReady) return;
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 0.8;
  const originalScale = {
    x: mesh.scale.x,
    y: mesh.scale.y,
    z: mesh.scale.z
  };
  isCharacterReady = false;
  const t1 = gsap.timeline();
  t1.to(mesh.position, {
    y: mesh.position.y * 1.1,
    ease: "power2.out",
  });
  t1.to(mesh.scale, {
    y: originalScale.y * 2.0,
    x: originalScale.x * 0.8,
    z: originalScale.z * 0.8,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.45,
    ease: "power2.in",
  }, jumpDuration * 0.25);
  t1.to(mesh.position, {
    y: mesh.position.y,
    duration: jumpDuration * 0.40,
    ease: "power2.in",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y * 0.8,
    x: originalScale.x * 1.3,
    z: originalScale.z * 1.3,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, jumpDuration * 0.60);
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.25,
    ease: "power2.inout",
    onComplete: () => {
      isCharacterReady = true;
    }
  }, jumpDuration * 0.85);
}
function jumpCharacter3(meshID) {
  if (!isCharacterReady) return;
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 0.8;
  const originalScale = {
    x: mesh.scale.x,
    y: mesh.scale.y,
    z: mesh.scale.z
  };
  const originalPosition = {
    x: mesh.position.x,
    y: mesh.position.y,
    z: mesh.position.z
  };
  const originalRotation = {
    x: mesh.rotation.x,
  };
  isCharacterReady = false;
  const t1 = gsap.timeline();
  t1.to(mesh.scale, {
    y: originalScale.y * 0.6,
    x: originalScale.x * 1.2,
    z: originalScale.z * 1.2,
    duration: jumpDuration * 0.4,
    ease: "power2.out",
  });
    t1.to(mesh.rotation, {
    x: originalRotation.x - Math.PI * 0.1,
    duration: jumpDuration * 0.3,
    ease: "power2.out",
  }, "<");
  t1.to(mesh.position, {
    y: originalPosition.y + 5,
    duration: jumpDuration,
    ease: "power2.out",
  });
  t1.to(mesh.rotation, {
    x: originalRotation.x + Math.PI * 2,
    duration: jumpDuration * 0.8,
    ease: "power2.out",
  }, jumpDuration * 0.50);
  t1.to(mesh.position, {
    y: originalPosition.y,
    duration: jumpDuration * 0.3,
    ease: "power2.in",
  });
  t1.to(mesh.scale, {
    y: originalScale.y * 0.8,
    x: originalScale.x * 1.3,
    z: originalScale.z * 1.3,
    duration: jumpDuration * 0.2,
    ease: "power2.out",
  });
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.1,
    ease: "power2.inout",
    onComplete: () => {
      isCharacterReady = true;
    }
  });
}
function gocharacter(meshID) {
const mesh = scene.getObjectByName(meshID);
  const charac = scene.getObjectByName("Character");
  const jumpDuration = 1.0;
  const originalScale = {
    x: mesh.scale.x,
    y: mesh.scale.y,
    z: mesh.scale.z
  };
  const t1 = gsap.timeline({
    onUpdate: () => {
      const direction = new THREE.Vector3();
      direction.set(
        charac.position.x - mesh.position.x, 
        0,
        charac.position.z - mesh.position.z
      ).normalize();
      const targetPosition = new THREE.Vector3();
      targetPosition.copy(mesh.position).sub(direction);
      targetPosition.y = mesh.position.y;
      mesh.lookAt(targetPosition);
    }
  });
  t1.to(mesh.position, {
    y: mesh.position.y * 1.4,
    x: mesh.position.x + (charac.position.x - mesh.position.x) * 0.5,
    z: mesh.position.z + (charac.position.z - mesh.position.z) * 0.5,
    ease: "power2.out",
  });
  t1.to(mesh.scale, {
    y: originalScale.y * 2.0,
    x: originalScale.x * 0.6,
    z: originalScale.z * 0.6,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.45,
    ease: "power2.in",
  }, jumpDuration * 0.25);
  t1.to(mesh.position, {
    y: 22,
    x: charac.position.x,
    z: charac.position.z,
    duration: jumpDuration * 0.40,
    ease: "power2.in",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y * 0.5,
    x: originalScale.x * 1.6,
    z: originalScale.z * 1.6,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, jumpDuration * 0.60);
  t1.to(mesh.scale, {
    y: originalScale.y * 0,
    x: originalScale.x * 0,
    z: originalScale.z * 0,
    duration: jumpDuration * 0.25,
    ease: "power2.inout",
  }, jumpDuration * 0.85);
}
function jumpCharacterHigh(meshID) {
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 1.0;
  const originalScale = {
    x: mesh.scale.x,
    y: mesh.scale.y,
    z: mesh.scale.z
  };
  isCharacterReady = false;
  const t1 = gsap.timeline();
  t1.to(mesh.scale, {
    y: originalScale.y * 2.0,
    x: originalScale.x * 0.6,
    z: originalScale.z * 0.6,
    duration: jumpDuration * 0.75,
    ease: "power2.inout",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y * 0.5,
    x: originalScale.x * 1.6,
    z: originalScale.z * 1.6,
    duration: jumpDuration * 0.25,
    ease: "power2.inout",
  }, jumpDuration * 0.75);
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.25,
    ease: "power2.inout",
  }, jumpDuration * 1.00);
}
function chaseCharacter() {
  if (!isCharacterReady) return;
  let delay = 0;
  const delayIncrement = 1200;
  isCharacterReady = false;
  setTimeout(() => {
    playSound("jumpSFX");
    chase("frog");
  }, delay);
  delay += delayIncrement;
  setTimeout(() => {
    playSound("jumpSFX");
    chase("frog");
  }, delay);
  delay += delayIncrement;
  setTimeout(() => {
    playSound("jumpSFX");
    chase("frog");
  }, delay);
  delay += delayIncrement;
  setTimeout(() => {
    playSound("frogSFX");
    jumpCharacterHigh("frog");
  }, delay);
  delay += delayIncrement;
  setTimeout(() => {
    playSound("frogSFX");
    frogback("frog");
    setTimeout(() => {
      isCharacterReady = true;
    }, 1000);
  }, delay);
}
function frogback(meshID) {
  const mesh = scene.getObjectByName(meshID);
  const froghome = scene.getObjectByName("bush");
  const jumpDuration = 1.0;
  const originalScale = {
    x: mesh.scale.x,
    y: mesh.scale.y,
    z: mesh.scale.z
  };
  const t1 = gsap.timeline({
    onUpdate: () => {
      const direction = new THREE.Vector3();
      direction.subVectors(froghome.position, mesh.position).normalize();
      const targetPosition = new THREE.Vector3();
      targetPosition.copy(mesh.position).sub(direction);
      targetPosition.y = mesh.position.y;
      mesh.lookAt(targetPosition);
    }
  });
  t1.to(mesh.position, {
    y: mesh.position.y * 1.4,
    x: mesh.position.x + (froghome.position.x - mesh.position.x) * 0.5,
    z: mesh.position.z + (froghome.position.z - mesh.position.z) * 0.5,
    ease: "power2.out",
  });
  t1.to(mesh.scale, {
    y: originalScale.y * 2.0,
    x: originalScale.x * 0.6,
    z: originalScale.z * 0.6,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.45,
    ease: "power2.in",
  }, jumpDuration * 0.25);
  t1.to(mesh.position, {
    y: froghome.position.y,
    x: froghome.position.x,
    z: froghome.position.z,
    duration: jumpDuration * 0.40,
    ease: "power2.in",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y * 0.5,
    x: originalScale.x * 1.6,
    z: originalScale.z * 1.6,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, jumpDuration * 0.60);
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.25,
    ease: "power2.inout",
  }, jumpDuration * 0.85);
}
function chase(meshID) {
  const mesh = scene.getObjectByName(meshID);
  const charac = scene.getObjectByName("Character");
  const jumpDuration = 1.0;
  const originalScale = {
    x: mesh.scale.x,
    y: mesh.scale.y,
    z: mesh.scale.z
  };
  const t1 = gsap.timeline({
    onUpdate: () => {
      const direction = new THREE.Vector3();
      direction.set(
        charac.position.x - mesh.position.x, 
        0,
        charac.position.z - mesh.position.z
      ).normalize();
      const targetPosition = new THREE.Vector3();
      targetPosition.copy(mesh.position).sub(direction);
      targetPosition.y = mesh.position.y;
      mesh.lookAt(targetPosition);
    }
  });
  t1.to(mesh.position, {
    y: mesh.position.y * 1.4,
    x: mesh.position.x + (charac.position.x - mesh.position.x) * 0.5,
    z: mesh.position.z + (charac.position.z - mesh.position.z) * 0.5,
    ease: "power2.out",
  });
  t1.to(mesh.scale, {
    y: originalScale.y * 2.0,
    x: originalScale.x * 0.6,
    z: originalScale.z * 0.6,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.45,
    ease: "power2.in",
  }, jumpDuration * 0.25);
  t1.to(mesh.position, {
    y: 13,
    x: charac.position.x,
    z: charac.position.z,
    duration: jumpDuration * 0.40,
    ease: "power2.in",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y * 0.5,
    x: originalScale.x * 1.6,
    z: originalScale.z * 1.6,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, jumpDuration * 0.60);
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.25,
    ease: "power2.inout",
  }, jumpDuration * 0.85);
}
function shake(meshID) {
  if (!isCharacterReady) return;
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 0.8;
  const originalScale = {
    x: mesh.scale.x,
    y: mesh.scale.y,
    z: mesh.scale.z
  };
  isCharacterReady = false;
  const t1 = gsap.timeline();
    t1.to(mesh.rotation, {
    y: mesh.rotation.y + Math.PI * 2,
    duration: jumpDuration * 0.45,
    ease: "power2.in",
  });
  t1.to(mesh.scale, {
    y: originalScale.y * 0.8,
    x: originalScale.x * 0.8,
    z: originalScale.z * 0.8,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.45,
    ease: "power2.in",
  }, jumpDuration * 0.25);
  t1.to(mesh.position, {
    y: mesh.position.y,
    duration: jumpDuration * 0.40,
    ease: "power2.in",
  }, "<");
  t1.to(mesh.scale, {
    y: originalScale.y * 1.1,
    x: originalScale.x * 1.1,
    z: originalScale.z * 1.1,
    duration: jumpDuration * 0.25,
    ease: "power2.out",
  }, jumpDuration * 0.60);
  t1.to(mesh.scale, {
    y: originalScale.y,
    x: originalScale.x,
    z: originalScale.z,
    duration: jumpDuration * 0.25,
    ease: "power2.inout",
    onComplete: () => {
      isCharacterReady = true;
    }
  }, jumpDuration * 0.85);
}
function dancing1() {
  const head = scene.getObjectByName("Character_dance_head");
  const mesh = scene.getObjectByName("Character_dance");
  const t1 = gsap.timeline();
  const bodyTimeline = gsap.timeline({repeat: -1, yoyo: true});
  bodyTimeline.to(mesh.rotation, {
    x: mesh.rotation.x + 0.15,
    duration: 0.7,
    ease: "sine.inOut"
  });
  const headTimeline = gsap.timeline({repeat: -1, yoyo: true});
  headTimeline.to(head.rotation, {
    z: head.rotation.z + (Math.PI / 12),
    duration: 0.7,
    ease: "sine.inOut"
  });
  const headSideTimeline = gsap.timeline({repeat: -1, yoyo: true});
  headSideTimeline.to(head.rotation, {
    y: head.rotation.y + (Math.PI / 12),
    duration: 1.2,
    ease: "sine.inOut"
  });
  headSideTimeline.to(head.rotation, {
    y: head.rotation.y - (Math.PI / 12),
    duration: 1.2,
    ease: "sine.inOut"
  });
  dancing = true;
  }
function danceback() {
  const head = scene.getObjectByName("Character_dance_head");
  if (head) {
    gsap.killTweensOf(head.rotation);
    gsap.to(head.rotation, {
      z: 0,
      y: 0,
      duration: 0.5,
      ease: "power2.inOut"
    });
  }
}
function secretrevealmilktea(meshID) {
  if (!isCharacterReady) return;
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 0.8;
  const originalRotation = mesh.rotation.x;
  isCharacterReady = false;
  const t1 = gsap.timeline();
    t1.to(mesh.rotation, {
    x: mesh.rotation.x - 2,
    duration: jumpDuration * 0.7,
    ease: "bounce.out",
  });
  t1.to(mesh.rotation, {
    x: originalRotation,
    duration: jumpDuration * 1.0,
    ease: "bounce.out",
    onComplete: () => {
      isCharacterReady = true;
    }
  }, jumpDuration * 2.0);
}
function binopen(meshID) {
  if (!isCharacterReady) return;
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 0.8;
  const originalRotation = mesh.rotation.z;
  isCharacterReady = false;
  const t1 = gsap.timeline();
    t1.to(mesh.rotation, {
    z: mesh.rotation.z - Math.PI/2,
    duration: jumpDuration * 0.7,
    ease: "bounce.out",
    });
  t1.to(mesh.rotation, {
    z: originalRotation,
    duration: jumpDuration * 1.0,
    ease: "bounce.out",
    onComplete: () => {
      isCharacterReady = true;
    }
  }, jumpDuration * 3.0);
}
function garageopen(meshID) {
  if (!isCharacterReady) return;
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 0.8;
  const originalPosition = mesh.position.y;
  isCharacterReady = false;
  const t1 = gsap.timeline();
    t1.to(mesh.position, {
    y: mesh.position.y + 8,
    duration: jumpDuration * 2.0,
    ease: "sine.out",
    });
  t1.to(mesh.position, {
    y: originalPosition,
    duration: jumpDuration * 1.0,
    ease: "bounce.out",
    onComplete: () => {
      isCharacterReady = true;
    }
  }, jumpDuration * 3.0);
}
function movebike(meshID) {
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 0.8;
  const t1 = gsap.timeline();
    t1.to(mesh.position, {
    z: mesh.position.z + 15,
    duration: jumpDuration * 1.5,
    ease: "sine.out",
  });
}
function secretrevealburger(meshID) {
  if (!isCharacterReady) return;
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 0.8;
  const originalPosition = mesh.position.z;
  isCharacterReady = false;
  const t1 = gsap.timeline();
    t1.to(mesh.position, {
    z: mesh.position.z + 0.01,
    duration: jumpDuration * 0.7,
    ease: "bounce.out",
  });
  t1.to(mesh.position, {
    z: originalPosition,
    duration: jumpDuration * 1.0,
    ease: "power2.out",
    onComplete: () => {
      isCharacterReady = true;
    }
  }, jumpDuration * 2.0);
}
function secretreveal(meshID) {
  const mesh = scene.getObjectByName(meshID);
  const jumpDuration = 0.8;
  const t1 = gsap.timeline();
  t1.to(mesh.position, {
    y: mesh.position.y + 7,
  }, {
    duration: jumpDuration * 0.8,
  },"<");
  t1.to(mesh.rotation, {
    y: mesh.rotation.y + Math.PI * 2,
    duration: jumpDuration * 2.0,
    ease: "power2.inout",
  },"<");
    t1.to(mesh.scale, {
    x: mesh.scale.x * 2.8,
    y: mesh.scale.y * 2.8,
    z: mesh.scale.z * 2.8,
    duration: jumpDuration * 2.0,
    ease: "power2.inout",
  },"<");
  t1.to(mesh.scale, {
    x: 0,
    y: 0,
    z: 0,
    duration: jumpDuration * 1.0,
    ease: "bounce.out",
  }, jumpDuration * 2.0);
    setTimeout(() => {
    playSound("collectSFX");
    }, 1700);
}
const intensity = 0.8;
const mixueLights = [];
const cityLights = [];
const chatimeLights = [];
const mcdoLights = [];
const rectLight = new THREE.RectAreaLight( 0x11A3E4, 1.5, 13, 4.5 );
rectLight.position.set( 3, 16, -16.5 );
rectLight.lookAt( -5000, 0, 90 );
rectLight.userData.originalIntensity = 1.5;
scene.add( rectLight );
mixueLights.push(rectLight);
const rectLight2 = new THREE.RectAreaLight( 0xB7FF5B, 1.5, 6.8, 6.8 );
rectLight2.position.set( 19.3, 18.6, -2.3 );
rectLight2.lookAt( -5000, 0, 90 );
rectLight2.userData.originalIntensity = 1.5;
scene.add( rectLight2 );
mixueLights.push(rectLight2);
const rectLight4 = new THREE.RectAreaLight( 0xFFFFFF, 1.5, 8, 8 );
rectLight4.position.set( 13, 18, -79 );
rectLight4.lookAt( 0, 0, 90 );
rectLight4.userData.originalIntensity = 1.5;
scene.add( rectLight4 ); 
mixueLights.push(rectLight4);
const rectLight5 = new THREE.RectAreaLight( 0x6B6BA0, intensity , 20, 7 );
rectLight5.position.set( -97, 17.3, -26);
rectLight5.lookAt(-97, 20, 1000);
rectLight5.userData.originalIntensity = intensity ;
scene.add( rectLight5 );
cityLights.push(rectLight5);
const rectLight6 = new THREE.RectAreaLight( 0x86A5A5, intensity , 20, 7 );
rectLight6.position.set( -10, 17.3, -25);
rectLight6.lookAt(-10, 20, 1000);
rectLight6.userData.originalIntensity = intensity ;
scene.add( rectLight6 );
cityLights.push(rectLight6);
const rectLight7 = new THREE.RectAreaLight( 0x6286A5, intensity , 28, 7 );
rectLight7.position.set( 88, 17.3, -66);
rectLight7.lookAt(88, 20, 1000);
rectLight7.userData.originalIntensity = intensity ;
scene.add( rectLight7 );
cityLights.push(rectLight7);

const rectLight10 = new THREE.RectAreaLight( 0xFFFFFF, intensity * 0.3 , 15, 3 );
rectLight10.position.set( 82, 25.3, -66);
rectLight10.lookAt(82, 20, 1000);
rectLight10.userData.originalIntensity = intensity * 0.3 ;
scene.add( rectLight10 );
cityLights.push(rectLight10);
const spotLight1 = new THREE.SpotLight(0xFFD897, 1, 50, Math.PI / 4, 0.5, 2);
spotLight1.position.set(33.7, 33, 21.5);
spotLight1.target.position.set(33.7, 0, 17.5);
scene.add(spotLight1);
scene.add(spotLight1.target);
spotLight1.castShadow = false;
spotLight1.userData.originalIntensity = 1;
cityLights.push(spotLight1);
const spotLight2 = new THREE.SpotLight(0xFFD897, 1, 50, Math.PI / 4, 0.5, 2);
spotLight2.position.set(-25.7, 33, 21.5);
spotLight2.target.position.set(-25.7, 0, 17.5);
scene.add(spotLight2);
scene.add(spotLight2.target);
spotLight2.castShadow = false;
spotLight2.userData.originalIntensity = 1;
cityLights.push(spotLight2);

const rectLight11 = new THREE.RectAreaLight( 0xDA716D, 1.5, 3, 2.4 );
rectLight11.position.set( 14.8, 19, -7.4 );
rectLight11.lookAt( 14.8, 0, 1000 );
rectLight11.userData.originalIntensity = intensity * 2.5;
scene.add( rectLight11 );
chatimeLights.push(rectLight11);
const rectLight12 = new THREE.RectAreaLight( 0xDAA86D, 1.5, 3, 2.4 );
rectLight12.position.set( 4, 19, -7.4 );
rectLight12.lookAt( 4, -10, 1000 );
rectLight12.userData.originalIntensity = intensity * 2.5;
scene.add( rectLight12 );
chatimeLights.push(rectLight12); 

const rectLight14 = new THREE.RectAreaLight( 0xE4D45C, 1.5, 18, 2.4 );
rectLight14.position.set( -11, 20, -30 );
rectLight14.lookAt( 1000, 20, -20 );
rectLight14.userData.originalIntensity = intensity * 2.5;
scene.add( rectLight14 );
chatimeLights.push(rectLight14);
const rectLight15 = new THREE.RectAreaLight( 0xFF0000, 1, 3, 5 );
rectLight15.position.set( 8.3, 21.5, -26.3 );
rectLight15.lookAt( -1000, 22, -26.5 );
rectLight15.userData.originalIntensity = intensity * 2.5;
scene.add( rectLight15 );
mcdoLights.push(rectLight15);
const rectLight16 = new THREE.RectAreaLight( 0xFF0000, 1, 3, 5 );
rectLight16.position.set( 8.3, 21.5, -14.3 );
rectLight16.lookAt( -1000, 22, -14.5 );
rectLight16.userData.originalIntensity = intensity * 2.5;
scene.add( rectLight16 );
mcdoLights.push(rectLight16);
const rectLight17 = new THREE.RectAreaLight( 0xFFFF00, 1, 3, 5 );
rectLight17.position.set( 8.3, 21.5, -67.1 );
rectLight17.lookAt( -1000, 22, -14.5 );
rectLight17.userData.originalIntensity = intensity * 2.5;
scene.add( rectLight17 );
mcdoLights.push(rectLight17);
const rectLight18 = new THREE.RectAreaLight( 0xFFFF00, 1, 3, 5 );
rectLight18.position.set( 8.3, 21.5, -55.2 );
rectLight18.lookAt( -1000, 22, -14.5 );
rectLight18.userData.originalIntensity = intensity * 2.5;
scene.add( rectLight18 );
mcdoLights.push(rectLight18);
const rectLight19 = new THREE.RectAreaLight( 0xFFFFFF, 2, 13, 3 );
rectLight19.position.set( -22, 21, -40 );
rectLight19.lookAt( 1000, 21, -40 );
rectLight19.userData.originalIntensity = intensity * 2.5;
scene.add( rectLight19 );
mcdoLights.push(rectLight19);
const rectLights = [...mixueLights, ...cityLights, ...chatimeLights, ...mcdoLights];
function turnOnMcdoLights() {
  mcdoLights.forEach(light => {
    light.intensity = light.userData.originalIntensity;
  });
}
function turnOffMcdoLights() {
  mcdoLights.forEach(light => {
    light.intensity = 0;
  });
}
function turnOnMcdoLightsFade() {
    mcdoLights.forEach(light => {
        gsap.to(light, {
            intensity: light.userData.originalIntensity,
            duration: 1.0,
            ease: "power2.inOut"
        });
    });
}
function turnOffMcdoLightsFade() {
    mcdoLights.forEach(light => {
        gsap.to(light, {
            intensity: 0,
            duration: 1.0,
            ease: "power2.inOut"
        });
    });
}
function turnOnChatimeLights() {
  chatimeLights.forEach(light => {
    light.intensity = light.userData.originalIntensity;
  });
}
function turnOffChatimeLights() {
  chatimeLights.forEach(light => {
    light.intensity = 0;
  });
}
function turnOnChatimeLightsFade() {
    chatimeLights.forEach(light => {
        gsap.to(light, {
            intensity: light.userData.originalIntensity,
            duration: 1.0,
            ease: "power2.inOut"
        });
    });
}
function turnOffChatimeLightsFade() {
    chatimeLights.forEach(light => {
        gsap.to(light, {
            intensity: 0,
            duration: 1.0,
            ease: "power2.inOut"
        });
    });
}
function turnOffMixueLightsFade() {
    mixueLights.forEach(light => {
        gsap.to(light, {
            intensity: 0,
            duration: 1.0,
            ease: "power2.inOut"
        });
    });
}
function turnOffCityLightsFade() {
    cityLights.forEach(light => {
        gsap.to(light, {
            intensity: 0,
            duration: 1.0,
            ease: "power2.inOut"
        });
    });
}
function turnOnMixueLightsFade() {
    mixueLights.forEach(light => {
        gsap.to(light, {
            intensity: light.userData.originalIntensity,
            duration: 1.0,
            ease: "power2.inOut"
        });
    });
}
function turnOnCityLightsFade() {
    cityLights.forEach(light => {
        gsap.to(light, {
            intensity: light.userData.originalIntensity,
            duration: 1.0,
            ease: "power2.inOut"
        });
    });
}
function turnOffMixueLights() {
    mixueLights.forEach(light => {
        light.intensity = 0;
    });
}
function turnOffCityLights() {
    cityLights.forEach(light => {
        light.intensity = 0;
    });
}
function turnOnMixueLights() {
    mixueLights.forEach(light => {
        light.intensity = light.userData.originalIntensity;
    });
}
function turnOnCityLights() {
    cityLights.forEach(light => {
        light.intensity = light.userData.originalIntensity;
    });
}
rectLights.forEach(light => {
    light.userData.originalIntensity = light.intensity;
});
function lightOn() {
  if (day === false) {
    if (frommixue === true) {
      turnOnMixueLights();
    } else if (fromchatime === true) {
      turnOnChatimeLights();
    } else if (frommcdo === true) {
      turnOnMcdoLights();
    }
  }
  if (frommixue === true) {
    lightObjects.forEach(lightName => {
      const lightMesh = scene.getObjectByName(lightName);
      const original = originalMaterials[lightName];
      if (lightMesh && lightMesh.material && original) {
        if (Array.isArray(lightMesh.material)) {
          lightMesh.material.forEach((mat, index) => {
            if (original[index]) {
              mat.color.setRGB(original[index].color.r, original[index].color.g, original[index].color.b);
              if (mat.emissive) {
                mat.emissive.setRGB(original[index].emissive.r, original[index].emissive.g, original[index].emissive.b);
              }
              mat.emissiveIntensity = original[index].emissiveIntensity;
              mat.needsUpdate = true;
            }
          });
        } else {
          lightMesh.material.color.setRGB(original.color.r, original.color.g, original.color.b);
          if (lightMesh.material.emissive) {
            lightMesh.material.emissive.setRGB(original.emissive.r, original.emissive.g, original.emissive.b);
          }
          lightMesh.material.emissiveIntensity = original.emissiveIntensity;
          lightMesh.material.needsUpdate = true;
        }
      }
    });
  } 
  else if (fromchatime === true) {
    forceLightObjectsRestore();
  } else if (frommcdo === true) {
    forceLightObjectsRestore3();
  }
}
function lightOff() {
  if (frommixue === true) {
    turnOffMixueLights();
  } else if (fromchatime === true) {
    turnOffChatimeLights();
  } else if (frommcdo === true) {
    turnOffMcdoLights();
  } else {
    turnOffCityLights();
  }
  if (frommixue === true) {
    lightObjects.forEach(lightName => {
      const lightMesh = scene.getObjectByName(lightName);
      if (lightMesh && lightMesh.material) {
        if (Array.isArray(lightMesh.material)) {
          lightMesh.material.forEach(mat => {
            mat.color.setRGB(0, 0, 0);
            if (mat.emissive) {
              mat.emissive.setRGB(0, 0, 0);
            }
            mat.emissiveIntensity = 0;
            mat.needsUpdate = true;
          });
        } else {
          lightMesh.material.color.setRGB(0, 0, 0);
          if (lightMesh.material.emissive) {
            lightMesh.material.emissive.setRGB(0, 0, 0);
          }
          lightMesh.material.emissiveIntensity = 0;
          lightMesh.material.needsUpdate = true;
        }
      }
    });
  } 
  if (fromchatime === true) {
  forceLightObjectsBlack();
  }
  if (frommcdo === true) {
    forceLightObjectsBlack();
  }
}
function forceLightObjectsBlack() {
  if (fromchatime === true) {
  lightObjects2.forEach(lightName => {
    const obj = scene.getObjectByName(lightName);
    if (obj) {
      if (obj.material) {
        setToBlack(obj);
      }
      obj.traverse(child => {
        if (child.material && child !== obj) {
          setToBlack(child);
        }
      });
    }
  });
} else if (frommcdo === true) {
  lightObjects3.forEach(lightName => {
    const obj = scene.getObjectByName(lightName);
    if (obj) {
      if (obj.material) {
        setToBlack(obj);
      }
      obj.traverse(child => {
        if (child.material && child !== obj) {
          setToBlack(child);
        }
      });
    }
  });
}
}
  function setToBlack(object) {
    if (Array.isArray(object.material)) {
      object.material.forEach(mat => {
        mat.color.setRGB(0, 0, 0);
        if (mat.emissive) mat.emissive.setRGB(0, 0, 0);
        mat.emissiveIntensity = 0;
        mat.needsUpdate = true;
      });
    } else {
      object.material.color.setRGB(0, 0, 0);
      if (object.material.emissive) object.material.emissive.setRGB(0, 0, 0);
      object.material.emissiveIntensity = 0;
      object.material.needsUpdate = true;
    }
}
  function tapestop() {
    characterDance();
    if (frommixue === true) {
    setTimeout(() => {
        playSound("mixuemusicSFX");
        playSound("tapeSFX");
        hideSubtitle();
        characterNormal()
        isCharacterReady = true;
        tapeplaying = false;
        dancing = false;
        danceback();
        }, 21000);
  } else if (fromchatime === true) {
    setTimeout(() => {
        playSound("chatimemusicSFX");
        playSound("tapeSFX");
        hideSubtitle();
        characterNormal()
        isCharacterReady = true;
        tapeplaying = false;
        dancing = false;
        }, 46000);
  } else if (frommcdo === true) {
    setTimeout(() => {
        playSound("mcdomusicSFX");
        playSound("tapeSFX");
        hideSubtitle();
        stopSound("vr3SFX");
        characterNormal()
        isCharacterReady = true;
        tapeplaying = false;
        dancing = false;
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
function onClick() {
    if (intersectObject !== "") {
        if (["mixue", "grimace"].includes(intersectObject)) {
            jumpCharacter(intersectObject);
            if (!soundManager.isMuted) {
                playSound("jumpSFX");
            }
        } else if (["dove","bell","register","secret_icecream",
          "frog", "secret_apple", "bin", "garage", "ball", "panda",
          "crow","bell2","register2","secret_milktea","flowers",
           "secret_burger", "duck"].includes(intersectObject)) {
            if (isCharacterReady) {
        if (!soundManager.isMuted) {
          if (intersectObject === "dove") {
                playSound("birdSFX");
                playSound("flapSFX");
        jumpCharacter2(intersectObject);
                  } else if (intersectObject === "panda") {
                playSound("jumpSFX");
        jumpCharacter2(intersectObject);
          } else if (intersectObject === "crow") {
                playSound("crowSFX");
                playSound("flapSFX");
        jumpCharacter2(intersectObject);
                  } else if (intersectObject === "duck") {
                playSound("duckSFX");
                playSound("flapSFX");
        jumpCharacter3(intersectObject);
          } else if (intersectObject === "bell" || intersectObject === "bell2") {
                playSoundWithVolume("bellSFX");
        jumpCharacter2(intersectObject);
          } else if (intersectObject === "register" || intersectObject === "register2") {
                playSound("moneySFX");
        jumpCharacter2(intersectObject);
          } else if (intersectObject === "secret_icecream") {
                playSound("machineSFX");
        shake(intersectObject);
        if (itemicecream === false) {
        secretreveal("item_icecream");
                }
                itemicecream = true;
          } else if (intersectObject === "secret_milktea") {
                playSound("clickSFX");
                secretrevealmilktea(intersectObject);
                if (itemmilktea === false) {
                  secretreveal("item_milktea");
                }
                itemmilktea = true;
          } else if (intersectObject === "secret_apple") {
                playSound("bushSFX");
                shake(intersectObject);
                if (itemapple === false) {
                  secretreveal("item_apple");
                }
                itemapple = true;
          } else if (intersectObject === "secret_burger") {
                playSound("clickSFX");
                secretrevealburger(intersectObject);
                if (itemburger === false) {
                secretreveal("item_burger");
                }
                itemburger = true;
          }else if (intersectObject === "frog") {
            if (characteronbike === false) {
                chaseCharacter();
            } else {
              characterNormal();
            characteronbike = false;
                chaseCharacter();
            }
          } else if (intersectObject === "flowers") {
                playSound("magicSFX");
        jumpCharacter2(intersectObject);
            } else if (intersectObject === "bin") {
                binopen(intersectObject);
            playSound("closeSFX");
            setTimeout(() => {
            playSound("closeSFX");
            }, 2000);
            } else if (intersectObject === "garage") {
                garageopen(intersectObject);
                playSound("garageSFX");
                setTimeout(() => {
                playSound("closeSFX");
                }, 2500);
                if (showBike === false) {
                    setTimeout(() => {
                    movebike("the_bike");
                    showBike = true;
                    }, 800);
                }
              } else if (intersectObject === "ball") {
                playSound("jumpSFX");
                jumpCharacter2(intersectObject);
              }
        }
        isCharacterReady = false;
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
    if (isCharacterReady) {
      if (isGuest === false) {
        showPhone(intersectObject);
        if (!soundManager.isMuted) {
            playSound("phoneSFX");
        }
        isCharacterReady = false;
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
            if (isCharacterReady) {
        isCharacterReady = false;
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
            if (isCharacterReady) {
              if (isGuest === false) {
            showModal(intersectObject);
            if (!soundManager.isMuted) {
                playSound("paperSFX");
                }
            isCharacterReady = false;
            } else {
                notforguest();
          }
        }
        } else if (["speaker","speaker2","speaker3"].includes(intersectObject)){
            if (!soundManager.isMuted) {
                playSound("phoneSFX");
              if (!sounds.mixuemusicSFX.playing() && ["speaker"].includes(intersectObject)) {
                playSound("mixuemusicSFX");
              } else if (!sounds.chatimemusicSFX.playing() && ["speaker2"].includes(intersectObject)) {
                playSound("chatimemusicSFX");
              } else if (!sounds.mcdomusicSFX.playing() && ["speaker3"].includes(intersectObject)) {
                playSound("mcdomusicSFX");
              } else {
                stopSound("mixuemusicSFX");
                stopSound("chatimemusicSFX");
                stopSound("mcdomusicSFX");
              }
            }
        } else if (["bike"].includes(intersectObject)) {
          if (isCharacterReady === true) {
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
     } else {
      console.log("No valid object clicked or not ready.");
     }
          console.log(intersectObject);
   }
 }
function showSubtitle(subtitleId) {
    if (subtitles[subtitleId]) {
        subtitleElement.textContent = subtitles[subtitleId].text;
        subtitleElement.classList.remove('hidden');
        subtitleElement.classList.add('show');
    }
}
function hideSubtitle() {
    subtitleElement.classList.remove('show');
    setTimeout(() => {
        subtitleElement.classList.add('hidden');
    }, 500);
}
function onPointerMove( event ) {
	pointer.x = ( event.clientX / window.innerWidth ) * 2 - 1;
	pointer.y = - ( event.clientY / window.innerHeight ) * 2 + 1;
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
        updateCollisionOctree();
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
                playSound("ambientSFX");
            } else if (day === false) {
                playSound("nightambientSFX");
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
        updateCollisionOctree();
        cameraFlip();
        turnOffCityLights()
        if (switch_one === false && day === false) {
            turnOnMixueLights()
        }
        if (!soundManager.isMuted) {
            playSound("mixuemusicSFX");
            stopSound("ambientSFX");
            stopSound("nightambientSFX");
        }
        showSubtitle("subtitle_mixue");
        setTimeout(() => {
            hideSubtitle();
        }, 1000);
        goin();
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
        updateCollisionOctree();
        cameraFlip2();
        turnOffCityLights()
        if (switch_two === false && day === false) {
            turnOnChatimeLights()
        }
        if (!soundManager.isMuted) {
            playSound("chatimemusicSFX");
            stopSound("ambientSFX");
            stopSound("nightambientSFX");
        }
        showSubtitle("subtitle_chatime");
        setTimeout(() => {
            hideSubtitle();
        }, 1000);
        goin();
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
        updateCollisionOctree();
        goin();
        cameraFlip2();
        turnOffCityLights()
        if (switch_three === false && day === false) {
            turnOnMcdoLights()
        }
        if (!soundManager.isMuted) {
            playSound("mcdomusicSFX");
            stopSound("ambientSFX");
            stopSound("nightambientSFX");
        }
        showSubtitle("subtitle_mcdo");
        setTimeout(() => {
            hideSubtitle();
        }, 1000);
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
function fastFadeBlack(callback, fadeInDuration = 170, fadeOutDuration = 250) {
    fadeOverlay.classList.add('active');
    setTimeout(() => {
        if (callback) {
            callback();
        }
        setTimeout(() => {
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
        if (!sounds.ambientSFX.playing()) {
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
        if (!sounds.nightambientSFX.playing()) {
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
        playerVelocity.y -= GRAVITY * 0.035;
    }
    playerCollider.translate(playerVelocity.clone().multiplyScalar(0.035));
    playerCollisions();
    character.instance.position.copy(playerCollider.start);
    character.instance.position.y -= CAPSULE_RADIUS;
    let rotationDiff = ((((targetRotation - character.instance.rotation.y) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    let rotationSpeed = characteronbike && isChangingDirection ? 0.2 : 0.15;
    character.instance.rotation.y += rotationDiff * rotationSpeed;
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
    if (dancing === true) {
    characterNormalMesh.position.copy(characterDanceMesh.position);
    characterNormalMesh.rotation.copy(characterSitMesh.rotation);
    characterNormalMesh.scale.copy(characterDanceMesh.scale);
    } else if (characteronbike === true) {
      characterNormalMesh.position.copy(thebikemesh.position).add(new THREE.Vector3(0, 5, 0));
      characterNormalMesh.rotation.copy(thebikemesh.rotation);
      characterNormalMesh.scale.copy(thebikemesh.scale);
    } else {
    characterNormalMesh.position.copy(characterSitMesh.position);
    characterNormalMesh.rotation.copy(characterSitMesh.rotation);
    characterNormalMesh.scale.copy(characterSitMesh.scale);
    }
    characterNormalMesh.visible = true;
    petOnCharacterBike.visible = false
    CharacterOnBike.visible = false;
    characterSitMesh.visible = false;
    characterDanceMesh.visible = false;
    character.instance = characterNormalMesh;
    playerCollider.start.copy(characterNormalMesh.position).add(new THREE.Vector3(0, CAPSULE_RADIUS, 0));
    playerCollider.end.copy(characterNormalMesh.position).add(new THREE.Vector3(0, CAPSULE_HEIGHT, 0));
}
function smoothSetZoom(targetZoom, duration = 0.5) {
    if (zoomTween && zoomTween.kill) zoomTween.kill();
    if (typeof gsap !== "undefined") {
        zoomTween = gsap.to(camera, {
            zoom: targetZoom,
            duration: duration,
            ease: "power2.out",
            onUpdate: function() {
                camera.updateProjectionMatrix();
            }
        });
    } else {
        const startZoom = camera.zoom;
        const startTime = performance.now();
        function animateZoom(now) {
            const elapsed = (now - startTime) / 1000;
            const t = Math.min(elapsed / duration, 1);
            camera.zoom = startZoom + (targetZoom - startZoom) * t;
            camera.updateProjectionMatrix();
            if (t < 1) requestAnimationFrame(animateZoom);
        }
        requestAnimationFrame(animateZoom);
    }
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
let dancing = false;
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
    if (event.key === "z" && !isZooming) {
        isZooming = true;
        smoothSetZoom(zoomedInValue, 0.5);
    }
    if (event.key.toLowerCase() === "e" && characteronbike === true) {
      playSound("bikebellSFX");
    }
    if (event.key.toLowerCase() === "c" && dancing === false && characteronbike === false) {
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
    if (!character.instance) return;
    const jumpDuration = 0.4;
    const t1 = gsap.timeline();
    t1.to(character.instance.scale, {
        x: 0.75,
        y: 0.60,
        z: 0.95,
        duration: jumpDuration * 0.1,
        ease: "power2.out",
    });
    t1.to(character.instance.scale, {
        x: 0.55,
        y: 0.80,
        z: 0.75,
        duration: jumpDuration * 0.3,
        ease: "power2.inout",
    });
    t1.to(character.instance.scale, {
        x: 0.65,
        y: 0.65,
        z: 0.87,
        duration: jumpDuration * 0.3,
        ease: "power1.in",
    });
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
    if (event.key === "z" && isZooming) {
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
function handleMovement() {
    if (!character.instance) return;
    const currentTime = Date.now();
    const canJump = currentTime - lastJumpTime > JUMP_COOLDOWN;
    let isMoving = false;
    let soundPlayed = false;
    const bikeMaxSpeed = MOVE_SPEED * 2;
    const walkSpeed = MOVE_SPEED;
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
        bikeAccelerating = false;
    } else {
        bikeBraking = false;
    }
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
        if (isMoving && !bikeLastMoving && !bikeBraking) {
            bikeAccelerating = true;
            bikeDecelerating = false;
        } 
        else if (!isMoving && bikeLastMoving) {
            bikeDecelerating = true;
            bikeAccelerating = false;
            lastMoveDirection.copy(currentMoveDirection);
        }
        bikeLastMoving = isMoving;
        if (isMoving) {
            lastMoveDirection.copy(currentMoveDirection);
        }
        if (isMoving && !bikeBraking) {
            if (isChangingDirection && bikeAcceleration > 0.5) {
                bikeAcceleration *= 0.98;
            } else {
                bikeAcceleration += 0.01;
                if (bikeAcceleration >= 1.0) {
                    bikeAcceleration = 1.0;
                }
            }
            bikeAccelerating = bikeAcceleration < 1.0;
        } 
        else if (bikeBraking && bikeAcceleration > 0) {
            bikeAcceleration -= 0.04;
            if (bikeAcceleration <= 0) {
                bikeAcceleration = 0;
            }
        }
        else if (!isMoving && bikeDecelerating && !bikeBraking) {
            bikeAcceleration -= 0.015;
            if (bikeAcceleration <= 0) {
                bikeAcceleration = 0;
                bikeDecelerating = false;
            }
        }
        bikeCurrentSpeed = bikeMaxSpeed * bikeAcceleration;
        if (!soundManager.isMuted) {
            if (bikeCurrentSpeed > 0.5 && !bikeSoundPlaying) {
                playSound("bikeSFX");
                bikeSoundPlaying = true;
            } 
            else if (bikeCurrentSpeed <= 0.5 && bikeSoundPlaying) {
                stopSound("bikeSFX");
                bikeSoundPlaying = false;
            }
        }
    } else {
        if (bikeSoundPlaying && !soundManager.isMuted) {
            stopSound("bikeSFX");
            bikeSoundPlaying = false;
        }
    }
    if (isMoving && (!bikeBraking || !characteronbike)) {
        const currentSpeed = characteronbike ? bikeCurrentSpeed : walkSpeed;
        playerVelocity.z = currentMoveDirection.y * currentSpeed;
        playerVelocity.x = currentMoveDirection.x * currentSpeed;
        targetRotation = Math.atan2(playerVelocity.z, -playerVelocity.x);
        if (character.instance && playerOnFloor && !characteronbike && currentTime - lastMoveTime > MOVE_COOLDOWN) {
            addSqueezeAnimation();
            playerVelocity.y = JUMP_HEIGHT;
            if (!soundManager.isMuted && !soundPlayed) {
                playSound("jump2SFX");
            }
            lastMoveTime = currentTime;
        }
    } 
    else if (characteronbike && (bikeDecelerating || bikeBraking) && bikeCurrentSpeed > 0) {
        playerVelocity.z = lastMoveDirection.y * bikeCurrentSpeed;
        playerVelocity.x = lastMoveDirection.x * bikeCurrentSpeed;
    }
    if (characteronbike && bikeCurrentSpeed > 0.1 && playerOnFloor) {
        playerVelocity.y = 0.5;
    }
    if (characteronbike && bikeAcceleration > 0) {
        rotateWheels(bikeAcceleration); 
    }
}
function applyBrakeVisuals(intensity) {
    if (!characteronbike || !thebikemesh) return;
    const tiltAmount = intensity * 0.2;
    thebikemesh.rotation.z = tiltAmount;
}
function rotateWheels(speedFactor = 1.0) {
    const wheelNames = [
        "bike_wheel", "bike_wheel2",
        "Wheel_Front", "Wheel_Back",
        "wheel_front", "wheel_back"
    ];
    const speed = Math.sqrt(
        playerVelocity.x * playerVelocity.x + 
        playerVelocity.z * playerVelocity.z
    );
    const rotationSpeed = speed * 0.025;
    wheelNames.forEach(name => {
        const wheel = scene.getObjectByName(name);
        if (wheel) {
            wheel.rotation.z -= rotationSpeed;
        }
    });
    if (bikeBraking && bikeAcceleration > 0.1) {
        applyBrakeVisuals(bikeAcceleration);
    } else {
        if (CharacterOnBike) {
            CharacterOnBike.rotation.x = 0;
        }
    }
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
modalExitButton.addEventListener('click', hideModal);
phoneExitButton.addEventListener('click', hidePhone);
window.addEventListener('resize', HandleResize); 
window.addEventListener('click', onClick); 
window.addEventListener( 'pointermove', onPointerMove );  
window.addEventListener("keydown", onKeyDown); 
window.addEventListener("keyup", onKeyUp);
document.addEventListener('keydown', onKeyDown);
document.addEventListener('keyup', onKeyUp);
function animate() {
    handleMovement(); 
    updatePlayer();
    checkSecretFound(); 
    if(character.instance) {
        const targetCameraPosition = new THREE.Vector3(
            character.instance.position.x + cameraOffset.x, 
            cameraOffset.y, 
            character.instance.position.z + cameraOffset.z
        );
        camera.position.copy(targetCameraPosition);
        camera.lookAt(
            character.instance.position.x,
            camera.position.y - 40,
            character.instance.position.z
        );
    }
raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(intersectObjects);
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
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}

// Initialize sound manager
soundManager.init();

animate();
