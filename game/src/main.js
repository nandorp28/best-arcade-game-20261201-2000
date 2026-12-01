// main.js — EMBER SKIFF. The game loop, the state machine (title -> playing ->
// paused -> game over), scoring, collisions and the screenshot hook.
// One rule, learned in ten seconds: catch the gold, dodge the red.

import { VIEW_WIDTH, VIEW_HEIGHT, PLAYER, LIVES_START, EMBER, CINDER, COMBO, SCORING, COLORS } from './config.js';
import { createInput } from './input.js';
import {
  makeRng, spawnEmber, spawnCinder, updateEmber, updateCinder,
  makeParticles, burst, updateParticles, makeFloaters, addFloater, updateFloaters,
  hitsSkiff, distanceToSkiff,
} from './entities.js';
import { createWaveState, updateWaveClock, startWave, waveSpawnTick, isGoldenSpawn } from './waves.js';
import {
  createRenderer, drawBackground, drawSkiff, drawEmber, drawCinder,
  drawParticles, drawFloaters, drawHud, drawWaveBanner,
  drawTitleScreen, drawPausedScreen, drawGameOverScreen,
} from './render.js';
import { unlockAudio, toggleMute, playCatch, playGolden, playNearMiss, playDeath, playWaveStart, playGameOver, playClick } from './audio.js';

const BEST_KEY = 'ember-skiff-best';

function loadBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const n = raw === null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch (_err) {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch (_err) {
    // Storage may be unavailable (hosted CSP, private mode); the run still counts.
  }
}

function createGame() {
  const canvas = document.getElementById('game');
  const renderer = createRenderer(canvas);
  const input = createInput(canvas);

  // Scale the 960x540 canvas to fill the window while keeping its shape, so
  // the game is big on any desktop screen and fills a screenshot frame.
  function fitCanvas() {
    const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
    canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  const state = {
    mode: 'title', // title | playing | paused | gameover
    score: 0,
    lives: LIVES_START,
    wave: 1,
    pattern: 'EMBER RAIN',
    combo: 0,
    multiplier: 1,
    bestCombo: 0,
    embersCaught: 0,
    best: loadBest(),
    deathReason: '',
    time: 0,
    shake: 0,
    frozen: false, // a staged screenshot scene holds still; real play never sets this
    skiff: { x: PLAYER.startX, y: PLAYER.startY, invulnerableUntil: 0 },
    embers: [],
    cinders: [],
    particles: makeParticles(),
    floaters: makeFloaters(),
    waveState: createWaveState(),
    rng: Math.random,
  };

  function resetRun() {
    state.score = 0;
    state.lives = LIVES_START;
    state.wave = 1;
    state.combo = 0;
    state.multiplier = 1;
    state.bestCombo = 0;
    state.embersCaught = 0;
    state.deathReason = '';
    state.shake = 0;
    state.skiff.x = PLAYER.startX;
    state.skiff.y = PLAYER.startY;
    state.skiff.invulnerableUntil = 0;
    state.embers = [];
    state.cinders = [];
    state.particles = makeParticles();
    state.floaters = makeFloaters();
    state.waveState = createWaveState();
    startWave(state.waveState, 1);
    state.pattern = state.waveState.pattern;
  }

  function startGame() {
    resetRun();
    state.mode = 'playing';
    playWaveStart(1);
  }

  function endRun(reason) {
    state.mode = 'gameover';
    state.deathReason = reason;
    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.score);
    }
    playGameOver();
  }

  function awardPoints(base, x, y, label) {
    const points = base * state.multiplier;
    state.score += points;
    addFloater(state.floaters, x, y, `+${points}${label ? ' ' + label : ''}`, COLORS.textWarm, false);
    return points;
  }

  function onEmberCaught(ember) {
    state.embersCaught += 1;
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    state.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(state.combo / COMBO.perMultiplierStep));
    const edge = ember.x < COMBO.edgeZoneWidth || ember.x > VIEW_WIDTH - COMBO.edgeZoneWidth;
    const base = ember.golden ? EMBER.goldenPoints : EMBER.points;
    const points = (edge ? base * COMBO.edgeCatchBonus : base) * state.multiplier;
    state.score += points;
    const label = ember.golden ? 'GOLDEN' : edge ? 'EDGE CATCH' : '';
    addFloater(state.floaters, ember.x, ember.y - 14, `+${points}${label ? ' ' + label : ''}`, ember.golden ? '#ffe98a' : COLORS.textWarm, ember.golden);
    burst(state.particles, ember.x, ember.y, ember.golden ? '#ffe98a' : COLORS.emberGold, ember.golden ? 16 : 8, 160);
    if (ember.golden) playGolden();
    else playCatch(state.combo);
  }

  function onEmberMissed(ember) {
    if (state.combo >= 5) {
      addFloater(state.floaters, ember.x, VIEW_HEIGHT - 40, 'COMBO LOST', COLORS.danger, false);
    }
    state.combo = 0;
    state.multiplier = 1;
  }

  function onCinderHit(cinder) {
    state.lives -= 1;
    state.combo = 0;
    state.multiplier = 1;
    state.shake = 0.45;
    state.skiff.invulnerableUntil = state.time + PLAYER.invulnerableSeconds;
    burst(state.particles, state.skiff.x, state.skiff.y - 6, COLORS.cinderRed, 26, 260);
    burst(state.particles, cinder.x, cinder.y, COLORS.cinderCore, 12, 180);
    playDeath();
    if (state.lives <= 0) {
      endRun(`Struck by a cinder — Wave ${state.wave}`);
    }
  }

  function onNearMiss(cinder) {
    cinder.nearMissPaid = true;
    const points = CINDER.nearMissPoints * state.multiplier;
    state.score += points;
    addFloater(state.floaters, cinder.x, cinder.y - 18, `NEAR MISS +${points}`, '#ff8a70', true);
    burst(state.particles, cinder.x, cinder.y, '#ff8a70', 6, 120);
    playNearMiss();
  }

  function updateSkiff(dt) {
    const skiff = state.skiff;
    const held = input.held;
    let vx = 0;
    let vy = 0;
    if (held.has('left')) vx -= 1;
    if (held.has('right')) vx += 1;
    if (held.has('up')) vy -= 1;
    if (held.has('down')) vy += 1;
    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      skiff.x += (vx / len) * PLAYER.speed * dt;
      skiff.y += (vy / len) * PLAYER.speed * dt;
      input.mouse.active = false;
    } else if (input.mouse.active && input.mouse.x !== null) {
      // The mouse steers the skiff straight to the pointer, fast enough to
      // feel instant and slow enough to stay readable.
      const dx = input.mouse.x - skiff.x;
      const dy = input.mouse.y - skiff.y;
      skiff.x += dx * Math.min(1, PLAYER.mouseFollow * dt);
      skiff.y += dy * Math.min(1, PLAYER.mouseFollow * dt);
    }
    skiff.x = Math.max(PLAYER.width / 2 - 6, Math.min(VIEW_WIDTH - PLAYER.width / 2 + 6, skiff.x));
    skiff.y = Math.max(PLAYER.minY, Math.min(PLAYER.maxY, skiff.y));
  }

  function updatePlaying(dt) {
    state.time += dt;
    if (state.shake > 0) state.shake -= dt;
    updateSkiff(dt);

    const waveEvent = updateWaveClock(state.waveState, dt);
    if (waveEvent === 'wave-clear') {
      const bonus = SCORING.waveClearBonus * state.wave;
      state.score += bonus;
      addFloater(state.floaters, VIEW_WIDTH / 2, 240, `WAVE BONUS +${bonus}`, '#ffd94d', true);
      const next = state.wave + 1;
      startWave(state.waveState, next);
      state.wave = next;
      state.pattern = state.waveState.pattern;
      playWaveStart(next);
    }

    const spawns = waveSpawnTick(state.waveState, dt, state.cinders.length);
    spawns.forEach((spawn) => {
      if (spawn.kind === 'ember') {
        const golden = spawn.golden === true ? true : isGoldenSpawn(state.rng, state.waveState.pattern);
        state.embers.push(spawnEmber(state.rng, state.wave, state.waveState.pattern, golden));
      } else {
        state.cinders.push(spawnCinder(state.rng, state.wave, state.waveState.pattern));
      }
    });

    const skiff = state.skiff;
    const vulnerable = state.time >= skiff.invulnerableUntil;

    for (let i = state.embers.length - 1; i >= 0; i--) {
      const ember = state.embers[i];
      updateEmber(ember, dt, state.time);
      if (ember.missed) {
        onEmberMissed(ember);
        state.embers.splice(i, 1);
        continue;
      }
      if (hitsSkiff(ember, skiff)) {
        onEmberCaught(ember);
        state.embers.splice(i, 1);
      }
    }

    for (let i = state.cinders.length - 1; i >= 0; i--) {
      const cinder = state.cinders[i];
      updateCinder(cinder, dt, state.time);
      if (cinder.missed) {
        state.cinders.splice(i, 1);
        continue;
      }
      if (!cinder.nearMissPaid && !hitsSkiff(cinder, skiff)
        && distanceToSkiff(cinder, skiff) < CINDER.nearMissDistance + cinder.radius
        && cinder.y > skiff.y - 60) {
        onNearMiss(cinder);
      }
      if (vulnerable && hitsSkiff(cinder, skiff)) {
        onCinderHit(cinder);
        state.cinders.splice(i, 1);
        if (state.mode !== 'playing') return;
      }
    }

    updateParticles(state.particles, dt);
    updateFloaters(state.floaters, dt);
  }

  function handlePressed(pressed) {
    if (pressed.has('mute')) {
      toggleMute();
      return;
    }
    if (state.mode === 'title' && pressed.has('start')) {
      unlockAudio();
      playClick();
      startGame();
      return;
    }
    if (state.mode === 'playing' && pressed.has('pause')) {
      state.mode = 'paused';
      return;
    }
    if (state.mode === 'paused' && (pressed.has('pause') || pressed.has('start'))) {
      state.mode = 'playing';
      return;
    }
    if (pressed.has('restart') && (state.mode === 'playing' || state.mode === 'gameover' || state.mode === 'paused')) {
      unlockAudio();
      startGame();
    }
  }

  function render() {
    const { ctx } = renderer;
    const shakeAmp = state.shake > 0 ? state.shake * 14 : 0;
    const shakeX = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp : 0;
    const shakeY = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp : 0;
    drawBackground(ctx, state.time, shakeX, shakeY);
    ctx.save();
    ctx.translate(shakeX, shakeY);
    state.embers.forEach((ember) => drawEmber(ctx, ember, state.time));
    state.cinders.forEach((cinder) => drawCinder(ctx, cinder));
    if (state.mode === 'playing' || state.mode === 'paused') {
      drawSkiff(ctx, state.skiff, state.time, state.time < state.skiff.invulnerableUntil);
    }
    drawParticles(ctx, state.particles);
    drawFloaters(ctx, state.floaters);
    ctx.restore();
    drawHud(ctx, state);
    if (state.mode === 'playing' || state.mode === 'paused') drawWaveBanner(ctx, state.waveState);
    if (state.mode === 'title') drawTitleScreen(ctx, state, state.time);
    if (state.mode === 'paused') drawPausedScreen(ctx);
    if (state.mode === 'gameover') drawGameOverScreen(ctx, state);
  }

  // --- Screenshot hook -------------------------------------------------
  // ?shot=title | play | combo | gameover stages a deterministic, dense
  // scene of the real game for the maker's screenshots. It is only a stage:
  // the same code path renders it, and the game stays fully playable.
  function stageShot(kind) {
    const rng = makeRng(20261201);
    state.rng = rng;
    if (kind === 'title') {
      state.mode = 'title';
      state.best = 5230;
      seedSky(rng);
      return;
    }
    if (kind === 'gameover') {
      startGame();
      state.mode = 'gameover';
      state.score = 5230;
      state.wave = 5;
      state.pattern = 'CINDER STORM';
      state.bestCombo = 14;
      state.embersCaught = 87;
      state.deathReason = 'Struck by a cinder — Wave 5';
      state.best = 5230;
      seedSky(rng);
      return;
    }
    // play / combo: a live mid-action frame, wave 3, dense field.
    startGame();
    state.wave = 3;
    state.pattern = 'TWIN STREAMS';
    state.waveState.wave = 3;
    state.waveState.pattern = 'TWIN STREAMS';
    state.waveState.bannerTime = 0;
    state.skiff.x = 470;
    state.skiff.y = 452;
    if (kind === 'combo') {
      state.score = 4870;
      state.combo = 12;
      state.multiplier = 3;
      state.bestCombo = 12;
      state.embersCaught = 64;
      state.best = 5230;
      // Hold the frame still: a live tick would let a staged ember hit the
      // floor and wipe the combo the shot exists to show.
      state.frozen = true;
    } else {
      state.score = 1240;
      state.combo = 7;
      state.multiplier = 2;
      state.bestCombo = 7;
      state.embersCaught = 31;
      state.best = 5230;
    }
    seedSky(rng);
    if (kind === 'combo') {
      const golden = spawnEmber(rng, 3, 'TWIN STREAMS', true);
      golden.x = 620; golden.y = 300; golden.baseX = 620;
      state.embers.push(golden);
      addFloater(state.floaters, 620, 262, 'NEAR MISS +75', '#ff8a70', true);
      addFloater(state.floaters, 300, 200, '+150 GOLDEN', '#ffe98a', true);
    }
  }

  function seedSky(rng) {
    // Fill the field with a readable spread of embers and cinders at
    // staggered heights, as if the wave had been running for a while.
    for (let i = 0; i < 9; i++) {
      const ember = spawnEmber(rng, 3, 'TWIN STREAMS', i === 4);
      ember.y = 60 + rng() * 330;
      ember.baseX = ember.x;
      state.embers.push(ember);
    }
    for (let i = 0; i < 4; i++) {
      const cinder = spawnCinder(rng, 3, 'TWIN STREAMS');
      cinder.y = 40 + rng() * 260;
      cinder.trail = [{ x: cinder.x, y: cinder.y - 12 }, { x: cinder.x, y: cinder.y - 24 }];
      state.cinders.push(cinder);
    }
    burst(state.particles, 380, 380, COLORS.emberGold, 8, 120);
  }

  function frame(timestamp) {
    const now = timestamp / 1000;
    const dt = Math.min(0.05, now - (frame.last ?? now));
    frame.last = now;
    const pressed = input.consumePressed();
    if (pressed.size > 0) handlePressed(pressed);
    if (state.frozen) {
      render();
      window.requestAnimationFrame(frame);
      return;
    }
    if (state.mode === 'playing') updatePlaying(dt);
    else if (state.mode === 'title' || state.mode === 'gameover') state.time += dt;
    render();
    window.requestAnimationFrame(frame);
  }

  // Boot: stage a screenshot scene when asked, otherwise show the title.
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot === 'title' || shot === 'play' || shot === 'combo' || shot === 'gameover') {
    const hint = document.getElementById('hint');
    if (hint) hint.style.display = 'none';
    stageShot(shot);
  } else {
    state.mode = 'title';
    startWave(state.waveState, 1);
    state.pattern = state.waveState.pattern;
  }

  window.requestAnimationFrame(frame);
  return { state };
}

window.__emberSkiff = createGame();
