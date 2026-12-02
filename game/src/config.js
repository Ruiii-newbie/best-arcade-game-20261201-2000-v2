// Lumen Drift — tuning numbers. One place for every constant the world and the
// renderer share, so a balance change never means hunting through two files.
export const FIELD = { width: 960, height: 540 };

export const PLAYER = {
  radius: 13,
  speed: 360, // px per second on keys
  mouseSpeed: 620, // px per second when steering with the pointer
  dashSpeed: 980,
  dashTime: 0.16, // seconds of dash
  dashCooldown: 1.5, // seconds before the next dash
  invulnerableAfterHit: 1.4, // seconds of grace after losing a life
  maxLives: 5,
  startLives: 3,
};

// Spores are the points. A spore is worth SPORE_POINTS times the combo multiplier.
export const SPORE = { radius: 11, points: 10, fallSpeed: 46 };
export const EMBER = { radius: 12, points: 50, fallSpeed: 60, everySpores: 14 };
export const SHARD = { radius: 15, grazeDistance: 30, points: 5 };
export const POWERUP = { radius: 13, fallSpeed: 55 };

// A pickup chain inside COMBO_WINDOW seconds raises the multiplier by one step,
// up to COMBO_MAX. Any hit, or the window lapsing, drops it back to x1.
export const COMBO_WINDOW = 2.6;
export const COMBO_MAX = 8;

// Waves: each wave lasts WAVE_SECONDS; every wave the reef gets faster and busier.
export const WAVE_SECONDS = 24;
export const WAVE_CLEAR_BONUS = 100;

// Spawn pacing (seconds between spawns at wave 1; each wave multiplies by the
// matching WAVE_FACTOR, floored at the matching MIN).
export const SPAWN = {
  sporeEvery: 0.45,
  sporeWaveFactor: 0.96,
  sporeMin: 0.26,
  shardEvery: 1.3,
  shardWaveFactor: 0.88,
  shardMin: 0.5,
  powerupEvery: 11,
};

// Speed growth per wave.
export const SPEED = {
  shardBase: 95,
  shardPerWave: 16,
  shardMax: 330,
  sporePerWave: 4,
};

// Power-up durations in seconds.
export const POWER = { shieldHits: 1, magnet: 7, slow: 5, slowFactor: 0.55 };

export const COLORS = {
  backgroundTop: '#111839',
  backgroundBottom: '#0a333a',
  reef: '#0d2b3d',
  wisp: '#ffe9a8',
  wispCore: '#fff7d6',
  spore: '#7dffd4',
  ember: '#ffc53d',
  shard: '#ff4d6d',
  shardEdge: '#ff8fa3',
  heart: '#ff5d73',
  shield: '#6ec6ff',
  magnet: '#c792ff',
  slow: '#8affc1',
  text: '#eaf6ff',
  dimText: '#9fb8cc',
};
