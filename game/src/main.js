// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the spawn pattern. ?shot=start|play|end|escape (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_ESCAPED, EVENT_HIT, EVENT_OVER, EVENT_STAGE } from './world.js';
import { ACTION_CONFIRM, ACTION_FEATHER, ACTION_JUMP, ACTION_PAUSE, ACTION_RESTART, ACTION_SLIDE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let charging = false;
  const input = createInput(canvas, (down) => {
    charging = down;
    if (!down && screen === SCREEN_PLAY) {
      if (world.spit()) audio.spit();
    }
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.startMusic();
    announce(`Playing. ${world.state.lives} lives. Run!`);
  }

  function endGame(escaped) {
    screen = SCREEN_OVER;
    audio.stopMusic();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (escaped) {
      audio.escaped();
      announce(`Escaped! Score ${world.state.score}. Best ${best}.`);
    } else {
      audio.caught();
      announce(`Caught. Score ${world.state.score}. Best ${best}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    const jumpPressed = input.wasPressed(ACTION_JUMP) || input.wasPressed(ACTION_CONFIRM);
    const slideHeld = input.isHeld(ACTION_SLIDE);
    const jumpHeld = input.isHeld(ACTION_JUMP);

    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jump: false, jumpHeld: false, slide: false }, false);
      if (jumpPressed) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (input.wasPressed(ACTION_PAUSE)) {
        screen = SCREEN_PAUSED;
        audio.stopMusic();
        announce('Paused.');
      } else {
        if (input.wasPressed(ACTION_FEATHER)) {
          if (world.dropFeather()) audio.feather();
        }
        let steps = 0;
        while (accumulator >= STEP && steps < 5) {
          const events = world.step(STEP, {
            jump: jumpPressed && steps === 0,
            jumpHeld,
            slide: slideHeld,
          }, charging);
          accumulator -= STEP;
          steps += 1;
          if (events & EVENT_HIT) {
            audio.hit();
            announce(`Hit! ${world.state.lives} lives left.`);
          }
          if (events & EVENT_STAGE) audio.stageClear();
          if (events & EVENT_OVER) {
            endGame(false);
            break;
          }
          if (events & EVENT_ESCAPED) {
            endGame(true);
            break;
          }
        }
        if (steps === 5) accumulator = 0;
      }
    } else if (screen === SCREEN_PAUSED) {
      if (input.wasPressed(ACTION_PAUSE) || jumpPressed) {
        screen = SCREEN_PLAY;
        audio.startMusic();
        announce('Playing.');
      }
    } else if (screen === SCREEN_OVER) {
      if (input.wasPressed(ACTION_RESTART) || jumpPressed) startGame();
    }

    renderer.draw(world.state, screen, best);
    input.endFrame();
  }

  announce('Gravy Break. Press Space or click to run from the farmer.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
