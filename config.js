/**
 * other half — Central Configuration
 * ===================================
 * Minimalist Christmas Edition:
 *   - Plays the uploaded chorus ("Last Christmas, I gave you my heart...")
 *     from `assets/audio/song.m4a` synced to animated side lyrics
 *   - QR-only cute Christmas Gift Pass sharing (downloadable & shareable PNG)
 *   - Blender 5.3 Cycles 3D porcelain & champagne-gold assets
 */

export const CONFIG = {
  /* ---- Brand & SEO ---- */
  brand: 'other half',
  tagline: 'minimalist christmas photo booth for two',
  pageTitle: 'other half — christmas photo booth for two',
  waitingDoneTitle: 'your christmas strip is ready · other half',

  /* ---- Minimalist Luxury Christmas Palette (WCAG AA verified) ---- */
  palette: {
    candyRed: '#C92732',
    cranberry: '#9E1B26',
    pine: '#164234',
    pineDeep: '#0E2E24',
    mint: '#CFE6DB',
    blush: '#F7D5DC',
    cream: '#FDFBF7',
    paper: '#FFFFFF',
    gold: '#D4A138',
    goldDeep: '#9D7218',
    ink: '#1F181C',
    inkSoft: '#6B5C63',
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
      qr: 'assets/img/3d/ico-qr.png',
      download: 'assets/img/3d/ico-download.png',
      share: 'assets/img/3d/ico-share.png',
      music: 'assets/img/3d/ico-music.png',
      gift: 'assets/img/3d/ico-gift.png',
      bell: 'assets/img/3d/ico-bell.png',
      bellMute: 'assets/img/3d/ico-bell-mute.png',
      strip: 'assets/img/3d/ico-strip.png',
      grid: 'assets/img/3d/ico-grid.png',
      sparkle: 'assets/img/3d/ico-sparkle.png',
      pen: 'assets/img/3d/ico-pen.png',
    },
  },

  /* ---- Photo & Strip Geometry ---- */
  geometry: {
    shotsCount: 4,
    halfWidth: 720,
    halfHeight: 720,
    jpegQuality: 0.86,
    compositeWidth: 1080,
    compositeHeight: 1920,
    gridSize: 1440,
  },

  /* ---- Uploaded Chorus Audio, Beat Timings & Word-Timed Side Lyrics ---- */
  music: {
    bpm: 108,
    offsetSec: 0.45,
    shotBeats: [7, 15, 23, 30],
    endBeat: 31,
    // Exact beat timestamps aligned to assets/audio/song.m4a (0:17.6–0:35.7 chorus clip)
    shotsOverride: [4.15, 8.75, 13.35, 17.15],
    endOverride: 17.85,
    audioSrc: 'assets/audio/song.m4a',
    useSynthJingle: true, // Graceful fallback if browser blocks external audio
    countdownStepMs: 760,
  },

  captions: [
    'Last Christmas, I gave you my heart',
    'But the very next day, you gave it away',
    'This year, to save me from tears',
    "I'll give it to someone special",
  ],

  // Word-by-word timestamps (seconds from start of song.m4a) for animated side lyrics!
  lyricsTimeline: [
    {
      start: 0.35,
      end: 4.35,
      words: [
        { t: 0.45, w: 'Last' },
        { t: 1.05, w: 'Christmas,' },
        { t: 1.92, w: 'I' },
        { t: 2.24, w: 'gave' },
        { t: 2.64, w: 'you' },
        { t: 3.02, w: 'my' },
        { t: 3.35, w: 'heart' },
      ],
    },
    {
      start: 4.35,
      end: 9.05,
      words: [
        { t: 4.45, w: 'But' },
        { t: 4.74, w: 'the' },
        { t: 5.08, w: 'very' },
        { t: 5.62, w: 'next' },
        { t: 6.18, w: 'day,' },
        { t: 7.02, w: 'you' },
        { t: 7.36, w: 'gave' },
        { t: 7.72, w: 'it' },
        { t: 8.05, w: 'away' },
      ],
    },
    {
      start: 9.15,
      end: 13.55,
      words: [
        { t: 9.3, w: 'This' },
        { t: 9.92, w: 'year,' },
        { t: 11.12, w: 'to' },
        { t: 11.42, w: 'save' },
        { t: 11.82, w: 'me' },
        { t: 12.18, w: 'from' },
        { t: 12.58, w: 'tears' },
      ],
    },
    {
      start: 13.55,
      end: 17.85,
      words: [
        { t: 13.68, w: "I'll" },
        { t: 14.04, w: 'give' },
        { t: 14.38, w: 'it' },
        { t: 14.68, w: 'to' },
        { t: 15.04, w: 'someone' },
        { t: 16.02, w: 'special' },
      ],
    },
  ],

  /* ---- Heart Moment Settings ---- */
  heart: {
    src: '',
    frameIndex: 0,
    y: 0.6,
    size: 0.3,
    showGuide: true,
    needsHands: false,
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
      description: 'timeless silver booth film',
    },
    {
      id: 'warm',
      label: 'Warm',
      icon3d: 'assets/img/3d/ico-film-warm.png',
      previewCss: 'sepia(0.24) saturate(1.14) contrast(1.06) brightness(1.02)',
      description: 'candlelit winter warmth',
    },
    {
      id: 'rosy',
      label: 'Rosy',
      icon3d: 'assets/img/3d/ico-film-rosy.png',
      previewCss: 'sepia(0.12) hue-rotate(-12deg) saturate(1.18) brightness(1.04)',
      description: 'soft rose winter glow',
    },
    {
      id: 'snowy',
      label: 'Snowy',
      icon3d: 'assets/img/3d/ico-film-snowy.png',
      previewCss: 'saturate(0.88) hue-rotate(10deg) contrast(1.08) brightness(1.05)',
      description: 'crisp snow twilight',
    },
  ],
  defaultFilter: 'bw',

  /* ---- Strip Frame Themes ---- */
  themes: [
    {
      id: 'snowflakes',
      label: 'Frost',
      icon3d: 'assets/img/3d/ico-film-snowy.png',
      paperBg: '#FFFFFF',
      accent: '#2D6B82',
      accentSoft: '#E3F2F8',
      borderStyle: 'scalloped',
    },
    {
      id: 'holly',
      label: 'Holly',
      icon3d: 'assets/img/3d/ico-theme-holly.png',
      paperBg: '#FDFBF7',
      accent: '#164234',
      accentSoft: '#B8202B',
      borderStyle: 'torn',
    },
    {
      id: 'candycane',
      label: 'Peppermint',
      icon3d: 'assets/img/3d/ico-theme-candy.png',
      paperBg: '#FFFFFF',
      accent: '#C92732',
      accentSoft: '#FADCE1',
      borderStyle: 'candy',
    },
    {
      id: 'gingerbread',
      label: 'Ginger',
      icon3d: 'assets/img/3d/ico-theme-ginger.png',
      paperBg: '#F8EFE3',
      accent: '#8D5229',
      accentSoft: '#FFFFFF',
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

  /* ---- Minimalist Holiday Microcopy ---- */
  strings: {
    privacyNote: 'private by default · auto-deletes 24h after completion (or 7 days unopened).',
    demoBanner: 'demo mode · photos stay in this browser only',
    offlineBanner: 'you look offline — your photos are safe, reconnect to send.',

    onboarding: [
      { iconKey: 'camera', title: 'take your half' },
      { iconKey: 'qr', title: 'share christmas qr' },
      { iconKey: 'gift', title: 'unwrap strip' },
    ],

    emptyLeft: 'your half',
    emptyRightHost: 'their half',
    emptyRightGuest: 'you go here',

    views: {
      start: {
        title: ['4 poses.', '1 christmas song.', '2 halves.'],
        sub: 'take your half of 4 photos to the chorus, share your christmas qr card, and your person finishes every pose from anywhere.',
      },
      shooting: {
        title: ['sing & pose', 'on the beat'],
        sub: '',
      },
      saving: {
        title: ['wrapping', 'your half'],
        sub: 'creating your private christmas qr pass…',
      },
      ready: {
        title: ['your qr pass', 'is ready'],
        sub: 'share or download this christmas qr card. when your person scans it, they’ll finish each pose to the same chorus.',
      },
      waiting: {
        title: ['waiting for them', 'to scan'],
        sub: 'keep this tab open — your gift unwraps and prints automatically as soon as they finish.',
      },
      gstart: {
        title: ['your half', 'is waiting'],
        sub: 'your person already snapped their side of 4 photos. each half appears on the beat — line up & finish the pose.',
      },
      gsaving: {
        title: ['printing', 'your strip'],
        sub: 'developing both halves together…',
      },
      loading: {
        title: ['unwrapping', 'their half'],
        sub: 'opening your holiday booth…',
      },
      missing: {
        title: ['this gift', 'has expired'],
        sub: 'this qr pass is no longer available. ask for a new one or start your own booth.',
      },
      error: {
        title: ['couldn’t wrap', 'just yet'],
        sub: 'your 4 photos are safely kept right here — check your connection and tap retry.',
      },
    },

    buttons: {
      startHost: 'start booth',
      startGuest: 'finish poses',
      shareQr: 'share qr',
      downloadQr: 'download qr',
      retake: 'retake',
      retryUpload: 'retry sending',
      startOwn: 'start your own',
      shareStrip: 'share strip',
      saveStrip: 'save png',
      replay: 'replay',
      layoutStrip: 'strip',
      layoutGrid: '2×2 grid',
      retryCamera: 'try again',
      soundOn: 'sound',
      soundOff: 'muted',
    },

    hints: {
      camStarting: 'starting camera…',
      camReady: 'camera ready',
      camDim: 'a little dim — face a window or lamp',
      camBright: 'looking bright & clear',
      camDenied: 'camera permission was blocked — allow access and tap try again.',
      camNotFound: 'no camera found on this device.',
      camInUse: 'camera is in use by another app — close it and tap try again.',
      camGeneric: 'couldn’t open camera — tap try again.',
      audioFallback: 'playing on silent visual beats — follow the lyrics on the side.',
      openingSlow: 'opening their half…',
      uploading: 'wrapping your 4 halves…',
      uploadFailed: 'connection hiccup — your photos are safe, tap retry.',
      alreadyFinished: 'someone already finished this booth.',
      qrSharedToast: 'christmas qr pass ready to send!',
      qrSavedToast: 'saved christmas qr card!',
      savedToast: 'saved your christmas strip!',
      printPrinting: 'printing your strip…',
      printDone: 'tap the strip to zoom in',
      guestNotSent: 'strip printed here, but didn’t reach your person yet — tap retry.',
      guestResent: 'sent! their gift is unwrapping now.',
    },
  },
};

export default CONFIG;
