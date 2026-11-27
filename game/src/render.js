// Everything the eye sees: the farmyard, the barn and the kitchen, the turkey, the farmer,
// the hazards, the HUD and the title / pause / end screens. All art is drawn on the canvas —
// no image files, no network — in one coherent autumn palette.
import { GROUND_Y, HAZARD_DEFS, STAGES, TOTAL_LENGTH, TURKEY, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#3b2314';
const CREAM = '#fff3d6';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scaleX = canvas.width / VIEW.width;
  const scaleY = canvas.height / VIEW.height;

  function drawBackground(state, time) {
    const stage = STAGES[state.stageIndex];
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, stage.sky[0]);
    grad.addColorStop(0.75, stage.sky[1]);
    grad.addColorStop(1, '#5c2e1a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // Low autumn sun and drifting leaves.
    ctx.fillStyle = '#ffd97a';
    ellipse(ctx, 830, 84, 42, 42);
    ctx.fillStyle = 'rgba(255, 190, 90, 0.25)';
    ellipse(ctx, 830, 84, 60, 60);
    ctx.fillStyle = '#c96f3f';
    for (let i = 0; i < 6; i += 1) {
      const lx = ((i * 173 + time * 22) % 1000) - 20;
      const ly = 60 + ((i * 67 + time * 14) % 220);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(time * 0.8 + i);
      ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    }

    // Distant silhouettes: barn roof, trees, fence posts, kitchen window.
    ctx.fillStyle = 'rgba(59, 35, 20, 0.35)';
    if (state.stageIndex === 0) {
      ctx.fillRect(40, 300, 150, 120);
      ctx.beginPath();
      ctx.moveTo(20, 300);
      ctx.lineTo(115, 250);
      ctx.lineTo(210, 300);
      ctx.closePath();
      ctx.fill();
      ellipse(ctx, 700, 330, 60, 90);
      ellipse(ctx, 780, 350, 46, 70);
    } else if (state.stageIndex === 1) {
      ctx.fillRect(0, 180, 60, 240);
      ctx.fillRect(880, 200, 80, 220);
      ctx.fillRect(120, 320, 200, 100);
      ctx.fillRect(620, 300, 220, 120);
    } else {
      ctx.fillStyle = 'rgba(255, 243, 214, 0.16)';
      for (let i = 0; i < 4; i += 1) ctx.fillRect(90 + i * 220, 60, 120, 150);
      ctx.fillStyle = 'rgba(59, 35, 20, 0.35)';
      ctx.fillRect(60, 380, 840, 40);
    }

    // Ground and a grassy edge.
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 12; i += 1) {
      const gx = ((i * 83 + state.distance * 9) % 1000) - 20;
      ctx.fillRect(gx, GROUND_Y + 26, 34, 4);
    }
  }

  function drawTurkey(state, time) {
    const p = state.player;
    const sliding = p.sliding;
    const bob = p.grounded ? Math.sin(time * 14) * 2 : 0;
    const x = p.x;
    const y = p.y + bob;
    const h = sliding ? 34 : 64;
    // Ground shadow: shrinks and fades as the turkey rises, so a jump reads as height.
    const airHeight = Math.max(0, GROUND_Y - (p.y + p.height));
    const shadowScale = Math.max(0.4, 1 - airHeight / 260);
    ctx.save();
    ctx.globalAlpha = 0.28 * shadowScale;
    ctx.fillStyle = '#000';
    ellipse(ctx, x + 27, GROUND_Y + 5, 26 * shadowScale, 6);
    ctx.restore();
    const blink = state.time < p.invulnerableUntil && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.45;
    ctx.translate(x + 27, y + h);

    // Tail fan.
    ctx.fillStyle = '#7a4a21';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.38 - Math.PI / 2);
      ellipse(ctx, 0, -30, 9, 26);
      ctx.restore();
    }
    ctx.fillStyle = '#a86a32';
    for (let i = -1; i <= 1; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.38 - Math.PI / 2);
      ellipse(ctx, 0, -24, 6, 18);
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#8d5a2b';
    ellipse(ctx, 0, -22, 24, 26);
    ctx.fillStyle = '#b07a3e';
    ellipse(ctx, 0, -16, 16, 16);
    // Wing, flapping in the air.
    ctx.fillStyle = '#6e4218';
    const wingAngle = p.grounded ? 0.25 : -0.5 + Math.sin(time * 18) * 0.25;
    ctx.save();
    ctx.translate(-6, -26);
    ctx.rotate(wingAngle);
    ellipse(ctx, -12, 0, 16, 8);
    ctx.restore();
    // Neck and head.
    ctx.fillStyle = '#8d5a2b';
    ctx.fillRect(12, -52, 10, 26);
    ctx.fillStyle = '#d98a4a';
    ellipse(ctx, 18, -54, 12, 11);
    // Wattle and beak.
    ctx.fillStyle = '#c9184a';
    ellipse(ctx, 22, -44, 4, 7);
    ctx.fillStyle = '#e8a13c';
    ctx.beginPath();
    ctx.moveTo(28, -56);
    ctx.lineTo(42, -52);
    ctx.lineTo(28, -48);
    ctx.closePath();
    ctx.fill();
    // Eye, wide with panic.
    ctx.fillStyle = '#fff';
    ellipse(ctx, 20, -58, 4, 4);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 21, -58, 2, 2);
    // Legs, running.
    ctx.strokeStyle = '#e8a13c';
    ctx.lineWidth = 4;
    const runPhase = p.grounded ? Math.sin(time * 16) * 8 : 4;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-6 + runPhase, 0);
    ctx.moveTo(8, -4);
    ctx.lineTo(8 - runPhase, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawFarmer(state, time) {
    const farmer = state.farmer;
    const px = state.player.x - farmer.gap;
    if (px < -120) return;
    const stunned = state.time < farmer.stunnedUntil;
    const decoyed = state.time < farmer.decoyUntil;
    const y = GROUND_Y;
    const bob = Math.sin(farmer.bob) * 3;
    ctx.save();
    ctx.translate(px + 30, y + bob);
    // Cast shadow on the ground, offset toward the camera, so the farmer reads as
    // a body behind the turkey rather than painted on top of it.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ellipse(ctx, 0, 4, 34, 7);
    if (stunned) ctx.globalAlpha = 0.7;
    // Legs and overalls (darker than the turkey's browns, so the two never share a read).
    ctx.fillStyle = '#22355e';
    ctx.fillRect(-14, -52, 12, 52);
    ctx.fillRect(4, -52, 12, 52);
    ctx.fillStyle = '#2f5b8f';
    ctx.fillRect(-16, -96, 34, 48);
    ctx.fillRect(-16, -96, 8, 30);
    ctx.fillRect(10, -96, 8, 30);
    // Shirt and arms reaching forward.
    ctx.fillStyle = '#a93226';
    ctx.fillRect(-18, -118, 38, 26);
    ctx.strokeStyle = '#a93226';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(14, -110);
    ctx.lineTo(44, -96 + (farmer.lunging > 0 ? -12 : 0));
    ctx.stroke();
    // Carving fork in the reaching hand.
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(44, -108);
    ctx.lineTo(58, -112);
    ctx.moveTo(44, -96);
    ctx.lineTo(58, -96);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(44, -102);
    ctx.lineTo(60, -104);
    ctx.stroke();
    // Head, hat and moustache.
    ctx.fillStyle = '#e8b98a';
    ellipse(ctx, 2, -132, 14, 14);
    ctx.fillStyle = '#5d4037';
    ellipse(ctx, 2, -146, 16, 6);
    ctx.fillRect(-12, -158, 28, 10);
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-4, -126, 12, 4);
    // Eyes: furious, or dizzy stars when stunned.
    if (stunned) {
      ctx.fillStyle = '#ffd166';
      for (let i = 0; i < 3; i += 1) ellipse(ctx, -8 + i * 9, -140, 2.5, 2.5);
    } else {
      ctx.fillStyle = '#1a1a1a';
      ellipse(ctx, -2, -134, 2, 2);
      ellipse(ctx, 8, -134, 2, 2);
    }
    ctx.restore();
    // Telegraph: a "!" above his head before a lunge; a "?" while he pecks a feather.
    if (farmer.telegraph > 0) {
      ctx.fillStyle = '#ff2e2e';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('!', px + 18, y - 168);
    } else if (decoyed) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('?', px + 18, y - 168);
    }
  }

  function drawHazard(item, time) {
    const def = HAZARD_DEFS[item.sub];
    ctx.save();
    if (item.sub === 'fence') {
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(item.x, item.y, 6, def.height);
      ctx.fillRect(item.x + 20, item.y, 6, def.height);
      ctx.fillRect(item.x - 4, item.y + 8, 34, 6);
      ctx.fillRect(item.x - 4, item.y + 30, 34, 6);
    } else if (item.sub === 'hay') {
      ctx.fillStyle = '#d9a441';
      ellipse(ctx, item.x + 32, item.y + 24, 32, 22);
      ctx.strokeStyle = '#a87c1f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(item.x + 32, item.y + 24, 22, 0.3, Math.PI - 0.3);
      ctx.stroke();
    } else if (item.sub === 'puddle') {
      ctx.fillStyle = '#7a4a21';
      ellipse(ctx, item.x + 46, item.y + 6, 46, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ellipse(ctx, item.x + 30, item.y + 4, 16, 3);
    } else if (item.sub === 'crate') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(item.x, item.y, 58, 58);
      ctx.strokeStyle = '#5d3a17';
      ctx.lineWidth = 3;
      ctx.strokeRect(item.x + 2, item.y + 2, 54, 54);
      ctx.beginPath();
      ctx.moveTo(item.x, item.y);
      ctx.lineTo(item.x + 58, item.y + 58);
      ctx.moveTo(item.x + 58, item.y);
      ctx.lineTo(item.x, item.y + 58);
      ctx.stroke();
    } else if (item.sub === 'fork') {
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(item.x + 12, item.y + 20, 6, 54);
      ctx.strokeStyle = '#d9d9d9';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(item.x + 6 + i * 9, item.y + 22);
        ctx.lineTo(item.x + 6 + i * 9, item.y);
        ctx.stroke();
      }
    } else if (item.sub === 'knife') {
      const sway = Math.sin(time * 3 + item.x * 0.005) * 7;
      const ky = GROUND_Y - 88 + sway;
      ctx.fillStyle = '#c0c8d0';
      ctx.beginPath();
      ctx.moveTo(item.x, ky + 8);
      ctx.lineTo(item.x + 78, ky + 8);
      ctx.lineTo(item.x + 96, ky + 18);
      ctx.lineTo(item.x + 78, ky + 28);
      ctx.lineTo(item.x, ky + 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3b2314';
      ctx.fillRect(item.x - 18, ky + 6, 20, 24);
      ctx.fillStyle = '#c9184a';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('SLIDE!', item.x + 18, ky - 8);
    } else if (item.sub === 'oven') {
      ctx.fillStyle = '#4a4a4a';
      roundRect(ctx, item.x, item.y, 60, 84, 6);
      ctx.fill();
      ctx.fillStyle = '#222';
      roundRect(ctx, item.x + 8, item.y + 10, 44, 34, 4);
      ctx.fill();
      const flame = item.flame ?? 0;
      if (flame > 0.35) {
        ctx.fillStyle = `rgba(255, ${Math.floor(120 + flame * 100)}, 0, ${0.55 + flame * 0.4})`;
        ctx.beginPath();
        ctx.moveTo(item.x + 12, item.y + 44);
        ctx.quadraticCurveTo(item.x + 30, item.y - 16 - flame * 22, item.x + 48, item.y + 44);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('OVEN!', item.x + 8, item.y + 68);
    } else if (item.sub === 'pin') {
      ctx.save();
      ctx.translate(item.x + 35, item.y + 13);
      ctx.rotate(Math.sin(time * 5 + item.x * 0.02) * 0.15);
      ctx.fillStyle = '#d9c7a7';
      roundRect(ctx, -35, -10, 70, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-42, -5, 8, 10);
      ctx.fillRect(34, -5, 8, 10);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPickup(item, time) {
    const bobY = Math.sin(time * 4 + item.x * 0.01) * 4;
    if (item.kind === 'corn') {
      ctx.fillStyle = '#ffd166';
      ellipse(ctx, item.x + 13, item.y + 13 + bobY, 9, 14);
      ctx.fillStyle = '#7d9b4a';
      ctx.fillRect(item.x + 4, item.y + 22 + bobY, 4, 8);
      ctx.fillRect(item.x + 18, item.y + 22 + bobY, 4, 8);
    } else if (item.kind === 'berry') {
      ctx.fillStyle = '#c9184a';
      ellipse(ctx, item.x + 13, item.y + 13 + bobY, 9, 9);
      ctx.fillStyle = '#7d9b4a';
      ctx.fillRect(item.x + 11, item.y + 2 + bobY, 4, 5);
    } else if (item.kind === 'drumstick') {
      ctx.fillStyle = '#e07a4f';
      ellipse(ctx, item.x + 13, item.y + 14 + bobY, 11, 9);
      ctx.fillStyle = '#fff3d6';
      ctx.fillRect(item.x + 22, item.y + 6 + bobY, 4, 10);
      ctx.fillStyle = '#ffd166';
      ellipse(ctx, item.x + 13, item.y + 13 + bobY, 13, 11);
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 5);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(item.x + 13, item.y + 13 + bobY, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (item.kind === 'feather') {
      ctx.fillStyle = '#fff3d6';
      ctx.save();
      ctx.translate(item.x + 11, item.y + 6);
      ctx.rotate(-0.5);
      ellipse(ctx, 0, 0, 11, 4);
      ctx.restore();
    }
  }

  function drawSpit(state) {
    if (!state.spit) return;
    ctx.fillStyle = '#c9184a';
    ellipse(ctx, state.spit.x, state.spit.y, 7, 7);
    ctx.fillStyle = '#ff4d6d';
    ellipse(ctx, state.spit.x + 8, state.spit.y - 3, 4, 4);
    ellipse(ctx, state.spit.x + 14, state.spit.y + 2, 3, 3);
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    const stage = STAGES[state.stageIndex];
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, 12, 12, 300, 74, 10);
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 24, 40);
    ctx.font = '16px sans-serif';
    ctx.fillText(`${Math.floor(state.distance)} m  ·  ${stage.name}`, 24, 64);
    ctx.fillText(`BEST ${Math.floor(best)}`, 24, 80);
    // Progress bar to the open window.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, 330, 12, 300, 74, 10);
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('ESCAPE PROGRESS', 342, 34);
    ctx.fillStyle = '#5d3a17';
    roundRect(ctx, 342, 42, 276, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, 342, 42, Math.max(8, 276 * (state.distance / TOTAL_LENGTH)), 16, 8);
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = '13px sans-serif';
    ctx.fillText('farmyard', 342, 76);
    ctx.fillText('kitchen', 560, 76);
    // Lives, berries, feathers on the right.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, 648, 12, 300, 74, 10);
    ctx.fill();
    ctx.font = '22px sans-serif';
    let hearts = '';
    for (let i = 0; i < 3; i += 1) hearts += i < state.lives ? '♥' : '♡';
    ctx.fillStyle = '#ff4d6d';
    ctx.fillText(hearts, 660, 44);
    ctx.fillStyle = CREAM;
    ctx.font = '16px sans-serif';
    ctx.fillText(`BERRIES x${state.berries}`, 660, 68);
    ctx.fillText(`FEATHERS x${state.feathers}`, 828, 68);
    // Farmer gap meter: how close the farmer is. It pulses red while he telegraphs a lunge.
    const gapRatio = Math.max(0, Math.min(1, state.farmer.gap / 220));
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, 12, 96, 220, 30, 8);
    ctx.fill();
    const lunging = state.farmer.telegraph > 0 || state.farmer.lunging > 0;
    ctx.fillStyle = lunging ? (Math.floor(state.time * 8) % 2 === 0 ? '#ff2e2e' : '#ffd166') : gapRatio > 0.4 ? '#7d9b4a' : '#ff2e2e';
    roundRect(ctx, 16, 101, 212 * gapRatio, 20, 6);
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('FARMER', 240, 116);
    // Floating message.
    if (state.time < state.messageUntil && state.message) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      const w = ctx.measureText(state.message).width + 28;
      roundRect(ctx, (VIEW.width - w) / 2, 140, w, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW.width / 2, 164);
      ctx.textAlign = 'left';
    }
    // Red flash on a hit.
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 40, 40, ${state.flash * 0.7})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  function drawTitle(state, best) {
    drawBackground(state, state.time);
    ctx.fillStyle = 'rgba(59, 35, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // The turkey waits at the right, clear of the centred text.
    const savedX = state.player.x;
    state.player.x = 820;
    drawTurkey(state, state.time);
    state.player.x = savedX;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('GRAVY BREAK', VIEW.width / 2, 130);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('The turkey that refused to be dinner.', VIEW.width / 2, 170);
    ctx.font = '18px sans-serif';
    ctx.fillText('Thanksgiving is coming. The farmer has the carving knife.', VIEW.width / 2, 200);
    ctx.fillText('Run from the farmyard, through the barn, out the kitchen window.', VIEW.width / 2, 226);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('SPACE / CLICK — jump (hold in the air to glide)      DOWN / S — slide', VIEW.width / 2, 290);
    ctx.fillText('HOLD MOUSE — charge the gobble-spit, release to stun the farmer', VIEW.width / 2, 318);
    ctx.fillText('F — drop a feather decoy      P — pause      R — restart', VIEW.width / 2, 346);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 26px sans-serif';
    const pulse = 0.7 + 0.3 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', VIEW.width / 2, 410);
    ctx.globalAlpha = 1;
    ctx.fillStyle = CREAM;
    ctx.font = '16px sans-serif';
    ctx.fillText(`Best score: ${Math.floor(best)}`, VIEW.width / 2, 448);
    ctx.textAlign = 'left';
  }

  function drawPaused(state) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 240);
    ctx.font = '18px sans-serif';
    ctx.fillText('P or Esc to keep running — the farmer waits for no turkey.', VIEW.width / 2, 280);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    drawBackground(state, state.time);
    ctx.fillStyle = 'rgba(59, 35, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    if (state.escaped) {
      ctx.fillStyle = '#7d9b4a';
      ctx.font = 'bold 58px sans-serif';
      ctx.fillText('ESCAPED!', VIEW.width / 2, 150);
      ctx.fillStyle = CREAM;
      ctx.font = '22px sans-serif';
      ctx.fillText('Out the kitchen window and into the woods —', VIEW.width / 2, 196);
      ctx.fillText('no turkey dinner this Thanksgiving.', VIEW.width / 2, 226);
      ctx.fillStyle = '#ffd166';
      ctx.font = '18px sans-serif';
      ctx.fillText('The farmer is still looking for you. He will be for years.', VIEW.width / 2, 262);
    } else {
      ctx.fillStyle = '#ff4d6d';
      ctx.font = 'bold 58px sans-serif';
      ctx.fillText('CAUGHT!', VIEW.width / 2, 150);
      ctx.fillStyle = CREAM;
      ctx.font = '22px sans-serif';
      ctx.fillText(state.caughtReason || 'The farmer got you.', VIEW.width / 2, 196);
      ctx.fillText('The oven was already warm. The knife was already sharp.', VIEW.width / 2, 226);
      ctx.fillStyle = '#ffd166';
      ctx.font = '18px sans-serif';
      ctx.fillText('The turkey deserves a second chance. So do you.', VIEW.width / 2, 262);
    }
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Score ${Math.floor(state.score)}  ·  Distance ${Math.floor(state.distance)} m  ·  Best ${Math.floor(best)}`, VIEW.width / 2, 316);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 26px sans-serif';
    const pulse = 0.7 + 0.3 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', VIEW.width / 2, 380);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    // Screen shake while the hit flash is up, so a hit lands instead of just showing.
    if (state.flash > 0) {
      const shake = state.flash * 16;
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    if (screen === SCREEN_OVER) {
      drawOver(state, best);
      return;
    }
    drawBackground(state, state.time);
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === 'hazard') drawHazard(item, state.time);
      else drawPickup(item, state.time);
    }
    drawSpit(state);
    drawParticles(state);
    drawFarmer(state, state.time);
    drawTurkey(state, state.time);
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) drawPaused(state);
  }

  return { draw };
}
