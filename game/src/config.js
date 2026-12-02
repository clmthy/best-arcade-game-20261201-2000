// LUMEN DRIFT tuning: every number the game plays by, in one place.
// Canvas is a fixed 1280x720 stage; the page scales it with CSS.

export const STAGE_W = 1280;
export const STAGE_H = 720;
export const PLAY_TOP = 84; // entities spawn above this line; HUD lives above it

export const PLAYER = {
  radius: 22,
  accel: 3400,
  maxSpeed: 560,
  drag: 6.5,
  mousePull: 14,
  startX: STAGE_W / 2,
  startY: STAGE_H - 150,
  invulnSeconds: 1.6,
};

export const FALL = {
  shardSpeed: 150,
  orbSpeed: 185,
  speedPerWave: 16,
  maxSpeed: 430,
  swayAmp: 46,
};

// Spawn pacing per wave: interval shrinks, orb share grows, patterns unlock.
export const WAVES = [
  { seconds: 26, shardEvery: 0.62, orbEvery: 2.6, patterns: ['stream'] },
  { seconds: 26, shardEvery: 0.55, orbEvery: 2.2, patterns: ['stream', 'arc'] },
  { seconds: 28, shardEvery: 0.48, orbEvery: 1.9, patterns: ['stream', 'arc', 'veil'] },
  { seconds: 28, shardEvery: 0.43, orbEvery: 1.7, patterns: ['stream', 'arc', 'veil', 'spiral'] },
  { seconds: 30, shardEvery: 0.38, orbEvery: 1.5, patterns: ['stream', 'arc', 'veil', 'spiral', 'crosswind'] },
  { seconds: 32, shardEvery: 0.34, orbEvery: 1.35, patterns: ['stream', 'arc', 'veil', 'spiral', 'crosswind'] },
];
export const WAVE_AFTER_LAST = { seconds: 34, shardEvery: 0.30, orbEvery: 1.2, patterns: ['stream', 'arc', 'veil', 'spiral', 'crosswind'] };

export const SCORE = {
  shard: 10,
  bigShard: 25,
  graze: 25,
  daringBonus: 2, // multiplier on a shard caught close to a void orb
  waveClear: 100,
  waveClearPerWave: 50,
  comboStep: 10, // every 10 combo adds +1 to the multiplier
  comboCap: 5,
};

export const LIVES = { start: 3, max: 5 };

export const PICKUPS = {
  shieldSeconds: 8,
  magnetSeconds: 6,
  slowSeconds: 5,
  magnetRadius: 260,
  dropEveryCombo: 12, // a pickup drifts in every 12 combo
};

export const PALETTE = {
  skyTop: '#0b0d33',
  skyMid: '#141645',
  skyBottom: '#1d1440',
  gold: '#ffd76a',
  goldDeep: '#f0a13c',
  ember: '#ff9d5c',
  void: '#2a2140',
  voidRim: '#ff4d6d',
  voidCore: '#120e22',
  moth: '#fff3c4',
  mothWing: '#ffd76a',
  mothGlow: '#ffe9a8',
  teal: '#7fe7d2',
  pink: '#ff8fb0',
  ink: '#e8ecff',
  dim: '#9aa3c7',
};

export const GRAZE_DIST = 26; // how close an orb must pass to pay the graze bonus

export const SHOT_SEED = 1;
