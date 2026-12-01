// config.js — every tuning number for EMBER SKIFF lives here, in one place.
// Change a number here and the whole game retunes; no other file holds magic numbers.

export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 540;

export const PLAYER = {
  width: 64,
  height: 30,
  speed: 460,            // pixels per second, keyboard
  mouseFollow: 14,       // lerp rate toward the mouse
  startX: VIEW_WIDTH / 2,
  startY: VIEW_HEIGHT - 64,
  minY: 150,             // the skiff patrols the lower band of the canyon
  maxY: VIEW_HEIGHT - 46,
  invulnerableSeconds: 1.6,
};

export const LIVES_START = 3;

export const EMBER = {
  baseFallSpeed: 118,
  fallSpeedPerWave: 13,
  swayAmplitude: 26,
  swayFrequency: 1.7,
  radius: 11,
  points: 10,
  goldenPoints: 50,
  goldenChance: 0.06,   // a golden ember is worth 5x and glows brighter
};

export const CINDER = {
  baseFallSpeed: 205,
  fallSpeedPerWave: 17,
  radius: 13,
  nearMissDistance: 46, // passing closer than this without a hit pays the risk bonus
  nearMissPoints: 25,
};

export const COMBO = {
  perCatch: 1,
  perMultiplierStep: 5,  // every 5 unbroken catches the multiplier climbs
  maxMultiplier: 5,
  edgeCatchBonus: 2,     // catching within 70px of a canyon wall pays double
  edgeZoneWidth: 70,
};

export const WAVES = {
  durationSeconds: 26,   // a wave ends on the clock; the next one hits harder
  emberIntervalStart: 0.62,
  emberIntervalMin: 0.24,
  cinderIntervalStart: 2.6,
  cinderIntervalMin: 0.85,
  // Named escalation patterns, one per wave, cycling. Each wave also mixes
  // the pattern of the wave before it so the field never feels empty.
  patterns: [
    'EMBER RAIN',
    'CROSSWIND',
    'TWIN STREAMS',
    'CINDER STORM',
    'GOLD RUSH',
    'SPIRAL FALL',
  ],
};

export const SCORING = {
  waveClearBonus: 100,   // paid at the end of every survived wave, times the wave number
};

export const COLORS = {
  skyTop: '#160b33',
  skyBottom: '#0b0a1e',
  emberGold: '#ffc233',
  emberCore: '#fff3c4',
  goldenHalo: '#ffe98a',
  cinderRed: '#ff3b30',
  cinderCore: '#ff8a70',
  skiffHull: '#2fd6c8',
  skiffGlow: '#8ff5e8',
  textWarm: '#ffe9b0',
  textDim: '#b9a8e8',
  danger: '#ff5a4d',
};
