/**
 * other half — Central Configuration
 * ===================================
 * Edit this file to retheme the booth, swap the song, adjust beats/BPM,
 * change captions, toggle features, or tune backend settings — without
 * touching any application logic.
 */

export const CONFIG = {
  /* ---- Brand & SEO ---- */
  brand: 'other half',
  tagline: 'a cozy holiday photo booth for two',
  pageTitle: 'other half — holiday photo booth for two',
  waitingDoneTitle: '✨ your strip is ready! · other half',

  /* ---- Palette (applied as CSS custom properties on :root) ---- */
  palette: {
    candyRed: '#E8453C',
    cranberry: '#B5242F',
    pine: '#1F5E4B',
    pineDeep: '#154436',
    mint: '#BFE8D2',
    blush: '#FFD3DC',
    cream: '#FFF6E8',
    paper: '#FFFDF8',
    gold: '#FFC94A',
    goldDeep: '#C98A00',
    ink: '#3B2230',
    inkSoft: '#634353',
  },

  /* ---- Blender 5.3 Cycles 3D Asset Manifest ---- */
  assets3d: {
    logo: 'assets/img/3d/brand-logo.png',
    mistletoe: 'assets/img/3d/mistletoe.png',
    ribbonBow: 'assets/img/3d/ribbon-bow.png',
    giftBase: 'assets/img/3d/gift-base.png',
    giftLid: 'assets/img/3d/gift-lid.png',
    heartLeft: 'assets/img/3d/heart-left.png',
    heartRight: 'assets/img/3d/heart-right.png',
    heartFull: 'assets/img/3d/heart-full.png',
    baubles: {
      3: 'assets/img/3d/bauble-3.png',
      2: 'assets/img/3d/bauble-2.png',
      1: 'assets/img/3d/bauble-1.png',
    },
    mascots: {
      wave: 'assets/img/3d/mascot-wave.png',
      peek: 'assets/img/3d/mascot-peek.png',
      cheer: 'assets/img/3d/mascot-cheer.png',
      sleepy: 'assets/img/3d/mascot-sleepy.png',
      sad: 'assets/img/3d/mascot-sad.png',
    },
    icons: {
      camera: 'assets/img/3d/ico-camera.png',
      envelope: 'assets/img/3d/ico-envelope.png',
      gift: 'assets/img/3d/ico-gift.png',
      bell: 'assets/img/3d/ico-bell.png',
      bellMute: 'assets/img/3d/ico-bell-mute.png',
      strip: 'assets/img/3d/ico-strip.png',
      grid: 'assets/img/3d/ico-grid.png',
      sparkle: 'assets/img/3d/ico-sparkle.png',
      pen: 'assets/img/3d/ico-pen.png',
    },
  },

  /* ---- Photo & Strip Geometry (matches original 720x720 / 1080x1920 spec) ---- */
  geometry: {
    shotsCount: 4,
    halfWidth: 720,
    halfHeight: 720,
    jpegQuality: 0.86,
    compositeWidth: 1080,
    compositeHeight: 1920,
    gridSize: 1440,
  },

  /* ---- Song, Beats & Captions ---- */
  music: {
    bpm: 112,
    offsetSec: 0.25,
    shotBeats: [6, 13, 20, 27],
    endBeat: 29,
    shotsOverride: null, // e.g. [3.35, 7.8, 13.1, 16.7]
    endOverride: null,   // e.g. 16.9
    audioSrc: '',        // Swap to 'assets/audio/song.m4a' after adding your own licensed track
    useSynthJingle: true,
    countdownStepMs: 780,
  },

  captions: [
    'half a heart across the snow',
    'reach right in & hold the glow',
    'cozy smiles under the lights',
    'wrapped together for the night',
  ],

  /* ---- Heart Moment Settings (compatible with original constants) ---- */
  heart: {
    src: '',                // Optional override: custom MP4 path; empty = Blender 3D folding heart!
    frameIndex: 0,
    y: 0.6,
    size: 0.3,
    showGuide: true,
    needsHands: false,      // Default forgiving mode; set true for lazy-loaded MediaPipe hand verification
    stillAt: 0,
    keySoft: [12, 45],
    mediapipeVersion: '0.10.35',
    mediapipeTimeoutMs: 2800,
  },

  /* ---- Film Looks ---- */
  filters: [
    {
      id: 'bw',
      label: 'Classic B&W',
      icon3d: 'assets/img/3d/ico-film-bw.png',
      previewCss: 'grayscale(1) contrast(1.18) brightness(0.94)',
      description: 'timeless matte silver booth film',
    },
    {
      id: 'warm',
      label: 'Warm Film',
      icon3d: 'assets/img/3d/ico-film-warm.png',
      previewCss: 'sepia(0.28) saturate(1.18) contrast(1.06) brightness(1.02)',
      description: 'golden cocoa & fireplace glow',
    },
    {
      id: 'rosy',
      label: 'Rosy',
      icon3d: 'assets/img/3d/ico-film-rosy.png',
      previewCss: 'sepia(0.14) hue-rotate(-14deg) saturate(1.22) brightness(1.04)',
      description: 'blush cheeks & candy warmth',
    },
    {
      id: 'snowy',
      label: 'Snowy Cool',
      icon3d: 'assets/img/3d/ico-film-snowy.png',
      previewCss: 'saturate(0.88) hue-rotate(10deg) contrast(1.08) brightness(1.05)',
      description: 'crisp winter twilight tint',
    },
  ],
  defaultFilter: 'warm',

  /* ---- Strip Frame Themes ---- */
  themes: [
    {
      id: 'snowflakes',
      label: 'Snowflakes',
      icon3d: 'assets/img/3d/ico-film-snowy.png',
      paperBg: '#FFFDF8',
      accent: '#2D6B82',
      accentSoft: '#CFEBF5',
      borderStyle: 'scalloped',
    },
    {
      id: 'holly',
      label: 'Holly & Berries',
      icon3d: 'assets/img/3d/ico-theme-holly.png',
      paperBg: '#FFF9F0',
      accent: '#1F5E4B',
      accentSoft: '#E8453C',
      borderStyle: 'torn',
    },
    {
      id: 'candycane',
      label: 'Candy Cane',
      icon3d: 'assets/img/3d/ico-theme-candy.png',
      paperBg: '#FFFDFB',
      accent: '#E8453C',
      accentSoft: '#FFD3DC',
      borderStyle: 'candy',
    },
    {
      id: 'gingerbread',
      label: 'Gingerbread',
      icon3d: 'assets/img/3d/ico-theme-ginger.png',
      paperBg: '#F9EBD8',
      accent: '#9C5A2B',
      accentSoft: '#FFFDF8',
      borderStyle: 'stitched',
    },
  ],
  defaultTheme: 'holly',

  /* ---- Feature Flags ---- */
  features: {
    snowfall: true,
    fairyLights: true,
    mistletoe: true,
    curtainIntro: true,
    tilt3d: true,
    qrCode: true,
    gridLayout: true,
    replayModal: true,
    soundEffects: true,
    maxVolume: 0.28,
  },

  /* ---- Backend / Polling Settings ---- */
  api: {
    endpoint: 'api/booth',
    loadRetryDelaysMs: [800, 1500, 2500, 4000, 6000],
    pollBaseMs: 3500,
    pollMaxMs: 18000,
    pollBackoffFactor: 1.25,
    maxNameLength: 20,
  },

  /* ---- Centralized UI Microcopy (warm, playful, lowercase) ---- */
  strings: {
    privacyNote: 'private by default · photos auto-delete after 24h once finished (or 7 days if unopened) · never tracked or shared.',
    demoBanner: 'demo mode · photos stay in this browser only',
    offlineBanner: 'you look offline — we kept your photos safe, reconnect to send!',

    onboarding: [
      { iconKey: 'camera', title: 'take your half', desc: '4 poses on the holiday beat' },
      { iconKey: 'envelope', title: 'send the link', desc: 'wrap & text it to your person' },
      { iconKey: 'gift', title: 'unwrap together', desc: 'they finish it & your strip prints' },
    ],

    emptyLeft: 'your half',
    emptyRightHost: 'their half',
    emptyRightGuest: 'you go here ✨',

    views: {
      start: {
        title: ['4 poses', '1 jingle', '2 cozy halves'],
        sub: 'snap your side of 4 holiday photos to the beat, then send the link. your person finishes every pose from wherever they are.',
      },
      shooting: {
        title: ['strike a', 'cozy pose'],
        sub: '',
      },
      saving: {
        title: ['wrapping', 'your half'],
        sub: 'tying a little bow around your 4 poses…',
      },
      ready: {
        title: ['your half', 'is wrapped'],
        sub: 'send this gift link to your person. they’ll see your half appear on each beat and complete the photo.',
      },
      waiting: {
        title: ['waiting for them', 'to unwrap it'],
        sub: 'your strip prints right here as soon as they finish. you can leave this tab open or reopen the same link later.',
      },
      gstart: {
        title: ['a half-gift', 'is waiting'],
        sub: 'your person already snapped their side of 4 photos. each half pops in on the beat — line up & finish the pose!',
      },
      gsaving: {
        title: ['printing', 'your strip'],
        sub: 'developing both halves together…',
      },
      loading: {
        title: ['unwrapping', 'their half'],
        sub: 'peeking inside the holiday booth…',
      },
      missing: {
        title: ['this gift', 'melted away'],
        sub: 'this link has expired or doesn’t exist anymore. ask your person to send a fresh booth, or start your own!',
      },
      error: {
        title: ['ribbon got', 'tangled'],
        sub: 'your photos are still safe right here — check your connection and tap retry.',
      },
    },

    buttons: {
      startHost: 'step inside',
      startGuest: 'finish the poses',
      copyLink: 'copy link',
      copied: 'copied!',
      shareLink: 'send gift link',
      resendLink: 'send link again',
      showQr: 'qr code',
      retake: 'retake',
      retryUpload: 'retry sending',
      startOwn: 'make your own',
      shareStrip: 'share strip',
      saveStrip: 'save png',
      replay: 'replay',
      layoutStrip: 'strip',
      layoutGrid: '2×2 grid',
      retryCamera: 'try camera again',
      soundOn: 'sound on',
      soundOff: 'muted',
    },

    hints: {
      camStarting: 'warming up the booth camera…',
      camReady: 'looking cozy! ready when you are.',
      camDim: 'a little dim — face a window or lamp for extra sparkle',
      camBright: 'nice & bright! you’re glowing',
      camDenied: 'camera access was blocked. allow camera permission in your browser bar, then tap try again.',
      camNotFound: 'no camera found on this device. plug one in or open this link on your phone!',
      camInUse: 'another app is using your camera. close it and tap try again.',
      camGeneric: 'couldn’t open the camera. tap try again or refresh the page.',
      audioFallback: 'playing on silent visual beats — watch the lights & bar!',
      openingSlow: 'opening their half across the snow…',
      uploading: 'sending your 4 cozy halves…',
      uploadFailed: 'couldn’t reach the booth — your photos are safe, tap retry.',
      alreadyFinished: 'someone already unwrapped and finished this booth!',
      copiedToast: 'gift link copied! send it over',
      savedToast: 'saved your holiday strip!',
      printPrinting: 'printing your strip from the booth…',
      printDone: 'tap the strip to zoom in & admire it',
      guestNotSent: 'your strip printed here, but didn’t reach your person yet — tap retry sending!',
      guestResent: 'sent! their gift is unwrapping now',
      tabPaused: 'welcome back! paused while you were away.',
    },
  },
};

export default CONFIG;
