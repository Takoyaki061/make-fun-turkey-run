// Gravy Break — one place for every number the game tunes by.
// The turkey auto-runs right while the world scrolls left; the player jumps,
// glides, slides and spits cranberries to stay ahead of the farmer.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 452;
export const STEP = 1 / 60;
export const BEST_KEY = 'gravy-break-best';

/** The turkey's body box, in pixels, and how it moves. */
export const TURKEY = {
  x: 210,
  width: 54,
  height: 64,
  jumpSpeed: 700,
  gravity: 1850,
  glideFall: 95,
  slideHeight: 34,
  runBob: 0.09,
};

/** The farmer never stops: how far behind the turkey he starts, and the gap that ends the run. */
export const FARMER = {
  startGap: 150,
  catchGap: 6,
  baseGain: 1.6,
  lungeGain: 28,
  lungeEvery: 7.5,
  stunPush: 130,
  decoyPause: 1.6,
};

/** One stage of the escape: its length in metres, its scroll speed and its hazards. */
export const STAGES = [
  {
    name: 'FARMYARD',
    subtitle: 'Dawn on the farm — run!',
    length: 520,
    speed: 300,
    sky: ['#f7b267', '#e07a4f'],
    ground: '#8a5a2b',
    grass: '#7d9b4a',
    hazards: ['fence', 'hay', 'puddle'],
    spawnGap: [1.0, 1.5],
  },
  {
    name: 'THE BARN',
    subtitle: 'Through the barn — mind the forks!',
    length: 520,
    speed: 345,
    sky: ['#c96f3f', '#7c3f2a'],
    ground: '#6b4423',
    grass: '#5d6b34',
    hazards: ['crate', 'fork', 'hay', 'fence', 'knife'],
    spawnGap: [0.9, 1.4],
  },
  {
    name: 'THE KITCHEN',
    subtitle: 'The oven is lit — almost out!',
    length: 520,
    speed: 390,
    sky: ['#e8a04c', '#a34d2d'],
    ground: '#9c6644',
    grass: '#b08968',
    hazards: ['knife', 'oven', 'pin', 'puddle'],
    spawnGap: [1.0, 1.5],
  },
];

export const TOTAL_LENGTH = STAGES.reduce((sum, stage) => sum + stage.length, 0);
export const LIVES = 3;
export const START_FEATHERS = 3;
export const CORN_SCORE = 10;
export const BERRY_SCORE = 5;
export const STAGE_BONUS = 250;
export const DODGE_SCORE = 25;

/** Hazard shapes: width/height in pixels and what beats them. */
export const HAZARD_DEFS = {
  fence: { width: 26, height: 52, beat: 'jump', label: 'Fence' },
  hay: { width: 64, height: 44, beat: 'jump', label: 'Hay bale' },
  puddle: { width: 92, height: 12, beat: 'jump', label: 'Mud puddle' },
  crate: { width: 58, height: 58, beat: 'jump', label: 'Crate stack' },
  fork: { width: 30, height: 74, beat: 'jump', label: 'Pitchfork' },
  knife: { width: 96, height: 30, beat: 'slide', label: 'Carving knife' },
  oven: { width: 60, height: 84, beat: 'jump', label: 'Oven blast' },
  pin: { width: 70, height: 26, beat: 'jump', label: 'Rolling pin' },
};
