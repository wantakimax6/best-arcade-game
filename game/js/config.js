// LANTERNFALL — config.js
// Every tuning number and palette entry for the game lives here, so the
// rest of the code reads like the design instead of a pile of literals.

export const VIEW = { width: 960, height: 720 };

export const ARENA = {
  groundY: 648, // the lantern line: anything crossing it hits the lantern
  railY: 612, // the turret rail the keeper slides along
  leftWall: 36,
  rightWall: 924,
};

export const PLAYER = {
  radius: 22,
  speed: 460, // px per second along the rail
  fireInterval: 0.135, // seconds between shots
  rapidFireInterval: 0.07,
  bulletSpeed: 720,
  bulletRadius: 5,
  maxLives: 3,
  tripleDuration: 9,
  rapidDuration: 9,
  shieldDuration: 12,
};

export const ENEMY_KINDS = {
  cinderling: { hp: 1, radius: 15, speed: 62, score: 50, color: '#ff9a3c', emberChance: 0.55 },
  wisp: { hp: 1, radius: 10, speed: 128, score: 80, color: '#ffe066', emberChance: 0.45 },
  ashmoth: { hp: 2, radius: 17, speed: 74, score: 120, color: '#c77dff', emberChance: 0.65 },
  gloombat: { hp: 2, radius: 16, speed: 150, score: 150, color: '#7bd389', emberChance: 0.6 },
  magmabrute: { hp: 7, radius: 30, speed: 38, score: 400, color: '#ff5964', emberChance: 1.0 },
};

export const SCORING = {
  emberValue: 25, // base points for catching a falling ember
  comboWindow: 4, // seconds before an uncaught ember breaks the combo
  comboStep: 0.1, // +10% score per combo step
  comboCap: 10, // combo stops paying extra past this many catches
  waveClearBonus: 250,
  waveBonusPerWave: 50,
};

export const WAVES = {
  baseCount: 6, // enemies in wave 1
  perWave: 3, // extra enemies each later wave
  speedGrowth: 0.055, // +5.5% enemy speed per wave
  hpGrowthWave: 6, // from this wave on, cinderlings take 2 hits
  spawnGap: 0.62, // seconds between spawns inside a wave
  intermission: 3.2, // seconds of calm between waves
};

export const PALETTE = {
  skyTop: '#070a24',
  skyMid: '#131a4a',
  skyLow: '#2a1650',
  auroraA: '#2ee6a8',
  auroraB: '#4de3ff',
  auroraC: '#b388ff',
  star: '#dfe8ff',
  ground: '#0d0a1e',
  groundEdge: '#3d2b6b',
  lanternGlow: '#ffc46b',
  playerBody: '#e8f4ff',
  playerTrim: '#4de3ff',
  bullet: '#aef7ff',
  text: '#f4f1ff',
  mutedText: '#b9b3d9',
  danger: '#ff5964',
  gold: '#ffd166',
};

export const POWERUPS = {
  triple: { label: 'TRIPLE SHOT', color: '#4de3ff', chance: 0.035 },
  rapid: { label: 'RAPID FIRE', color: '#ffe066', chance: 0.03 },
  shield: { label: 'LANTERN SHIELD', color: '#7bd389', chance: 0.025 },
};

// A tiny deterministic random source so screenshot scenes reproduce.
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
