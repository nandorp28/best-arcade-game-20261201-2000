// audio.js — all sound is synthesized with WebAudio oscillators. No audio files,
// no network, nothing to load. The synth starts only after a first user gesture,
// so the game stays silent (and error-free) in a headless screenshot run.

let audioContext = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function unlockAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') void audioContext.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audioContext = new Ctor();
  } catch (_err) {
    audioContext = null;
  }
}

function tone(frequency, duration, type, volume, slideTo) {
  if (!audioContext || muted) return;
  try {
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  } catch (_err) {
    // A failed blip must never break the game loop.
  }
}

// A catch blip that climbs with the combo: the higher the streak, the higher the note.
export function playCatch(combo) {
  const step = Math.min(combo, 24);
  tone(520 + step * 22, 0.12, 'sine', 0.16, 780 + step * 22);
}

export function playGolden() {
  tone(880, 0.1, 'triangle', 0.18, 1320);
  window.setTimeout(() => tone(1320, 0.16, 'triangle', 0.14, 1760), 70);
}

export function playNearMiss() {
  tone(300, 0.18, 'sawtooth', 0.07, 620);
}

export function playDeath() {
  tone(220, 0.5, 'sawtooth', 0.22, 55);
  tone(110, 0.6, 'square', 0.1, 40);
}

export function playWaveStart(wave) {
  const base = 392 + Math.min(wave, 8) * 12;
  tone(base, 0.12, 'triangle', 0.14);
  window.setTimeout(() => tone(base * 1.25, 0.12, 'triangle', 0.14), 110);
  window.setTimeout(() => tone(base * 1.5, 0.2, 'triangle', 0.14), 220);
}

export function playGameOver() {
  const notes = [392, 311, 262, 196];
  notes.forEach((note, i) => {
    window.setTimeout(() => tone(note, 0.34, 'triangle', 0.16), i * 170);
  });
}

export function playClick() {
  tone(660, 0.06, 'sine', 0.1);
}
