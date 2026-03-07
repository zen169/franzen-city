# Content Pack Template

This folder is a template for creating content packs for Memory City.

---

## 📁 Folder Structure

```
your-content-pack/
├── config.json              <- Game configuration (REQUIRED)
├── models/
│   ├── main.glb             <- Main 3D model (REQUIRED)
│   ├── building_1.glb       <- Building interior (optional)
│   ├── building_2.glb       <- Building interior (optional)
│   ├── character_1.glb      <- Character model (optional)
│   └── character_2.glb      <- Additional character (optional)
├── media/
│   ├── building_media_1/    <- Photos for building 1
│   │   ├── phone_1.webp
│   │   └── phone_1.1.webp
│   ├── building_media_2/    <- Photos for building 2
│   ├── character/           <- Character selection images
│   │   ├── character_1_img.webp
│   │   └── character_1_img_bw.webp
│   └── favicon-96x96.png    <- Game icon
└── sfx/
    ├── building_music_1.ogg <- Background music per building
    ├── vr1.ogg              <- Voice recordings for tapes
    └── ...
```

---

## 📋 Required Files

1. **config.json** - Contains ALL game settings
2. **models/main.glb** - Your main 3D model

---

## 🎮 CONFIG.JSON - Complete Guide

### Game Info
```json
"game": {
  "name": "My Memory City",
  "version": "1.0.0",
  "title": "My Memory City",
  "description": "A 3D memory game",
  "favicon": "./media/favicon-96x96.png"
}
```

### UI Settings
```json
"ui": {
  "loginTitle": "Welcome to Memory City",
  "characterSelectTitle": "Select Character",
  "characterNames": {
    "main": "Character 1 Name",
    "character_2": "Character 2 Name"
  }
}
```

### User Accounts
```json
"users": {
  "user_1": {
    "name": "Display Name",
    "username": "login_name",
    "password": "secret123",
    "character": "Character"
  },
  "user_2": {
    "name": "Partner Name",
    "username": "partner",
    "password": "password456",
    "character": "Character"
  }
}
```

### Models Configuration
```json
"models": {
  "main": "models/main.glb",
  "buildings": {
    "building_1": "models/building_1.glb",
    "building_2": "models/building_2.glb",
    "building_3": "models/building_3.glb"
  },
  "characters": {
    "main": {
      "model": "models/character_1.glb",
      "image": "media/character/character_1_img.webp",
      "imageBW": "media/character/character_1_img_bw.webp",
      "name": "Character 1"
    },
    "character_2": {
      "model": "models/character_2.glb",
      "image": "media/character/character_2_img.webp",
      "imageBW": "media/character/character_2_img_bw.webp",
      "name": "Character 2"
    }
  },
  "bike": "the_bike"
}
```

### Buildings Configuration
```json
"buildings": {
  "building_1": {
    "name": "Coffee Shop",
    "subtitle": "Coffee Shop / Downtown",
    "model": "models/building_1.glb",
    "music": "building_music_1SFX",
    "enterSound": "chimeSFX",
    "exitSound": "chimeSFX",
    "radius": 3,
    "exitRadius": 2,
    "cameraFlip": true,
    "spawnPosition": { "x": 0, "y": 2, "z": 0 },
    "exitPosition": { "x": 0, "y": 13, "z": 5 }
  },
  "building_2": {
    "name": "Restaurant",
    "subtitle": "Restaurant / Main St",
    "model": "models/building_2.glb",
    "music": "building_music_2SFX",
    "comingSoon": false
  }
}
```

### Interactive Objects
```json
"interactiveObjects": {
  "characters": {
    "character_1": { "sound": "jumpSFX", "animation": "jump" },
    "character_2": { "sound": "jumpSFX", "animation": "jump" }
  },
  
  "animals": {
    "animal_1": { "sounds": ["birdSFX", "flapSFX"], "animation": "jumpFly" },
    "animal_2": { "sounds": ["crowSFX", "flapSFX"], "animation": "jumpFly" }
  },
  
  "items": {
    "item_1": { "sound": "bellSFX", "animation": "jumpFly" },
    "item_2": { "sound": "moneySFX", "animation": "jumpFly" }
  },
  
  "secrets": {
    "secret_1": { "sound": "bushSFX", "animation": "shake", "reveals": "collectible_1" },
    "secret_2": { "sound": "clickSFX", "animation": "revealRotate", "reveals": "collectible_2" }
  },
  
  "tapes": {
    "b1_tape_1": { 
      "clickSound": "tapeSFX", 
      "voiceover": "vr1SFX", 
      "subtitle": "subtitle_tape_1", 
      "duration": 21000 
    }
  },
  
  "notes": {
    "b1_note_1": { "sound": "paperSFX", "requiresLogin": true }
  },
  
  "phones": {
    "b1_phone_1": { "sound": "phoneSFX", "requiresLogin": true }
  },
  
  "special": {
    "pet_1": { "sound": "clickSFX", "animation": "followCharacter" },
    "bin_1": { "sound": "closeSFX", "animation": "binOpen" },
    "garage_1": { "sound": "garageSFX", "animation": "garageOpen", "reveals": "vehicle_1" }
  }
}
```

### Animals & NPCs (Idle Animations)
```json
"animals": {
  "animal_1": {
    "name": "Bird",
    "meshName": "dove",
    "sound": "birdSFX",
    "idle": true,
    "idleIntensity": 0.02
  },
  "companion_1": {
    "name": "Pet",
    "meshName": "frog",
    "sound": "frogSFX",
    "canFollow": true,
    "idle": true,
    "idleIntensity": 0.015,
    "follow": {
      "minDistance": 1.5,
      "maxDistance": 15,
      "speed": 4
    }
  }
}
```

```json
"npcs": {
  "npc_1": {
    "name": "Mascot",
    "meshName": "mascot",
    "sound": "jumpSFX",
    "animation": "jump",
    "idle": true,
    "idleIntensity": 0.03,
    "idleDuration": 1.6
  }
}
```

### Playable Character Settings
```json
"playableCharacters": {
  "idle": {
    "enabled": true,
    "duration": 1.4,
    "scaleY": 1.15,
    "scaleXZ": 0.97
  },
  "meshPatterns": {
    "base": "character_{n}",
    "sitting": "character_{n}_sit",
    "dancing": "character_{n}_dance",
    "biking": "character_{n}_bike",
    "danceHead": "character_{n}_dance_head"
  }
}
```

### Notes (Love Letters)
```json
"notes": {
  "b1_note_1": {
    "title": "My Letter",
    "color": "#ff6b6b",
    "content": "Line 1\nLine 2\nLine 3\n\nNew paragraph..."
  },
  "note_1": {
    "title": "Generic Note",
    "color": "#9b59b6",
    "content": "Content here..."
  }
}
```

### Phone Galleries
```json
"phones": {
  "b1_phone_1": {
    "title": "Photo Album 1",
    "date": "January 1, 2025 / Location Name",
    "photos": [
      { "src": "media/building_media_1/photo1.webp", "fullsize": "media/building_media_1/photo1.webp" },
      { "src": "media/building_media_1/photo2.webp", "fullsize": "media/building_media_1/photo2.webp" }
    ]
  }
}
```

### Subtitles
```json
"subtitles": {
  "subtitle_main": "Welcome to the Main Area",
  "subtitle_building_1": "Coffee Shop / Downtown",
  "subtitle_building_2": "Restaurant / Main St",
  "subtitle_tape_1": "♪  Song Name  -  Artist  ♪",
  "subtitle_secretfound": "You found all secrets!",
  "subtitle_guest": "Login required for this feature"
}
```

### Custom Sounds
```json
"sounds": {
  "building_music_1": { "file": "sfx/building_music_1.ogg", "volume": 0.15, "loop": true },
  "building_music_2": { "file": "sfx/building_music_2.ogg", "volume": 0.15, "loop": true },
  "vr1": { "file": "sfx/vr1.ogg", "volume": 0.3 },
  "vr2": { "file": "sfx/vr2.ogg", "volume": 0.3 }
}
```

### What's New Panel
```json
"whatsNew": [
  {
    "version": "v1.0.0",
    "items": [
      "🏢 <strong>Feature 1</strong> - Description",
      "🎵 <strong>Feature 2</strong> - Description",
      "🚲 <strong>Feature 3</strong> - Description"
    ]
  }
]
```

---

## 🎨 3D Model Naming Conventions

### Character Meshes (in GLB)
| Mesh Name | Description |
|-----------|-------------|
| `character_1` | Main character standing pose |
| `character_1_sit` | Sitting pose |
| `character_1_dance` | Dancing pose |
| `character_1_bike` | On bike pose |
| `character_1_dance_head` | Head for dance animation |
| `character_2` | Second character |
| `character_2_sit` | etc... |

### Building Triggers
| Mesh Name | Description |
|-----------|-------------|
| `enter_building_1` | Clickable to enter building 1 |
| `enter_building_2` | Clickable to enter building 2 |
| `exit_building_1` | Exit trigger inside building |

### Interactive Objects
| Pattern | Example | Description |
|---------|---------|-------------|
| `b{n}_note_{x}` | `b1_note_1` | Note in building 1 |
| `b{n}_phone_{x}` | `b1_phone_1` | Phone in building 1 |
| `b{n}_tape_{x}` | `b1_tape_1` | Tape in building 1 |
| `b{n}_item_{x}` | `b1_item_1` | Item in building 1 |
| `b{n}_secret_{x}` | `b1_secret_1` | Secret in building 1 |
| `b{n}_switch_{x}` | `b1_switch_1` | Light switch in building |
| `b{n}_screen_{x}` | `b1_screen_1` | Screen (controlled by switch) |
| `animal_{x}` | `animal_1` | Clickable animal |
| `npc_{x}` | `npc_1` | Non-playable character |
| `collectible_{x}` | `collectible_1` | Revealed by secrets |

### Colliders
| Mesh Name | Description |
|-----------|-------------|
| `main_collider` | Ground collision mesh (invisible) |
| `b{n}_collider` | Building collision mesh |

---

## 🎬 Animation Types

Use these in your config for `animation` field:

| Animation | Description |
|-----------|-------------|
| `jump` | Simple bounce |
| `jumpFly` | Jump and fly away |
| `jumpFly2` | Different fly pattern |
| `shake` | Shake in place |
| `revealRotate` | Rotate to reveal (like opening lid) |
| `revealSlide` | Slide to reveal (like drawer) |
| `binOpen` | Open like trash bin lid |
| `garageOpen` | Open like garage door |
| `chase` | Companion chases character |
| `followCharacter` | Follow the player |

---

## 🔊 Default Sound Effects

These sounds are built into the game engine:

| Sound Name | Description |
|------------|-------------|
| `jumpSFX` | Character jump |
| `clickSFX` | UI click |
| `paperSFX` | Paper rustle |
| `phoneSFX` | Phone pickup |
| `tapeSFX` | Tape player |
| `bushSFX` | Bush shake |
| `birdSFX` | Bird chirp |
| `crowSFX` | Crow caw |
| `duckSFX` | Duck quack |
| `flapSFX` | Wing flap |
| `bellSFX` | Bell ring |
| `moneySFX` | Coin sound |
| `magicSFX` | Magic sparkle |
| `errorSFX` | Error beep |
| `collectSFX` | Item collected |
| `chimeSFX` | Door chime |
| `closeSFX` | Door close |
| `garageSFX` | Garage open |
| `bikebellSFX` | Bike bell |
| `ambientSFX` | Ambient city sounds |
| `windSFX` | Wind sound |

---

## ✅ Checklist

- [ ] Create `config.json` with all settings
- [ ] Add `models/main.glb` with named meshes
- [ ] Add building models (`models/building_1.glb`, etc.)
- [ ] Add character models (`models/character_1.glb`, etc.)
- [ ] Add photos to `media/` folders
- [ ] Add character selection images
- [ ] Add custom music to `sfx/`
- [ ] Add voice recordings for tapes
- [ ] Test all interactive objects
- [ ] Test all building entrances/exits
- [ ] Test all photo galleries
- [ ] Test all notes open correctly
- [ ] Test character selection

---

## 💡 Tips

1. **Photos**: Use WebP format for smaller file sizes
2. **Models**: Keep under 50MB for faster loading
3. **Naming**: Match mesh names in GLB to config keys exactly
4. **Testing**: Use browser console (F12) to see errors
5. **Idle**: Set `idle: false` to disable breathing animation for specific NPCs/animals
6. **Sounds**: Custom sounds go in `sfx/` folder, reference with `SFX` suffix in config

---

## 🚀 Quick Start

1. Copy this entire `content-pack-template` folder
2. Rename it to your content pack name
3. Edit `config.json` with your content
4. Replace models in `models/` folder
5. Add your photos to `media/` subfolders
6. Add custom sounds to `sfx/`
7. Run the game and select your content pack folder!
