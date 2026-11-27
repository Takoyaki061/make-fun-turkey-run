// The game itself: one fixed-step update of the turkey, the farmer and the world.
// The turkey auto-runs right; the player jumps, glides, slides, drops feather decoys and
// spits cranberries. The farmer chases the turkey's last known position, lunges on a timer,
// stops to peck at a dropped feather, and wins when the gap closes or the turkey's hearts run out.
import {
  BERRY_SCORE,
  CORN_SCORE,
  DODGE_SCORE,
  FARMER,
  GROUND_Y,
  HAZARD_DEFS,
  LIVES,
  STAGES,
  STAGE_BONUS,
  START_FEATHERS,
  STEP,
  TOTAL_LENGTH,
  TURKEY,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_STAGE = 8;

export const KIND_HAZARD = 'hazard';
export const KIND_CORN = 'corn';
export const KIND_BERRY = 'berry';
export const KIND_DRUMSTICK = 'drumstick';
export const KIND_FEATHER = 'feather';

function overlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    feathers: START_FEATHERS,
    berries: 0,
    stageIndex: 0,
    stageStart: 0,
    speed: STAGES[0].speed,
    over: false,
    escaped: false,
    caughtReason: '',
    message: '',
    messageUntil: 0,
    flash: 0,
    player: {
      x: TURKEY.x,
      y: GROUND_Y - TURKEY.height,
      width: TURKEY.width,
      height: TURKEY.height,
      vy: 0,
      grounded: true,
      sliding: false,
      gliding: false,
      stumble: 0,
      invulnerableUntil: 0,
    },
    farmer: {
      gap: FARMER.startGap,
      lungeTimer: FARMER.lungeEvery,
      lunging: 0,
      telegraph: 0,
      stunnedUntil: 0,
      decoyUntil: 0,
      bob: 0,
    },
    items: [],
    particles: [],
    nextSpawnAt: 420,
    nextCornAt: 180,
    spit: null,
  };

  function stage() {
    return STAGES[state.stageIndex];
  }

  function say(text, seconds) {
    state.message = text;
    state.messageUntil = state.time + seconds;
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x,
        y,
        vx: random.range(-140, 60),
        vy: random.range(-220, -40),
        life: random.range(0.4, 0.9),
        color,
        size: random.range(3, 7),
      });
    }
  }

  function spawnHazard() {
    const kind = random.pick(stage().hazards);
    const def = HAZARD_DEFS[kind];
    const x = 1000 + random.range(0, 120);
    state.items.push({
      kind: KIND_HAZARD,
      sub: kind,
      x,
      y: GROUND_Y - def.height,
      width: def.width,
      height: def.height,
      active: true,
      passed: false,
      flame: 0,
    });
  }

  function spawnPickup(kind, x, y) {
    state.items.push({ kind, sub: kind, x, y, width: 26, height: 26, active: true, passed: false });
  }

  function reset() {
    const fresh = createWorld(random);
    Object.keys(fresh.state).forEach((key) => {
      state[key] = fresh.state[key];
    });
    state.items = fresh.state.items;
    state.particles = fresh.state.particles;
    state.player = fresh.state.player;
    state.farmer = fresh.state.farmer;
  }

  /** Fire the charged gobble-spit: a spray of cranberries that stuns the farmer. */
  function spit() {
    if (state.berries <= 0 || state.spit) return false;
    state.berries -= 1;
    state.spit = { x: state.player.x - 8, y: state.player.y + 20, vx: -520, life: 0.7, hit: false };
    burst(state.player.x - 10, state.player.y + 20, '#a4133c', 8);
    return true;
  }

  /** Drop a feather decoy behind the turkey; the farmer stops to peck at it. */
  function dropFeather() {
    if (state.feathers <= 0) return false;
    state.feathers -= 1;
    state.items.push({
      kind: KIND_FEATHER,
      sub: 'feather',
      x: state.player.x - 30,
      y: GROUND_Y - 10,
      width: 22,
      height: 12,
      active: true,
      passed: false,
    });
    return true;
  }

  function hurt(reason) {
    const player = state.player;
    if (state.time < player.invulnerableUntil) return 0;
    state.lives -= 1;
    player.stumble = 0.55;
    player.invulnerableUntil = state.time + 1.4;
    state.flash = 0.35;
    state.farmer.gap = Math.max(FARMER.catchGap, state.farmer.gap - 46);
    burst(player.x + 20, player.y + 20, '#e07a4f', 14);
    if (state.lives <= 0) {
      state.over = true;
      state.escaped = false;
      state.caughtReason = reason;
      return EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, input, charging) {
    if (state.over) return state.escaped ? EVENT_ESCAPED : EVENT_OVER;
    const player = state.player;
    const farmer = state.farmer;
    const current = stage();
    state.time += dt;
    state.speed = current.speed;
    let events = 0;

    // --- Turkey movement: run, jump, glide, slide. ---
    const wasGrounded = player.grounded;
    if (input.jump && player.grounded) {
      player.vy = -TURKEY.jumpSpeed;
      player.grounded = false;
      player.sliding = false;
    }
    if (!player.grounded && input.jumpHeld && player.vy > 0) {
      player.gliding = true;
      player.vy = Math.min(player.vy, TURKEY.glideFall);
    } else {
      player.gliding = false;
    }
    player.sliding = input.slide && player.grounded;
    player.vy += TURKEY.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= GROUND_Y - player.height) {
      player.y = GROUND_Y - player.height;
      player.vy = 0;
      player.grounded = true;
    }
    if (player.stumble > 0) player.stumble -= dt;

    const height = player.sliding ? TURKEY.slideHeight : TURKEY.height;
    const box = { x: player.x, y: player.y + (player.height - height), width: player.width, height };

    // --- The world scrolls: distance grows, items move left. ---
    const scroll = state.speed * dt * (player.stumble > 0 ? 0.45 : 1);
    state.distance += (scroll / 60) * 0.55;
    state.score += scroll * 0.02;

    if (state.distance >= state.stageStart + current.length && state.stageIndex < STAGES.length - 1) {
      state.stageIndex += 1;
      state.stageStart = state.distance;
      state.score += STAGE_BONUS;
      farmer.gap = Math.min(farmer.gap + 70, 220);
      events |= EVENT_STAGE;
      say(`${STAGES[state.stageIndex].name} — keep running!`, 2.2);
      burst(player.x + 30, player.y, '#ffd166', 16);
    }
    if (state.distance >= TOTAL_LENGTH && !state.over) {
      state.over = true;
      state.escaped = true;
      state.score += 500;
      return EVENT_ESCAPED;
    }

    // --- Spawning: hazards ahead, corn arcs and cranberry clusters between them. ---
    state.nextSpawnAt -= scroll;
    if (state.nextSpawnAt <= 0) {
      spawnHazard();
      state.nextSpawnAt = random.range(current.spawnGap[0], current.spawnGap[1]) * 420;
    }
    state.nextCornAt -= scroll;
    if (state.nextCornAt <= 0) {
      const baseY = GROUND_Y - random.range(70, 150);
      for (let i = 0; i < 3; i += 1) spawnPickup(KIND_CORN, 1020 + i * 46, baseY - Math.abs(i - 1) * 26);
      if (random.next() < 0.5) {
        for (let i = 0; i < 3; i += 1) spawnPickup(KIND_BERRY, 1020 + i * 40, GROUND_Y - 170 - i * 8);
      }
      if (random.next() < 0.18) spawnPickup(KIND_DRUMSTICK, 1040, GROUND_Y - 120);
      state.nextCornAt = random.range(520, 900);
    }

    // --- The farmer: closes in, lunges on a timer, pecks at feathers, gets stunned. ---
    farmer.bob += dt * 10;
    if (state.time < farmer.stunnedUntil || state.time < farmer.decoyUntil) {
      farmer.lunging = 0;
      farmer.telegraph = 0;
    } else {
      farmer.gap -= FARMER.baseGain * dt * (player.stumble > 0 ? 2.2 : 1);
      farmer.lungeTimer -= dt;
      if (farmer.lungeTimer <= 0 && farmer.telegraph <= 0) {
        farmer.telegraph = 0.7;
        farmer.lungeTimer = FARMER.lungeEvery;
      }
      if (farmer.telegraph > 0) {
        farmer.telegraph -= dt;
        if (farmer.telegraph <= 0) {
          farmer.lunging = 0.35;
          if (player.grounded && !player.sliding) {
            farmer.gap -= FARMER.lungeGain;
            say('The farmer lunges!', 1);
          } else {
            state.score += DODGE_SCORE;
            say(`Dodged! +${DODGE_SCORE}`, 1);
          }
        }
      }
      if (farmer.lunging > 0) farmer.lunging -= dt;
    }
    if (farmer.gap <= FARMER.catchGap) {
      state.over = true;
      state.escaped = false;
      state.caughtReason = 'The farmer grabbed you by the drumstick.';
      return EVENT_OVER;
    }

    // --- Items: move, collide, expire. ---
    for (let i = state.items.length - 1; i >= 0; i -= 1) {
      const item = state.items[i];
      if (!item.active) continue;
      if (item.kind === KIND_FEATHER) {
        item.x -= scroll;
      } else {
        item.x -= scroll;
      }
      if (item.x + item.width < -40) {
        item.active = false;
        continue;
      }
      if (item.kind === KIND_HAZARD) {
        if (item.sub === 'oven') item.flame = 0.5 + 0.5 * Math.sin(state.time * 6 + item.x * 0.01);
        const hazardBox = {
          x: item.x,
          y: item.sub === 'knife' ? GROUND_Y - 88 + Math.sin(state.time * 3 + item.x * 0.005) * 7 : item.y,
          width: item.width,
          height: item.sub === 'knife' ? 30 : item.height,
        };
        if (overlap(box, hazardBox)) {
          item.active = false;
          events |= hurt(item.sub === 'oven' ? 'The oven blast singed your tail feathers.' : `A ${HAZARD_DEFS[item.sub].label.toLowerCase()} caught you.`);
          if (state.over) return events | EVENT_OVER;
        } else if (!item.passed && item.x + item.width < player.x) {
          item.passed = true;
          state.score += 15;
        }
      } else if (item.kind === KIND_FEATHER) {
        const farmerX = player.x - farmer.gap;
        if (Math.abs(item.x - farmerX) < 46 && state.time >= farmer.decoyUntil) {
          farmer.decoyUntil = state.time + FARMER.decoyPause;
          item.active = false;
          say('The farmer stops to peck the feather!', 1.4);
        }
      } else if (overlap(box, item)) {
        item.active = false;
        if (item.kind === KIND_CORN) {
          state.score += CORN_SCORE;
          burst(item.x, item.y, '#ffd166', 6);
        } else if (item.kind === KIND_BERRY) {
          state.berries += 1;
          state.score += BERRY_SCORE;
          burst(item.x, item.y, '#c9184a', 6);
        } else if (item.kind === KIND_DRUMSTICK) {
          state.lives = Math.min(LIVES, state.lives + 1);
          state.feathers += 1;
          state.score += 100;
          say('Golden drumstick! +1 life, +1 feather', 1.6);
          burst(item.x, item.y, '#ffd166', 18);
        }
      }
    }

    // --- The gobble-spit flies and stuns the farmer (or smashes a knife). ---
    if (state.spit) {
      const spit = state.spit;
      spit.x += spit.vx * dt;
      spit.life -= dt;
      const farmerX = player.x - farmer.gap;
      if (!spit.hit && spit.x < farmerX + 40 && spit.x > farmerX - 60 && spit.y > GROUND_Y - 140) {
        spit.hit = true;
        farmer.stunnedUntil = state.time + 1.8;
        farmer.gap = Math.min(farmer.gap + FARMER.stunPush, 260);
        say('SPLAT! The farmer is stunned!', 1.4);
        burst(farmerX, GROUND_Y - 90, '#c9184a', 16);
      }
      if (spit.life <= 0 || spit.x < -20) state.spit = null;
    }

    // --- Particles and flash decay. ---
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    if (state.flash > 0) state.flash -= dt;
    if (wasGrounded === false && player.grounded) burst(player.x + 20, GROUND_Y, '#d9c7a7', 5);
    void charging;
    return events;
  }

  return { state, step, reset, spit, dropFeather, stage };
}
