// waves.js — the escalation. Each wave is a named pattern with its own spawn
// rhythm; the numbers tighten every wave so the field gets denser and faster
// in a way the player can read at a glance from the banner.

import { WAVES, EMBER, CINDER } from './config.js';

export function patternForWave(wave) {
  return WAVES.patterns[(wave - 1) % WAVES.patterns.length];
}

export function emberIntervalForWave(wave) {
  const interval = WAVES.emberIntervalStart - 0.05 * (wave - 1);
  return Math.max(WAVES.emberIntervalMin, interval);
}

export function cinderIntervalForWave(wave) {
  const interval = WAVES.cinderIntervalStart - 0.28 * (wave - 1);
  return Math.max(WAVES.cinderIntervalMin, interval);
}

// How many cinders a wave may hold at once: the storm grows, but never
// past a cap the eye can still track.
export function maxCindersForWave(wave) {
  return Math.min(2 + wave, 9);
}

export function createWaveState() {
  return {
    wave: 1,
    waveTime: 0,
    bannerTime: 0,
    emberTimer: 0.4,
    cinderTimer: 2.2,
    pattern: patternForWave(1),
  };
}

// Advance the wave clock. Returns 'wave-clear' when the wave's time is up
// (the wave number is bumped by the caller so the bonus can be paid first).
export function updateWaveClock(waveState, dt) {
  waveState.waveTime += dt;
  if (waveState.bannerTime > 0) waveState.bannerTime -= dt;
  if (waveState.waveTime >= WAVES.durationSeconds) return 'wave-clear';
  return null;
}

export function startWave(waveState, wave) {
  waveState.wave = wave;
  waveState.waveTime = 0;
  waveState.bannerTime = 2.6;
  waveState.emberTimer = 0.3;
  waveState.cinderTimer = 1.8;
  waveState.pattern = patternForWave(wave);
}

// One spawn tick: returns the list of things to spawn this frame so the
// caller owns the actual entity creation.
export function waveSpawnTick(waveState, dt, cinderCount) {
  const spawns = [];
  waveState.emberTimer -= dt;
  waveState.cinderTimer -= dt;

  const pattern = waveState.pattern;
  if (waveState.emberTimer <= 0) {
    waveState.emberTimer = emberIntervalForWave(waveState.wave);
    // Twin streams and spiral falls drop embers in pairs.
    const batch = pattern === 'TWIN STREAMS' || pattern === 'SPIRAL FALL' ? 2 : 1;
    for (let i = 0; i < batch; i++) spawns.push({ kind: 'ember' });
    if (pattern === 'GOLD RUSH') spawns.push({ kind: 'ember', golden: true });
  }
  if (waveState.cinderTimer <= 0 && cinderCount < maxCindersForWave(waveState.wave)) {
    waveState.cinderTimer = cinderIntervalForWave(waveState.wave);
    const batch = pattern === 'CINDER STORM' ? 2 : 1;
    for (let i = 0; i < batch; i++) spawns.push({ kind: 'cinder' });
  }
  return spawns;
}

// Golden embers are rare on purpose: one in sixteen spawns, more often in
// a gold rush. The caller passes its own random draw.
export function isGoldenSpawn(rng, pattern) {
  if (pattern === 'GOLD RUSH') return rng() < 0.22;
  return rng() < EMBER.goldenChance;
}
