// Lumen Tide — tuning constants and palette.
// One job: every number the game balances on lives here, so a tweak never
// means hunting through the world or the renderer.
export const FIELD = { width: 960, height: 600 };

export const PLAYER = {
  radius: 15,
  accel: 2600,
  maxSpeed: 430,
  drag: 3.2,
  invulnerableSeconds: 1.6,
};

export const MOTE = {
  radius: 9,
  catchBonus: 6, // extra catch radius on top of the two radii
  baseFall: 72,
  fallPerWave: 9,
  sway: 26,
  goldenChance: 0.06,
  value: 10,
  goldenValue: 50,
  chargePerCatch: 1,
  goldenCharge: 2,
};

export const GLOOM = {
  radius: 16,
  baseFall: 58,
  fallPerWave: 11,
  novaValue: 25,
};

export const NOVA = {
  chargeMax: 8,
  radius: 270,
};

export const WAVES = {
  quotaBase: 12, // motes to catch to clear wave 1
  quotaPerWave: 4,
  spawnIntervalStart: 1.05, // seconds between mote spawns, wave 1
  spawnIntervalMin: 0.34,
  gloomIntervalStart: 2.6, // seconds between gloom spawns, wave 1
  gloomIntervalMin: 0.85,
  darterFromWave: 3,
  splitterFromWave: 5,
  bannerSeconds: 2.4,
};

export const LIVES_START = 3;
export const COMBO_STEP = 4; // every 4 chained catches the multiplier rises
export const COMBO_MAX_MULT = 5;

export const COLORS = {
  skyTop: '#0b1030',
  skyMid: '#131a4a',
  skyBottom: '#1d2352',
  hillFar: '#141a3d',
  hillNear: '#0e1330',
  auroraA: 'rgba(64, 224, 178, 0.20)',
  auroraB: 'rgba(120, 140, 255, 0.16)',
  auroraC: 'rgba(255, 120, 200, 0.10)',
  mote: '#ffd76a',
  moteCore: '#fff3c4',
  golden: '#ffe9a8',
  gloom: '#2a2140',
  gloomRim: '#ff4d6d',
  gloomEye: '#ff8fa3',
  playerGlow: '#ffb347',
  playerCore: '#fff7e0',
  flame: '#ff9d3c',
  flameLost: '#3a3f5e',
  hud: '#f4ead2',
  hudDim: '#9aa3c7',
  danger: '#ff5d73',
  nova: '#ffe9a8',
};
