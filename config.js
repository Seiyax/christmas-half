/**
 * other half — Central Configuration
 * ===================================
 * Analog Darkroom Print-Atelier Edition:
 *   - Film look is always timeless silver-gelatin B&W (400 ISO)
 *   - Christmas strip frame is chosen by the second half after finishing their 4 photos
 *   - Built-in Virtual Studio Cam fallback for cam-less PC testing
 *   - Plays the uploaded chorus ("Last Christmas, I gave you my heart...") with animated side lyrics
 *   - QR-only Christmas Gift Pass sharing (downloadable & shareable PNG, zero visible link)
 *   - Brand-new Blender 5.3 heirloom ceramic & turned-wood figurines ("Nori & Kip")
 */

export const CONFIG = {
  /* ---- Brand & SEO ---- */
  brand: 'other half',
  tagline: 'analog b&w christmas photo booth for two',
  pageTitle: 'other half — b&w christmas photo booth for two',
  waitingDoneTitle: 'your christmas strip is ready · other half',

  /* ---- Monocle Editorial × Darkroom Print Atelier Palette ---- */
  palette: {
    candyRed: '#B82924',
    cranberry: '#8E1C18',
    pine: '#1E3F32',
    pineDeep: '#132A21',
    mint: '#DCE4DC',
    blush: '#EADCD5',
    cream: '#F2EFE7',
    paper: '#FAF8F2',
    gold: '#B89347',
    goldDeep: '#8A6B2C',
    ink: '#1A1918',
    inkSoft: '#66625B',
    rule: '#CFC9BA',
  },

  /* ---- Brand-New Blender 5.3 Heirloom 3D Asset Manifest ---- */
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
      virtualCam: 'assets/img/3d/ico-virtual-cam.png',
      history: 'assets/img/3d/ico-history.png',
      filmBw: 'assets/img/3d/ico-film-bw.png',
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
    shotsOverride: [4.15, 8.75, 13.35, 17.15],
    endOverride: 17.85,
    audioSrc: 'assets/audio/song.m4a',
    useSynthJingle: true,
    countdownStepMs: 760,
  },

  captions: [
    'Last Christmas, I gave you my heart',
    'But the very next day, you gave it away',
    'This year, to save me from tears',
    "I'll give it to someone special",
  ],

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

  /* ---- Locked Silver-Gelatin B&W Film ---- */
  filmStock: {
    id: 'bw',
    label: 'Silver B&W · 400 ISO',
    previewCss: 'grayscale(1) contrast(1.22) brightness(0.96)',
  },
  defaultFilter: 'bw',

  /* ---- Christmas Strip Frames (chosen by the other half after finishing capture!) ---- */
  themes: [
    {
      id: 'holly',
      label: 'Spruce & Berry',
      note: 'Archival ivory paper with Nordic spruce rule',
      icon3d: 'assets/img/3d/ico-theme-holly.png',
      paperBg: '#FAF8F2',
      accent: '#1E3F32',
      accentSoft: '#B82924',
      borderStyle: 'editorial',
    },
    {
      id: 'snowflakes',
      label: 'Winter Frost',
      note: 'Bright snow stock with frost crystal marks',
      icon3d: 'assets/img/3d/ico-film-snowy.png',
      paperBg: '#F9FBFD',
      accent: '#2D5868',
      accentSoft: '#DCE9EE',
      borderStyle: 'scalloped',
    },
    {
      id: 'candycane',
      label: 'Peppermint',
      note: 'Crisp lacquer-red holiday diagonal trim',
      icon3d: 'assets/img/3d/ico-theme-candy.png',
      paperBg: '#FAF8F4',
      accent: '#B82924',
      accentSoft: '#F3DFDD',
      borderStyle: 'candy',
    },
    {
      id: 'gingerbread',
      label: 'Heirloom Oak',
      note: 'Warm cream linen stock with brass stitch border',
      icon3d: 'assets/img/3d/ico-theme-ginger.png',
      paperBg: '#EFE7D8',
      accent: '#6F4A2C',
      accentSoft: '#FAF8F2',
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

  /* ---- Editorial Microcopy ---- */
  strings: {
    privacyNote: 'Private by default — strips auto-delete 24h after completion (or 7 days unopened).',
    demoBanner: 'Local studio mode · sessions stay in this browser',
    offlineBanner: 'You appear offline — your photos are safe, reconnect to send.',

    emptyLeft: 'first half',
    emptyRightHost: 'other half',
    emptyRightGuest: 'you go here',

    views: {
      start: {
        kicker: 'EDITION NO. 25 · B&W 400 ISO',
        title: ['Four poses.', 'One chorus.', 'Two halves.'],
        sub: 'Shoot your half in classic black & white to the chorus, pass the Christmas QR card, and let your person finish every pose and choose the holiday frame.',
      },
      shooting: {
        kicker: 'EXPOSURE LIVE · B&W 400',
        title: ['Sing & pose', 'on the beat.'],
        sub: '',
      },
      saving: {
        kicker: 'DARKROOM DEVELOPING',
        title: ['Wrapping', 'your half.'],
        sub: 'Preparing your private Christmas QR gift pass…',
      },
      ready: {
        kicker: 'STEP 02 · CHRISTMAS QR PASS',
        title: ['Your QR pass', 'is wrapped.'],
        sub: 'Share or download this Christmas pass. When your person scans it, they’ll shoot the other half and pick the strip frame.',
      },
      waiting: {
        kicker: 'STEP 02 · AWAITING SECOND HALF',
        title: ['Waiting for', 'your person.'],
        sub: 'Keep this studio open — your keepsake parcel unwraps and prints automatically the moment they finish.',
      },
      gstart: {
        kicker: 'SECOND HALF · B&W 400 ISO',
        title: ['Your half', 'is waiting.'],
        sub: 'Their side of four black & white poses is loaded. Match each pose on the chorus, then choose the Christmas strip frame together.',
      },
      gframe: {
        kicker: 'STEP 03 · STRIP FRAME STUDIO',
        title: ['Choose your', 'holiday frame.'],
        sub: 'Both black & white halves are developed. Pick the Christmas print frame and signature before printing.',
      },
      gsaving: {
        kicker: 'DARKROOM PRINTER',
        title: ['Printing', 'your strip.'],
        sub: 'Binding both halves onto archival holiday stock…',
      },
      loading: {
        kicker: 'OPENING PARCEL',
        title: ['Unwrapping', 'their half.'],
        sub: 'Loading your private Christmas photo session…',
      },
      missing: {
        kicker: 'PARCEL EXPIRED',
        title: ['This gift', 'has expired.'],
        sub: 'This QR pass is no longer available. Ask for a fresh pass or open a new booth.',
      },
      error: {
        kicker: 'CONNECTION PAUSED',
        title: ['Couldn’t wrap', 'just yet.'],
        sub: 'All four photos are safely held here — check your signal and retry.',
      },
    },

    buttons: {
      startHost: 'enter booth',
      startGuest: 'finish the poses',
      confirmFrame: 'print & send strip',
      shareQr: 'share qr',
      downloadQr: 'download qr',
      retake: 'retake',
      retryUpload: 'retry sending',
      startOwn: 'new booth',
      shareStrip: 'share strip',
      saveStrip: 'save png',
      replay: 'replay',
      layoutStrip: 'strip',
      layoutGrid: '2×2 sheet',
      retryCamera: 'retry cam',
      useVirtualCam: 'virtual cam',
      soundOn: 'sound',
      soundOff: 'muted',
    },

    hints: {
      camStarting: 'Initializing lens…',
      camReady: 'Webcam ready · Silver B&W 400',
      camDim: 'Low light — face a window or warm lamp',
      camBright: 'Bright light · Silver B&W 400',
      camVirtualAuto: 'No webcam detected — Virtual Studio Cam active',
      camVirtualOn: 'Virtual Studio Cam active (test mode)',
      camDenied: 'Camera blocked — allow access or switch to Virtual Studio Cam.',
      camNotFound: 'No webcam found — switch to Virtual Studio Cam.',
      camInUse: 'Webcam busy in another app — retry or use Virtual Studio Cam.',
      camGeneric: 'Could not open webcam — retry or use Virtual Studio Cam.',
      audioFallback: 'Silent beat mode — follow the lyrics on the right.',
      openingSlow: 'Opening their half…',
      uploading: 'Developing & uploading four B&W frames…',
      uploadFailed: 'Connection hiccup — your frames are safe, tap retry.',
      alreadyFinished: 'Someone has already completed this booth.',
      qrSharedToast: 'Christmas QR pass ready to send',
      qrSavedToast: 'Saved Christmas QR pass PNG',
      savedToast: 'Saved archival Christmas strip',
      printPrinting: 'Developing & feeding strip…',
      printDone: 'Click the printed strip to inspect full size',
      guestNotSent: 'Printed locally, but could not reach your person yet — tap retry.',
      guestResent: 'Sent — their keepsake parcel is unwrapping now.',
    },
  },
};

export default CONFIG;
