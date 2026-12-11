/**
 * Beat timing helpers — convert musical beat numbers + BPM into exact
 * second timestamps so swapping songs or retiming poses requires only config edits.
 */

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * Converts an array of beat numbers (0-based from offsetSec) at a given BPM
 * into sorted timestamps in seconds.
 *
 * Example: beatsToTimestamps([6, 13, 20, 27], 112, 0.25)
 *   -> [3.464, 7.214, 10.964, 14.714]
 */
export function beatsToTimestamps(beatNumbers, bpm, offsetSec = 0) {
  if (!Array.isArray(beatNumbers) || beatNumbers.length === 0) {
    throw new Error('beatNumbers must be a non-empty array');
  }
  const safeBpm = Number(bpm);
  if (!Number.isFinite(safeBpm) || safeBpm <= 0) {
    throw new Error('bpm must be a positive number');
  }
  const safeOffset = Number(offsetSec) || 0;
  const secPerBeat = 60 / safeBpm;
  return beatNumbers.map((beat) => {
    const b = Number(beat);
    if (!Number.isFinite(b) || b < 0) {
      throw new Error(`Invalid beat number: ${beat}`);
    }
    return Math.round((safeOffset + b * secPerBeat) * 1000) / 1000;
  });
}

/**
 * Resolves the active shooting schedule from CONFIG.music.
 * Supports fastMode (triggered via ?fast=1 for automated tests).
 */
export function resolveSchedule(musicConfig, { fastMode = false } = {}) {
  if (fastMode) {
    return {
      shots: [0.42, 0.88, 1.34, 1.8],
      end: 2.02,
      bpm: 132,
      beatDuration: 60 / 132,
      offsetSec: 0,
      countdownStepMs: 120,
    };
  }

  const bpm = Number(musicConfig.bpm) || 112;
  const offsetSec = Number(musicConfig.offsetSec) || 0;
  const beatDuration = 60 / bpm;

  const shots =
    Array.isArray(musicConfig.shotsOverride) && musicConfig.shotsOverride.length === 4
      ? musicConfig.shotsOverride.map(Number)
      : beatsToTimestamps(musicConfig.shotBeats || [6, 13, 20, 27], bpm, offsetSec);

  const lastShot = shots[shots.length - 1];
  const end =
    Number.isFinite(musicConfig.endOverride) && musicConfig.endOverride > lastShot
      ? Number(musicConfig.endOverride)
      : Math.max(
          lastShot + 0.45,
          Math.round((offsetSec + (Number(musicConfig.endBeat) || 29) * beatDuration) * 1000) / 1000
        );

  return {
    shots,
    end,
    bpm,
    beatDuration,
    offsetSec,
    countdownStepMs: Number(musicConfig.countdownStepMs) || 780,
  };
}

/**
 * Returns a 0..1 pulse envelope that peaks on every musical beat and decays smoothly,
 * used to synchronize the fairy lights garland to the music.
 */
export function beatPulseAt(elapsedSec, bpm, offsetSec = 0) {
  if (elapsedSec < offsetSec) return 0;
  const beatDur = 60 / (bpm || 112);
  const phase = ((elapsedSec - offsetSec) % beatDur) / beatDur;
  // Crisp attack + exponential falloff feels musical on LEDs
  return Math.exp(-phase * 5.2);
}

/**
 * Returns 0..1 progress inside the current pose window.
 */
export function shotProgress(elapsedSec, shots, shotIndex, leadInSec = 1.6) {
  const count = shots.length;
  if (shotIndex >= count) return 1;
  const start = shotIndex === 0 ? Math.min(0, shots[0] - leadInSec) : shots[shotIndex - 1];
  const target = shots[shotIndex];
  const span = Math.max(0.05, target - start);
  return clamp((elapsedSec - start) / span, 0, 1);
}
