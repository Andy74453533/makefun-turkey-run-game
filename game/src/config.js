// Gobble Dash — configuration: every tuning number lives here so the rest
// of the game reads plain values instead of magic numbers.
export const CONFIG = {
  // Logical canvas size. The canvas scales to the browser window.
  viewWidth: 960,
  viewHeight: 540,
  groundY: 462,

  // The turkey runs at a fixed screen x; the world scrolls past it.
  turkeyX: 170,
  turkeyWidth: 62,
  turkeyHeight: 64,
  turkeyDuckHeight: 40,

  // Physics (pixels, seconds).
  gravity: 2500,
  jumpVelocity: -860,
  dashVelocity: 620,

  // Run pacing.
  baseSpeed: 255,
  maxSpeed: 430,
  speedPerStage: 34,
  metersPerPixel: 1 / 52,
  escapeDistanceMeters: 1000,
  stageLengthMeters: 300,

  // The farmer.
  farmerStartGap: 230,
  farmerMaxGap: 260,
  farmerCatchGap: 0,
  farmerGainPerSecond: 2.5,
  hitGapPenalty: 72,
  cornGapBonus: 7,

  // Lives and scoring.
  startLives: 3,
  cornScore: 50,
  cornStreakBonus: 10,
  stageClearBonus: 250,
  invulnerableSeconds: 1.3,

  // Spawning (seconds between obstacles, shrinking as speed rises).
  spawnMinGap: 0.85,
  spawnMaxGap: 1.55,

  // Palette: one coherent autumn afternoon, farmyard to kitchen.
  palette: {
    skyFarm: ['#ffd9a0', '#ffb36b'],
    skyBarn: ['#f7c489', '#e89a5e'],
    skyKitchen: ['#e8a06a', '#c96f4a'],
    hillFar: '#c98d4e',
    hillNear: '#a86f3c',
    ground: '#8a5a2b',
    groundTop: '#b5773a',
  },
};

// The three stretches of the escape, farmyard to kitchen.
export const STAGES = [
  {
    name: 'Farmyard',
    untilMeters: 300,
    obstacles: ['fence', 'haybale', 'branch', 'corn'],
    sky: ['#ffd9a0', '#ffb36b'],
  },
  {
    name: 'The Barn',
    untilMeters: 600,
    obstacles: ['fence', 'haybale', 'branch', 'knife', 'corn'],
    sky: ['#f7c489', '#e89a5e'],
  },
  {
    name: 'The Kitchen',
    untilMeters: 1000,
    obstacles: ['fence', 'oven', 'knife', 'branch', 'corn'],
    sky: ['#e8a06a', '#c96f4a'],
  },
];

// Small deterministic RNG (mulberry32) so screenshot scenes are repeatable.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
