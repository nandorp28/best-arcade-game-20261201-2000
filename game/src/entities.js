// entities.js — everything that falls, flies or pops in the canyon: embers,
// cinders, the skiff's spark trail and the floating score texts. Pure data +
// small update functions; rendering lives in render.js.

import { EMBER, CINDER, VIEW_WIDTH, VIEW_HEIGHT } from './config.js';

// A tiny seeded RNG (mulberry32) so the screenshot hook can stage the exact
// same lively scene every time. Gameplay uses Math.random through the same shape.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function spawnEmber(rng, wave, pattern, golden) {
  const x = 40 + rng() * (VIEW_WIDTH - 80);
  return {
    kind: 'ember',
    golden,
    x,
    y: -20 - rng() * 60,
    baseX: x,
    speed: EMBER.baseFallSpeed + EMBER.fallSpeedPerWave * (wave - 1) + rng() * 40,
    swayPhase: rng() * Math.PI * 2,
    swayAmp: EMBER.swayAmplitude * (0.6 + rng() * 0.8),
    swayFreq: EMBER.swayFrequency * (0.7 + rng() * 0.6),
    radius: golden ? EMBER.radius + 3 : EMBER.radius,
    spin: rng() * Math.PI * 2,
    spinSpeed: 2 + rng() * 3,
    drift: pattern === 'CROSSWIND' ? (rng() < 0.5 ? -46 : 46) : 0,
    caught: false,
    missed: false,
  };
}

export function spawnCinder(rng, wave, pattern) {
  const x = 40 + rng() * (VIEW_WIDTH - 80);
  return {
    kind: 'cinder',
    x,
    y: -24 - rng() * 80,
    speed: CINDER.baseFallSpeed + CINDER.fallSpeedPerWave * (wave - 1) + rng() * 70,
    radius: CINDER.radius + rng() * 4,
    spin: rng() * Math.PI * 2,
    spinSpeed: 3 + rng() * 4,
    drift: pattern === 'CROSSWIND' ? (rng() < 0.5 ? -70 : 70) : 0,
    nearMissPaid: false,
    trail: [],
  };
}

export function updateEmber(ember, dt, time) {
  ember.y += ember.speed * dt;
  ember.x = ember.baseX + Math.sin(time * ember.swayFreq + ember.swayPhase) * ember.swayAmp
    + ember.drift * (ember.y / VIEW_HEIGHT);
  ember.spin += ember.spinSpeed * dt;
  if (ember.y - ember.radius > VIEW_HEIGHT) ember.missed = true;
}

export function updateCinder(cinder, dt, time) {
  cinder.y += cinder.speed * dt;
  cinder.x += cinder.drift * dt * 0.4;
  cinder.spin += cinder.spinSpeed * dt;
  cinder.trail.push({ x: cinder.x, y: cinder.y });
  if (cinder.trail.length > 7) cinder.trail.shift();
  if (cinder.y - cinder.radius > VIEW_HEIGHT) cinder.missed = true;
}

export function makeParticles() {
  return [];
}

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 40,
      life: 0.5 + Math.random() * 0.4,
      age: 0,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
}

export function makeFloaters() {
  return [];
}

export function addFloater(floaters, x, y, text, color, big) {
  floaters.push({ x, y, text, color, age: 0, life: big ? 1.4 : 1.0, big: !!big });
}

export function updateFloaters(floaters, dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.age += dt;
    f.y -= 42 * dt;
    if (f.age >= f.life) floaters.splice(i, 1);
  }
}

// Circle-vs-skiff test. The skiff's catch zone is its open net: a wide,
// shallow ellipse above the hull, so a catch reads as "scooped", not "bumped".
export function hitsSkiff(entity, skiff) {
  const cx = skiff.x;
  const cy = skiff.y - 6;
  const dx = (entity.x - cx) / (skiff.width / 2 + entity.radius * 0.7);
  const dy = (entity.y - cy) / (skiff.height / 2 + entity.radius * 0.7);
  return dx * dx + dy * dy <= 1;
}

export function distanceToSkiff(entity, skiff) {
  const dx = entity.x - skiff.x;
  const dy = entity.y - (skiff.y - 6);
  return Math.sqrt(dx * dx + dy * dy);
}
