# Custom Song & Audio Guide

By default, **other half** ships with a **100% original, royalty-free Web Audio Christmas music-box jingle** synthesized directly in the browser — so the app works immediately out of the box with zero copyright issues and zero missing-file errors.

## How to swap in your own licensed song

1. Export a short 15–20 second clip of your song (for example, the chorus) as an AAC/M4A file named `song.m4a` (around 128 kbps stereo, ~250–350 KB so it loads fast on mobile 4G).
2. Place `song.m4a` in this folder (`assets/audio/song.m4a`).
3. Open `config.js` at the project root and update the `music` section:
   ```js
   music: {
     bpm: 108,               // Your track's BPM
     offsetSec: 0.2,         // Time in seconds of beat 0
     shotBeats: [6, 14, 23, 30],
     // Or specify exact timestamps in seconds:
     shotsOverride: [3.35, 7.8, 13.1, 16.7],
     endOverride: 17.2,
     audioSrc: 'assets/audio/song.m4a',
     useSynthJingle: true,   // Keeps automatic fallback if the file is unavailable
   }
   ```
4. Update `CONFIG.captions` in `config.js` to match your own original lines (one short line per photo).

## Licensing note

Never commit or publicly distribute copyrighted recordings or lyrics unless you hold the appropriate license or rights. Royalty-free holiday tracks (e.g. CC0 / Pixabay / FreePD / your own recordings) work great!
