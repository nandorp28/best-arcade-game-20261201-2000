// render.js — everything drawn on the canvas: the canyon, the HUD, the skiff,
// the falling things, and every screen. The HUD is drawn by canvas code so it
// is part of every screenshot: SCORE top-center, LIVES top-left, WAVE top-right.

import { VIEW_WIDTH, VIEW_HEIGHT, COLORS, LIVES_START } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, time, shakeX, shakeY) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Distant stars, drifting almost imperceptibly.
  ctx.fillStyle = 'rgba(255, 240, 200, 0.7)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 137.5 + time * 2) % VIEW_WIDTH;
    const sy = (i * 89.3) % 210;
    const twinkle = 0.35 + 0.3 * Math.sin(time * 1.3 + i);
    ctx.globalAlpha = twinkle;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The canyon walls: two dark ridges framing the play field.
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawRidge(ctx, 0, '#1a1038', '#241448', time);
  drawRidge(ctx, 1, '#120a28', '#1a0f38', time + 40);
  ctx.restore();

  // The canyon floor glows where embers have landed.
  const floor = ctx.createLinearGradient(0, VIEW_HEIGHT - 60, 0, VIEW_HEIGHT);
  floor.addColorStop(0, 'rgba(255, 120, 40, 0)');
  floor.addColorStop(1, 'rgba(255, 120, 40, 0.22)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, VIEW_HEIGHT - 60, VIEW_WIDTH, 60);
}

function drawRidge(ctx, side, colorA, colorB) {
  const baseX = side === 0 ? 0 : VIEW_WIDTH;
  const dir = side === 0 ? 1 : -1;
  ctx.fillStyle = colorA;
  ctx.beginPath();
  ctx.moveTo(baseX, 0);
  ctx.lineTo(baseX, VIEW_HEIGHT);
  ctx.lineTo(baseX + dir * 92, VIEW_HEIGHT);
  ctx.lineTo(baseX + dir * 46, VIEW_HEIGHT * 0.62);
  ctx.lineTo(baseX + dir * 74, VIEW_HEIGHT * 0.38);
  ctx.lineTo(baseX + dir * 30, VIEW_HEIGHT * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colorB;
  ctx.beginPath();
  ctx.moveTo(baseX + dir * 92, VIEW_HEIGHT);
  ctx.lineTo(baseX + dir * 46, VIEW_HEIGHT * 0.62);
  ctx.lineTo(baseX + dir * 74, VIEW_HEIGHT * 0.38);
  ctx.lineTo(baseX + dir * 30, VIEW_HEIGHT * 0.16);
  ctx.lineTo(baseX + dir * 58, VIEW_HEIGHT * 0.08);
  ctx.lineTo(baseX + dir * 92, VIEW_HEIGHT * 0.3);
  ctx.closePath();
  ctx.fill();
}

export function drawSkiff(ctx, skiff, time, invulnerable) {
  ctx.save();
  ctx.translate(skiff.x, skiff.y);
  if (invulnerable && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;

  // Engine glow.
  const glow = ctx.createRadialGradient(0, 14, 2, 0, 14, 34);
  glow.addColorStop(0, 'rgba(47, 214, 200, 0.55)');
  glow.addColorStop(1, 'rgba(47, 214, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-34, -20, 68, 68);

  // Hull: a little river skiff with a swept bow.
  ctx.fillStyle = COLORS.skiffHull;
  ctx.beginPath();
  ctx.moveTo(-32, 2);
  ctx.quadraticCurveTo(-30, 14, -12, 14);
  ctx.lineTo(14, 14);
  ctx.quadraticCurveTo(32, 12, 30, -2);
  ctx.lineTo(18, -8);
  ctx.lineTo(-20, -8);
  ctx.closePath();
  ctx.fill();

  // Deck stripe and lantern.
  ctx.fillStyle = COLORS.skiffGlow;
  ctx.fillRect(-20, -4, 40, 4);
  ctx.fillStyle = '#fff8d8';
  ctx.beginPath();
  ctx.arc(0, -12, 4, 0, Math.PI * 2);
  ctx.fill();

  // The net: an open scoop above the hull, where embers land.
  ctx.strokeStyle = COLORS.skiffGlow;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-30, -8);
  ctx.quadraticCurveTo(-34, -26, -16, -30);
  ctx.lineTo(16, -30);
  ctx.quadraticCurveTo(34, -26, 30, -8);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(143, 245, 232, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-22, -29);
  ctx.lineTo(-22, -10);
  ctx.moveTo(0, -30);
  ctx.lineTo(0, -10);
  ctx.moveTo(22, -29);
  ctx.lineTo(22, -10);
  ctx.stroke();
  ctx.restore();
}

export function drawEmber(ctx, ember, time) {
  ctx.save();
  ctx.translate(ember.x, ember.y);
  const halo = ember.golden
    ? ctx.createRadialGradient(0, 0, 2, 0, 0, ember.radius * 2.6)
    : ctx.createRadialGradient(0, 0, 2, 0, 0, ember.radius * 2.0);
  halo.addColorStop(0, ember.golden ? 'rgba(255, 233, 138, 0.85)' : 'rgba(255, 194, 51, 0.75)');
  halo.addColorStop(1, 'rgba(255, 194, 51, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-ember.radius * 3, -ember.radius * 3, ember.radius * 6, ember.radius * 6);

  // A spinning four-point spark.
  ctx.rotate(ember.spin);
  ctx.fillStyle = ember.golden ? COLORS.goldenHalo : COLORS.emberGold;
  ctx.beginPath();
  ctx.moveTo(0, -ember.radius);
  ctx.quadraticCurveTo(3, -3, ember.radius, 0);
  ctx.quadraticCurveTo(3, 3, 0, ember.radius);
  ctx.quadraticCurveTo(-3, 3, -ember.radius, 0);
  ctx.quadraticCurveTo(-3, -3, 0, -ember.radius);
  ctx.fill();
  ctx.fillStyle = COLORS.emberCore;
  ctx.beginPath();
  ctx.arc(0, 0, ember.radius * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCinder(ctx, cinder) {
  ctx.save();
  ctx.translate(cinder.x, cinder.y);
  // Smoky trail, fading behind the rock.
  cinder.trail.forEach((p, i) => {
    const t = i / cinder.trail.length;
    ctx.globalAlpha = t * 0.35;
    ctx.fillStyle = COLORS.cinderCore;
    ctx.beginPath();
    ctx.arc(p.x - cinder.x, p.y - cinder.y, cinder.radius * 0.5 * t + 2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, cinder.radius * 2.2);
  halo.addColorStop(0, 'rgba(255, 59, 48, 0.6)');
  halo.addColorStop(1, 'rgba(255, 59, 48, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-cinder.radius * 3, -cinder.radius * 3, cinder.radius * 6, cinder.radius * 6);

  // A jagged red rock with a hot crack.
  ctx.rotate(cinder.spin * 0.4);
  ctx.fillStyle = COLORS.cinderRed;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = cinder.radius * (0.85 + (i % 2 === 0 ? 0.25 : 0));
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.cinderCore;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-cinder.radius * 0.5, -cinder.radius * 0.3);
  ctx.lineTo(0, 0);
  ctx.lineTo(cinder.radius * 0.5, cinder.radius * 0.4);
  ctx.stroke();
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

export function drawFloaters(ctx, floaters) {
  floaters.forEach((f) => {
    const alpha = Math.max(0, 1 - f.age / f.life);
    ctx.globalAlpha = alpha;
    ctx.font = f.big ? 'bold 26px "Trebuchet MS", Verdana, sans-serif' : 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  });
  ctx.globalAlpha = 1;
}

// The HUD: SCORE top-center, LIVES top-left, WAVE top-right — always on,
// in every state, so a screenshot can never miss the arcade frame.
export function drawHud(ctx, state) {
  const pad = 16;
  ctx.textBaseline = 'top';

  // Lives: little skiffs in the top-left corner.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('LIVES', pad, pad);
  for (let i = 0; i < LIVES_START; i++) {
    const x = pad + 8 + i * 26;
    const y = pad + 30;
    ctx.save();
    ctx.translate(x, y);
    if (i < state.lives) {
      ctx.fillStyle = COLORS.skiffHull;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.quadraticCurveTo(-8, 6, 0, 6);
      ctx.quadraticCurveTo(9, 6, 9, 0);
      ctx.lineTo(5, -4);
      ctx.lineTo(-5, -4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(185, 168, 232, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.quadraticCurveTo(-8, 6, 0, 6);
      ctx.quadraticCurveTo(9, 6, 9, 0);
      ctx.lineTo(5, -4);
      ctx.lineTo(-5, -4);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Score: big, top-center.
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('SCORE', VIEW_WIDTH / 2, pad);
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textWarm;
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW_WIDTH / 2, pad + 16);

  // Combo meter under the score, when a streak is alive.
  if (state.combo >= 2) {
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = state.multiplier >= 3 ? '#ffd94d' : COLORS.textWarm;
    ctx.fillText(`COMBO x${state.multiplier}  ·  ${state.combo} IN A ROW`, VIEW_WIDTH / 2, pad + 56);
  }

  // Wave: top-right corner.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('WAVE', VIEW_WIDTH - pad, pad);
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textWarm;
  ctx.fillText(String(state.wave), VIEW_WIDTH - pad, pad + 16);
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(state.pattern, VIEW_WIDTH - pad, pad + 56);

  // Best score, small, bottom-left — a quiet arcade habit.
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(185, 168, 232, 0.6)';
  ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, pad, VIEW_HEIGHT - 26);
  ctx.textBaseline = 'alphabetic';
}

export function drawWaveBanner(ctx, waveState) {
  if (waveState.bannerTime <= 0) return;
  const alpha = Math.min(1, waveState.bannerTime);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textWarm;
  ctx.fillText(`WAVE ${waveState.wave}`, VIEW_WIDTH / 2, 150);
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(waveState.pattern, VIEW_WIDTH / 2, 204);
  ctx.restore();
}

export function drawTitleScreen(ctx, state, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(11, 10, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';

  const bob = Math.sin(time * 1.6) * 6;
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.emberGold;
  ctx.fillText('EMBER SKIFF', VIEW_WIDTH / 2, 118 + bob);
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textWarm;
  ctx.fillText('CATCH THE GOLD  ·  DODGE THE RED', VIEW_WIDTH / 2, 196);

  // A little legend of the two falling things.
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('GOLD EMBER  +10  ·  GOLDEN EMBER  +50  ·  NEAR MISS  +25', VIEW_WIDTH / 2, 244);
  ctx.fillText('CHAIN CATCHES TO RAISE THE COMBO — UP TO x5', VIEW_WIDTH / 2, 272);
  ctx.fillText('GRAZE A CINDER FOR A NEAR-MISS BONUS. ONE TOUCH COSTS A LIFE.', VIEW_WIDTH / 2, 300);

  const blink = Math.floor(time * 1.4) % 3 !== 2;
  if (blink) {
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_WIDTH / 2, 372);
  }
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('ARROWS / WASD / MOUSE TO STEER  ·  R TO RESTART  ·  M FOR SOUND', VIEW_WIDTH / 2, 424);
  if (state.best > 0) {
    ctx.fillStyle = COLORS.textWarm;
    ctx.fillText(`BEST RUN  ${String(state.best).padStart(6, '0')}`, VIEW_WIDTH / 2, 456);
  }
  ctx.restore();
}

export function drawPausedScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(11, 10, 30, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textWarm;
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, 220);
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('PRESS P TO KEEP SAILING', VIEW_WIDTH / 2, 282);
  ctx.restore();
}

// The game-over screen: the final score is the biggest thing on it, and the
// death has a named reason, so the player knows exactly what ended the run.
export function drawGameOverScreen(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(11, 10, 30, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.danger;
  ctx.fillText('GAME OVER', VIEW_WIDTH / 2, 96);

  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('FINAL SCORE', VIEW_WIDTH / 2, 168);
  ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textWarm;
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW_WIDTH / 2, 192);

  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffb3ab';
  ctx.fillText(state.deathReason, VIEW_WIDTH / 2, 292);

  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`WAVE ${state.wave}  ·  BEST COMBO ${state.bestCombo}  ·  EMBERS CAUGHT ${state.embersCaught}`, VIEW_WIDTH / 2, 332);

  if (state.score >= state.best && state.score > 0) {
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('★ NEW BEST RUN ★', VIEW_WIDTH / 2, 372);
  }

  const blink = Math.floor(state.time * 1.4) % 3 !== 2;
  if (blink) {
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS R TO SAIL AGAIN', VIEW_WIDTH / 2, 428);
  }
  ctx.restore();
}
