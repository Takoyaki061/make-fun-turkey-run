// The screenshot scenes behind ?shot=start|play|end|escape.
// Each one plays the real rules forward from a fresh world with a fixed seed, steered by a
// simple autopilot (jump the hazard that is coming, slide under a sweeping knife, spit when the
// farmer closes in), so the frame is what a real game looks like and the same seed always
// gives the same frame. The end scene's pilot looks only a blink ahead, so it gets caught the
// way a hurried player does; the escape scene starts near the kitchen window and sprints out.
import { STEP, TURKEY } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, KIND_HAZARD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 16;
const SAMPLE = 1 / 30;

/** The next hazard the turkey will reach, if any. */
function nextHazard(state) {
  let best = null;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_HAZARD) continue;
    if (item.x + item.width < state.player.x) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

/** Jump for tall hazards, slide for sweeping knives, spit when the farmer is close. */
function autopilot(state, horizon) {
  const hazard = nextHazard(state);
  const player = state.player;
  const input = { jump: false, jumpHeld: false, slide: false, feather: false };
  // A sweeping knife is death to a jumping turkey, so near ANY knife the pilot never jumps
  // and never glides: it stays low and slides. (Checking only the nearest hazard missed a
  // knife hiding behind a puddle — the pilot jumped straight into it.)
  const knifeNear = state.items.some((item) => item.active && item.kind === KIND_HAZARD
    && item.sub === 'knife' && item.x - (player.x + player.width) < 420
    && item.x + item.width > player.x);
  if (hazard) {
    const gap = hazard.x - (player.x + player.width);
    const timeTo = gap / state.speed;
    if (hazard.sub === 'knife') {
      // Slide until the whole blade has passed, not just until its tip reaches the
      // turkey: the knife is 96 px wide, and standing up while it still overlaps kills.
      if (timeTo < horizon && hazard.x + hazard.width > player.x) input.slide = true;
    } else if (timeTo < 0.55 && player.grounded) {
      // Jump early and glide: a plain jump lands before a wide hazard (hay bale, puddle)
      // has cleared, clipping the turkey's feet on the way down. Gliding keeps it above
      // the hazard for the whole crossing — except near a knife, where staying low wins.
      input.jump = true;
      input.jumpHeld = !knifeNear;
    }
  }
  // While airborne and falling, keep gliding — unless a knife has come into range,
  // in which case drop fast and slide under it instead.
  if (!player.grounded && player.vy > 0 && !knifeNear) input.jumpHeld = true;
  // Hop the farmer's lunge: a jump as he grabs is a clean dodge — unless a knife is near,
  // in which case sliding dodges the lunge just as well and keeps the turkey low.
  if (state.farmer.telegraph > 0 && player.grounded) {
    if (knifeNear) input.slide = true;
    else input.jump = true;
  }
  if (state.farmer.gap < 60 && state.berries > 0) input.spit = true;
  if (state.farmer.gap < 45 && state.feathers > 0 && state.time > 3) input.feather = true;
  return input;
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end' && name !== 'escape') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { jump: false, jumpHeld: false, slide: false }, false);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'escape') {
    // Start 40 m from the window, in the kitchen, farmer far behind.
    state.distance = 1520;
    state.stageIndex = 2;
    state.stageStart = 1040;
    state.farmer.gap = 190;
    state.score = 2450;
    state.berries = 2;
    for (let i = 0; i < 4000; i += 1) {
      const input = autopilot(state, 0.7);
      if (input.spit) world.spit();
      if (input.feather) world.dropFeather();
      const events = world.step(STEP, input, false);
      if (events & EVENT_ESCAPED) break;
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: state.score };
  }
  const limit = name === 'end' ? 600 : PLAY_SECONDS;
  const horizon = name === 'end' ? 0.25 : 0.7;
  if (name === 'play') {
    // The cover frame is a kitchen run: oven, carving knife and the farmer close behind,
    // so one screenshot shows the whole game instead of only the farmyard.
    state.distance = 1100;
    state.stageIndex = 2;
    state.stageStart = 1040;
    state.farmer.gap = 100;
    state.score = 1800;
    state.berries = 3;
    state.feathers = 3;
  }
  for (let i = 0; i < limit / STEP; i += 1) {
    const input = autopilot(state, horizon);
    if (input.spit) world.spit();
    if (input.feather) world.dropFeather();
    const events = world.step(STEP, input, false);
    if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
  }
  const over = state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
