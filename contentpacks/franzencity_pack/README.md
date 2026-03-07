# Franzen City Content Pack

This is the original Franzen City content pack - a memory game created for Efren & Francine.

## Contents

### 3D Model
- `models/franzencity(optimize).glb` - Main city model with 3 buildings

### Buildings
1. **Mixue** (Building 1) - Ice cream shop memories
2. **Chatime** (Building 2) - Milk tea shop memories  
3. **McDonald's** (Building 3) - Fast food memories

### Photos
- `media/mixue/` - 8 photos from Mixue dates
- `media/chatime/` - 4 photos from Chatime date
- `media/mcdo/` - 4 photos from McDonald's date

### Audio
- `sfx/` - All sound effects and background music
- 3 voiceover recordings (vr1, vr2, vr3)
- Building-specific music tracks
- Ambient day/night sounds

### Secrets
4 hidden collectibles to find throughout the city

## Config Features

This content pack's `config.json` includes:

- **Theme** - Custom UI colors via `theme` section (accent, background hex codes)
- **Game Settings** - `gameSettings` (timeToggle, zoomEnabled, flipCamera, goToSpawn)
- **Spawn Position** - `spawnPosition` for player start location
- **Notes** - Multi-page support via `pages` array, per-note `color` and `bgColor` hex codes
- **Tasks** - Empty `tasks` section ready for collectible quests
- **Dialogue** - Empty `dialogue` section ready for NPC conversations
- **Location Sounds** - `locationSounds` for ambient audio per area (day/night)
- **Interactive Objects** - Characters, animals, items, secrets, tapes, notes, phones, specials
- **Lights** - Configurable point, spot, and rect area lights
- **What's New** - Version history panel

See the template README in the `valentine` content pack for the full config.json documentation.

## 3D Object Naming (for reference)

| Object | 3D Name | Purpose |
|--------|---------|---------|
| Characters | character_1, character_2 | Jumpable mascots |
| Animals | animal_1-4 | Flying birds/creatures |
| Items | item_1-6 | Bells, registers, flowers |
| Secrets | secret_1-4 | Hidden collectibles |
| Notes | note_1-3 | Poems/letters |
| Phones | phone_1-4 | Photo galleries |
| Tapes | tape_1-3 | Music with voiceovers |

## Usage

To use this content pack, set it as the active content pack in the game launcher or copy the files to your game directory.

---
*Created with love for Efren & Francine ❤️*
