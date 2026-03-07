# Memory City - Customization Guide

This guide explains how to create a personalized memory game for clients using the modular config system.

## Quick Start

1. Copy the base game files
2. Edit `config.json` with your client's content
3. Replace media files in the `media/` folder
4. Create your 3D models (city + buildings)

---

## Generic Naming Convention

The engine uses generic names so clients can create any content. **The code reads from config - no hardcoded names!**

| Category | 3D Model Name | Config Section | Description |
|----------|---------------|----------------|-------------|
| **Buildings** | `enter_1`, `exit_1` | `locations.building_1` | Building entries/exits |
| **Characters** | `character_1`, `character_2` | `interactiveObjects.characters` | Jumpable main characters |
| **Animals** | `animal_1`, `animal_2` | `interactiveObjects.animals` | Flying/jumping creatures |
| **Items** | `item_1`, `item_2` | `interactiveObjects.items` | Interactive clickable items |
| **Secrets** | `secret_1`, `secret_2` | `interactiveObjects.secrets` | Hidden collectible triggers |
| **Collectibles** | `collectible_1` | `interactiveObjects.collectibles` | Items revealed by secrets |
| **Tapes** | `tape_1`, `tape_2` | `interactiveObjects.tapes` | Music with voiceovers |
| **Notes** | `note_1`, `note_2` | `interactiveObjects.notes` + `notes` | Readable letters/poems |
| **Phones** | `phone_1`, `phone_2` | `interactiveObjects.phones` + `phones` | Photo galleries |
| **Special** | `pet_1`, `bin_1`, `garage_1`, `vehicle_1` | `interactiveObjects.special` | Unique behaviors |
| **Triggers** | `Trigger_1`, `Trigger_welcome` | `triggers` | Zone-based actions |
| **Lights** | `Light_1`, `Light_sign_1` | `lights` | Dynamic lighting |
| **Switches** | `switch_1`, `switch_2` | Building config | Light toggles |

**To add more objects:** Simply add more entries in config (e.g., `tape_4`, `animal_5`) and name the 3D object to match.

---

## Separate Building Models (Optimized)

Each building can have its own GLB model for better performance:

```
models/
├── city.glb          # Main city (exterior only)
├── building_1.glb    # Interior of building 1
├── building_2.glb    # Interior of building 2
└── building_3.glb    # Interior of building 3
```

When player enters `enter_building_1`, the city model is hidden and `building_1.glb` is loaded.

---

## Config.json Structure

### Game Info
```json
{
  "game": {
    "name": "Your City Name",
    "title": "Page Title",
    "version": "1.0.0",
    "description": "A personal memory game for [Client Name]"
  }
}
```

### Users (Login Credentials)
```json
{
  "users": {
    "user_1": {
      "username": "username1",
      "password": "password1",
      "name": "Display Name"
    },
    "user_2": {
      "username": "username2",
      "password": "password2",
      "name": "Display Name"
    }
  }
}
```

### 3D Models
```json
{
  "models": {
    "city": "city.glb"
  }
}
```

### Buildings (Separate GLB per building)
```json
{
  "buildings": {
    "building_1": {
      "name": "Building Name",
      "model": "building_1.glb",
      "subtitle": "Welcome message",
      "music": "music_1",
      "enterSound": "chimeSFX",
      "exitSound": "chimeSFX",
      "radius": 3,
      "spawnPosition": { "x": 0, "y": 0, "z": 0 },
      "exitPosition": { "x": 10, "y": 0, "z": 0 }
    }
  }
}
```

### Interactive Objects (Data-Driven Click Handlers)

All clickable objects in your game are configured here. The code reads from this config instead of using hardcoded names. Name objects in your 3D model with generic names like `character_1`, `animal_1`, `tape_1`, etc.

#### Characters (Jumpable main characters)
```json
{
  "interactiveObjects": {
    "characters": {
      "_comment": "Main jumpable characters",
      "character_1": { "sound": "jumpSFX", "animation": "jump" },
      "character_2": { "sound": "jumpSFX", "animation": "jump" }
    }
  }
}
```

#### Animals (Flying/jumping creatures)
```json
{
  "animals": {
    "_comment": "Animals that fly/jump when clicked",
    "animal_1": { "sounds": ["birdSFX", "flapSFX"], "animation": "jumpFly" },
    "animal_2": { "sounds": ["crowSFX", "flapSFX"], "animation": "jumpFly" },
    "animal_3": { "sounds": ["duckSFX", "flapSFX"], "animation": "jumpFly2" },
    "animal_4": { "sound": "jumpSFX", "animation": "jumpFly" }
  }
}
```

#### Items (Interactive objects)
```json
{
  "items": {
    "_comment": "Interactive items with animations",
    "item_1": { "sound": "bellSFX", "animation": "jumpFly", "volumeVariant": true },
    "item_2": { "sound": "moneySFX", "animation": "jumpFly" },
    "item_3": { "sound": "magicSFX", "animation": "jumpFly" }
  }
}
```

#### Secrets (Collectible triggers)
```json
{
  "secrets": {
    "_comment": "Hidden items that reveal collectibles",
    "secret_1": { "sound": "bushSFX", "animation": "shake", "reveals": "collectible_1" },
    "secret_2": { "sound": "machineSFX", "animation": "shake", "reveals": "collectible_2" }
  }
}
```

#### Tapes (Music with voiceovers)
```json
{
  "tapes": {
    "_comment": "Music tapes that play voiceovers",
    "tape_1": { 
      "clickSound": "tapeSFX", 
      "voiceover": "vr1SFX", 
      "subtitle": "subtitle_tape_1", 
      "duration": 21000 
    },
    "tape_2": { 
      "clickSound": "tapeSFX", 
      "voiceover": "vr2SFX", 
      "subtitle": "subtitle_tape_2", 
      "duration": 46000 
    }
  }
}
```

#### Notes (Readable letters/poems)
```json
{
  "notes": {
    "_comment": "Objects that open note modals",
    "note_1": { "sound": "paperSFX", "requiresLogin": true },
    "note_2": { "sound": "paperSFX", "requiresLogin": true }
  }
}
```

#### Phones (Photo galleries)
```json
{
  "phones": {
    "_comment": "Objects that open photo galleries",
    "phone_1": { "sound": "phoneSFX", "requiresLogin": true },
    "phone_2": { "sound": "phoneSFX", "requiresLogin": true }
  }
}
```

#### Special Objects (Unique behaviors)
```json
{
  "special": {
    "_comment": "Objects with special/unique behaviors",
    "pet_1": { "sound": "clickSFX", "animation": "followCharacter", "magicSound": "magicSFX" },
    "companion_1": { "sound": "none", "animation": "chase" },
    "bin_1": { "sound": "closeSFX", "animation": "binOpen", "soundDelay": 2000 },
    "garage_1": { 
      "sound": "garageSFX", 
      "closeSound": "closeSFX", 
      "animation": "garageOpen", 
      "reveals": "vehicle_1", 
      "revealDelay": 800 
    },
    "vehicle_1": { "sound": "bikebellSFX", "animation": "toggleBike" }
  }
}
```

#### Animation Types
| Animation | Description |
|-----------|-------------|
| `jump` | Character jumps in place |
| `jumpFly` | Object jumps and flies away (birds) |
| `jumpFly2` | Alternative fly animation (ducks) |
| `shake` | Object shakes (secrets) |
| `secretMilktea` | Custom milktea reveal |
| `secretBurger` | Custom burger reveal |
| `binOpen` | Bin opens and closes |
| `garageOpen` | Garage door animation |
| `chase` | Companion chases character |
| `followCharacter` | Pet follows character |
| `toggleBike` | Mount/dismount bike |

---

### Notes Content (Readable Letters/Messages)
The note content is separate from the interactiveObjects definition. Name should match (e.g., `note_1` in both).
```json
{
  "notes": {
    "note_1": {
      "title": "Note Title",
      "theme": "default",
      "content": "The note content with \\n for newlines.\\nPoem style works great!"
    },
    "note_2": {
      "title": "Second Note",
      "theme": "purple-theme",
      "content": "Different theme styling..."
    }
  }
}
```

Available themes: `default`, `purple-theme`, `yellow-theme` (or create custom CSS).

### Phone Albums Content (Photo Galleries)
Phone content is separate from interactiveObjects. Name should match (e.g., `phone_1` in both).
```json
{
  "phones": {
    "phone_1": {
      "title": "Album Title",
      "date": "Date / Location",
      "photos": [
        { "src": "./media/album1/photo1.webp", "fullsize": "./media/album1/photo1.webp" },
        { "src": "./media/album1/photo2.webp", "fullsize": "./media/album1/photo2.webp" }
      ]
    },
    "phone_2": {
      "title": "Second Album",
      "date": "Another Date",
      "photos": [...]
    }
  }
}
```

### Animals/Pets
```json
{
  "animals": {
    "1": {
      "name": "Pet Name",
      "sound": "animalSFX",
      "subtitle": "Pet reaction text",
      "canFollow": true,
      "follow": {
        "minDistance": 2,
        "maxDistance": 10,
        "speed": 3
      }
    }
  }
}
```

### Subtitles (Location Triggers)
```json
{
  "subtitles": {
    "Subtitle_ObjectName": "Text to display when player enters area"
  }
}
```

### Triggers (Dynamic Zone Actions)
Name objects in your 3D model as `Trigger_*` and define their behavior:

```json
{
  "triggers": {
    "Trigger_building_enter": {
      "action": "sequence",
      "radius": 5,
      "actions": [
        { "action": "cameraFlip" },
        { "action": "startMusic", "music": "buildingMusic" },
        { "action": "showSubtitle", "subtitle": "Welcome!" }
      ],
      "onExit": { "action": "stopMusic" }
    },
    "Trigger_building_exit": {
      "action": "cameraFlip2",
      "radius": 3
    },
    "Trigger_teleport": {
      "action": "teleport",
      "destination": { "x": 0, "y": 0, "z": 10 },
      "radius": 2
    }
  }
}
```

**Available trigger actions:**
| Action | Description | Parameters |
|--------|-------------|------------|
| `cameraFlip` | Flip camera angle (entering building) | - |
| `cameraFlip2` | Reset camera angle (exiting building) | - |
| `playSound` | Play a sound effect | `sound`: sound ID |
| `stopSound` | Stop a sound | `sound`: sound ID |
| `showSubtitle` | Show subtitle text | `subtitle`: text |
| `hideSubtitle` | Hide current subtitle | - |
| `startMusic` | Start location music | `music`: sound ID |
| `stopMusic` | Stop all location music | - |
| `teleport` | Teleport player | `destination`: {x,y,z} |
| `sequence` | Multiple actions | `actions`: array |
| `custom` | Custom callback | any properties |

### Sounds (Custom Audio)

Add custom music, voice recordings, and sound effects:

```json
{
  "sounds": {
    "ambient": { "file": "ambient.ogg", "volume": 0.25, "loop": true },
    "nightambient": { "file": "nightambient.ogg", "volume": 0.25, "loop": true },
    
    "building1music": { "file": "building1music.ogg", "volume": 0.15, "loop": true },
    "building2music": { "file": "building2music.ogg", "volume": 0.15, "loop": true },
    "building3music": { "file": "building3music.ogg", "volume": 0.15, "loop": true },
    
    "vr1": { "file": "vr1.ogg", "volume": 0.3 },
    "vr2": { "file": "vr2.ogg", "volume": 0.3 },
    "vr3": { "file": "vr3.ogg", "volume": 0.3 },
    
    "customsfx": { "file": "mysfx.ogg", "volume": 0.4 }
  }
}
```

**Sound file locations:**
- All sound files go in the `sfx/` folder
- Supported formats: `.ogg` (recommended), `.mp3`, `.wav`
- The sound name becomes `{name}SFX` in code (e.g., `"building1music"` → `"building1musicSFX"`)

**Sound types:**
| Type | Example | Usage |
|------|---------|-------|
| Background Music | `building1music` | Loops in buildings via `music` property |
| Ambient | `ambient`, `nightambient` | City day/night background |
| Voice Recording | `vr1`, `vr2`, `vr3` | Tape player voice overs |
| Sound Effects | `click`, `chime` | UI and interaction sounds |

**Built-in sounds (included in base game):**
- `clickSFX`, `chimeSFX`, `errorSFX`, `paperSFX`, `phoneSFX`
- `bellSFX`, `moneySFX`, `magicSFX`, `tapeSFX`
- `jumpSFX`, `bikebellSFX`, `bushSFX`, `flapSFX`
- `birdSFX`, `crowSFX`, `duckSFX`, `frogSFX`

You can override any built-in sound by adding it to your config.

### Lights (Dynamic Lighting)
Name objects in your 3D model as `Light_*` and define their properties:
```json
{
  "lights": {
    "Light_sign_1": {
      "type": "rectarea",
      "color": "#ff6600",
      "intensity": 5,
      "width": 8,
      "height": 3
    },
    "Light_inside_1": {
      "type": "point",
      "color": "#ffffee",
      "intensity": 2,
      "distance": 20
    }
  }
}
```

### Buildings (Entry/Exit Portals)
Name objects in your 3D model as `enter_building_*` and `exit_building_*`:
```json
{
  "buildings": {
    "enter_building_1": {
      "name": "Cafe",
      "subtitle": "Welcome to the cafe!",
      "music": "cafeMusic",
      "enterSound": "chimeSFX",
      "exitSound": "chimeSFX",
      "radius": 3,
      "cameraFlip": true
    },
    "exit_building_1": {
      "name": "Cafe",
      "radius": 2
    }
  }
}
```

**Building config options:**
| Property | Description |
|----------|-------------|
| `name` | Building display name |
| `subtitle` | Text shown on entry |
| `music` | Background music (sound ID) |
| `enterSound` | Sound when entering |
| `exitSound` | Sound when exiting |
| `radius` | Trigger distance |
| `cameraFlip` | Change camera angle (true/false) |
| `teleportTo` | Position to teleport on entry |

### Animals/Pets
Name objects in your 3D model as `pet_*` or `animal_*`:
```json
{
  "animals": {
    "pet_cat": {
      "name": "Whiskers",
      "sound": "meowSFX",
      "subtitle": "Meow!",
      "canFollow": true,
      "autoFollow": false,
      "follow": {
        "minDistance": 2,
        "maxDistance": 10,
        "speed": 3
      }
    },
    "animal_bird": {
      "name": "Tweety",
      "sound": "chirpSFX",
      "subtitle": "Tweet!",
      "canFollow": false
    }
  }
}
```

**Pet config options:**
| Property | Description |
|----------|-------------|
| `name` | Pet display name |
| `sound` | Sound when interacting |
| `subtitle` | Text shown when interacting |
| `canFollow` | Pet can follow player (true/false) |
| `autoFollow` | Auto-follow when near (true/false) |
| `follow.minDistance` | Stop distance from player |
| `follow.maxDistance` | Give up following distance |
| `follow.speed` | Movement speed |

### Interactive Objects
Name objects in your 3D model as `interactive_*`:
```json
{
  "interactiveObjects": {
    "interactive_note": {
      "action": "showNote",
      "sound": "paperSFX"
    },
    "interactive_phone": {
      "action": "showPhone",
      "sound": "phoneSFX"
    },
    "interactive_secret": {
      "action": "collectSecret",
      "sound": "magicSFX"
    },
    "interactive_switch": {
      "action": "toggleSwitch",
      "sound": "clickSFX",
      "defaultState": "off"
    }
  }
}
```

**Interactive action types:**
| Action | Description |
|--------|-------------|
| `showNote` | Open a note/letter modal |
| `showPhone` | Open photo album |
| `playTape` | Start music tape |
| `collectSecret` | Collect hidden item |
| `toggleSwitch` | Toggle on/off |
| `ringBell` | Play bell sound |
| `showSubtitle` | Display text |
| `custom` | Custom callback |

### What's New Panel
```json
{
  "whatsNew": [
    {
      "version": "v1.0.0",
      "items": [
        "🎮 <strong>Feature 1</strong> - Description",
        "🏢 <strong>Feature 2</strong> - Description"
      ]
    }
  ]
}
```

---

## Media Folder Structure

```
media/
├── favicon.ico
├── favicon.svg
├── favicon-96x96.png
├── apple-touch-icon.png
├── og-image.webp
├── site.webmanifest
├── snow-cursor.cur
├── snow-pointer.cur
├── location1/
│   ├── photo1.webp
│   ├── photo1.1.webp
│   └── ...
├── location2/
│   └── ...
└── ...
```

### Image Requirements
- **Format**: WebP recommended (smaller file size)
- **Album photos**: 800x600px or similar aspect ratio
- **Favicon**: Multiple sizes (16x16, 32x32, 96x96, 180x180)

---

## 3D Model Requirements

The city model should be a `.glb` file with named objects for:

### Required Object Names
- `Collider` - Invisible collision mesh
- `{Username}_Spawn` - Player spawn point (e.g., `Efren_Spawn`)
- `Note_*` - Clickable note objects
- `Phone_*` - Clickable phone/album objects
- `Subtitle_*` - Trigger zones for subtitles
- `Secret_*` - Hidden collectible objects
- `Tape_*` - Music tape objects
- `Bike` - Rideable bike mesh

### Trigger Objects (NEW!)
Name trigger zones for automatic action binding:
- `Trigger_*` - Zone triggers (see triggers config)
- The position/size is read from the model
- Actions are defined in config.json

### Building Portals (NEW!)
Name building entry/exit points for automatic building transitions:
- `enter_building_1`, `enter_building_2`, etc. - Building entrances
- `exit_building_1`, `exit_building_2`, etc. - Building exits
- Also supports: `enter_mixue`, `exit_mixue` naming style
- Position from model, behavior from `buildings` config

### Pet/Animal Spawn Points (NEW!)
Name objects for automatic pet registration:
- `pet_cat`, `pet_dog`, `animal_bird`, etc.
- `spawn_pet_cat` - Spawn point for a cat (hidden)
- Can follow player, make sounds, show reactions
- Configure behavior in `animals` config

### Interactive Objects (NEW!)
Name objects for automatic interaction handling:
- `interactive_note` - Clickable note
- `interactive_phone` - Photo album
- `interactive_secret` - Collectible item
- `interactive_bell` - Ring a bell
- `interactive_switch` - Toggle switch
- Also auto-detects: `note`, `Phone_`, `tape`, `secret_`, `bell`, `register`
- Configure in `interactiveObjects` config

### Light Objects (NEW!)
Name light markers for automatic light creation:
- `Light_*` - Light sources (see lights config)
- Position and rotation from model
- Color, intensity, type from config

### Optional Interactables
- `Frog`, `Dove`, `Crow`, `Duck` - Clickable animals
- `Dance_*` - Dance trigger zones
- Location markers matching `locations` config

---

## Sound Files

Place audio files in the `sfx/` folder:

```
sfx/
├── click.ogg
├── bush.ogg
├── footstep.ogg
├── bike.ogg
├── music1.ogg
└── ...
```

Configure in `config.json`:
```json
{
  "sounds": {
    "soundId": { "file": "filename.ogg", "volume": 0.5, "loop": false }
  }
}
```

---

## Customization Checklist

- [ ] Edit `config.json` with client details
- [ ] Replace photos in `media/` folders
- [ ] Update favicon and og-image
- [ ] Optionally create custom 3D city model
- [ ] Test all interactive objects
- [ ] Verify login credentials work
- [ ] Check all photo albums display correctly
- [ ] Test subtitle triggers
- [ ] Verify note content displays properly

---

## Building for Distribution

```bash
# Install dependencies
npm install

# Run development
npm start

# Build for Windows
npm run build:win

# Build for Mac
npm run build:mac

# Build for Linux
npm run build:linux
```

---

## Support

For questions about customization or to commission a personalized memory game, contact the developer.
