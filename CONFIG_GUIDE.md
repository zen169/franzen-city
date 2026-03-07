# Memory City Engine - Configuration Guide

This is a modular 3D memory game engine for creating personalized memory experiences for couples. Each "city" can be customized entirely through the `config.json` file without touching the code.

## Quick Start for New Clients

1. **Copy the base engine** (all files except `config.json` and the `media/` folder)
2. **Create a new `config.json`** based on the template below
3. **Add client's media files** to `media/` folder
4. **Export their 3D city model** as `.glb` format
5. **Test and deploy!**

---

## Config.json Structure

### Game Info
```json
{
  "game": {
    "name": "City Name",           // Displayed throughout the game
    "version": "1.0.0",            // Shown in What's New panel
    "title": "City Name",          // Browser tab title
    "description": "A memory game for [names]",
    "favicon": "./media/favicon.png"
  }
}
```

### Users (Login Credentials)
```json
{
  "users": {
    "user_1": {
      "name": "Partner 1 Name",    // Display name
      "username": "partner1",      // Login username (case-insensitive)
      "password": "secret123",     // Login password
      "character": "Character"     // 3D model name for their character
    },
    "user_2": {
      "name": "Partner 2 Name",
      "username": "partner2",
      "password": "secret456",
      "character": "Character"
    }
  }
}
```

### 3D Models
```json
{
  "models": {
    "city": "clientcity.glb",      // Main city GLB file
    "characters": {
      "main": "Character",         // Standing character mesh name
      "sitting": "Character_sit",  // Sitting animation mesh
      "dancing": "Character_dance",// Dancing animation mesh
      "biking": "Character_bike"   // Biking animation mesh
    },
    "pets": {
      "normal": "pet_on_character",
      "sitting": "pet_on_character_sit",
      "dancing": "pet_on_character_dance",
      "biking": "pet_on_character_bike"
    },
    "bike": "the_bike"             // Bike mesh name
  }
}
```

### Locations (Buildings)
```json
{
  "locations": {
    "city": {
      "id": "city",
      "name": "City Name",
      "subtitle": "City Name",
      "spawnPosition": { "x": 0, "y": 13, "z": 0 }
    },
    "building_1": {
      "id": "cafe",
      "name": "Favorite Cafe",
      "subtitle": "Cafe Name/City",
      "enter": "enter_cafe",       // Trigger mesh name in GLB
      "exit": "exit_cafe",         // Exit mesh name in GLB
      "music": "cafemusicSFX",     // Background music ID
      "lights": ["light1", "light2"],  // Area light mesh names
      "objects": [                 // Interactive objects inside
        "note", "Phone_one", "tape", "secret_item"
      ]
    }
  }
}
```

### Notes (Love Letters)
```json
{
  "notes": {
    "note": {
      "title": "Our First Date",
      "theme": "default",          // CSS theme: default, purple-theme, yellow-theme
      "content": "Line 1\nLine 2\nLine 3..."  // Use \n for line breaks
    },
    "note_two": {
      "title": "Special Memory",
      "theme": "purple-theme",
      "content": "Your poem or message here..."
    }
  }
}
```

### Photo Albums (Phones)
```json
{
  "phones": {
    "Phone_one": {
      "title": "First Date",
      "date": "January 1, 2024 / Location",
      "photos": [
        { "src": "./media/album1/photo1.webp", "fullsize": "./media/album1/photo1.webp" },
        { "src": "./media/album1/photo2.webp", "fullsize": "./media/album1/photo2.webp" }
      ]
    }
  }
}
```

### Subtitles
```json
{
  "subtitles": {
    "subtitle_city": "Your City Name",
    "subtitle_cafe": "Cafe Name/City",
    "subtitle_tape": "♪  Song Name  -  Artist  ♪",
    "subtitle_secretfound": "You found all the secrets!",
    "subtitle_Guest": "Login required for this feature"
  }
}
```

### Music Tapes (Dancing)
```json
{
  "tapes": {
    "tape": {
      "voiceover": "vr1SFX",       // Sound ID for voiceover/music
      "subtitle": "subtitle_tape",  // Subtitle ID to show
      "duration": 21000            // Duration in milliseconds
    }
  }
}
```

### Secrets (Collectibles)
```json
{
  "secrets": {
    "items": ["item_heart", "item_star", "item_flower"],
    "triggers": ["secret_heart", "secret_star", "secret_flower"],
    "completionMessage": "You found all the secrets! 💕"
  }
}
```

### What's New Panel
```json
{
  "whatsNew": [
    {
      "version": "v1.0.0",
      "items": [
        "🎮 <strong>Feature Name</strong> - Description",
        "🏢 <strong>3 Buildings</strong> - Their favorite places"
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
├── favicon.png
├── title.webp              # Title screen image
├── og-image.webp           # Social sharing image
├── site.webmanifest
├── album1/                 # First photo album
│   ├── photo1.webp
│   ├── photo2.webp
│   └── ...
├── album2/                 # Second photo album
│   └── ...
└── cursors/                # Custom cursors (optional)
    ├── default.cur
    └── pointer.cur
```

---

## Creating a New City

### Step 1: 3D Model Requirements

Your GLB file needs these named meshes:

**Required:**
- `Character` - Main character (with animation)
- `the_bike` - Bike mesh
- `enter_[building]` - Entrance triggers
- `exit_[building]` - Exit triggers
- `Collider` - Invisible collision mesh

**Optional:**
- `light[n]` - RectAreaLight positions
- `note`, `note_two`, etc. - Note interaction points
- `Phone_one`, `Phone_two`, etc. - Phone album triggers
- `tape`, `tape_two`, etc. - Music tape triggers
- `secret_[item]` - Secret collectible triggers
- `item_[name]` - Secret items that appear when found

### Step 2: Sound Files

Place audio files in `sfx/` folder:
- `ambient.ogg` - Day ambience
- `nightambient.ogg` - Night ambience
- `[building]music.ogg` - Background music for each building
- Various SFX files

### Step 3: Customize `config.json`

Fill in all the client's:
- Names and login info
- Building names and locations
- Notes/poems for each location
- Photo album paths
- Subtitle text
- What's New content

### Step 4: Deploy

- **Web:** Upload all files to web server
- **Desktop:** Package with Electron (`npm run package`)

---

## Example: Creating "JohnMary City"

```json
{
  "game": {
    "name": "JohnMary City",
    "version": "1.0.0",
    "title": "JohnMary City",
    "description": "A memory game for John and Mary"
  },
  "users": {
    "user_1": {
      "name": "John",
      "username": "john",
      "password": "john123",
      "character": "Character"
    },
    "user_2": {
      "name": "Mary",
      "username": "mary",
      "password": "mary456",
      "character": "Character"
    }
  },
  "models": {
    "city": "johnmarycity.glb"
  },
  "locations": {
    "city": {
      "id": "city",
      "name": "JohnMary City",
      "subtitle": "JohnMary City",
      "spawnPosition": { "x": 0, "y": 13, "z": 0 }
    },
    "building_1": {
      "id": "starbucks",
      "name": "Our Starbucks",
      "subtitle": "Starbucks/Downtown",
      "enter": "enter_starbucks",
      "exit": "exit_starbucks",
      "music": "starbucksmusicSFX"
    }
  }
}
```

---

## Support

For custom 3D city commissions or technical support, contact the developer.
