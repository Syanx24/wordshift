// Reuse one low-latency audio graph. Unlock it inside a gesture on iOS and Android.
const samples = { joined: 'joined_room (nus).mp3', move: 'history_reg.mp3', invalid: 'invalid_word.mp3' };
const notes = {
  tap: [560], joined: [523, 784], move: [660, 880], invalid: [205, 150],
  tick: [440], go: [880, 1320], reaction: [810, 1040], win: [523, 659, 784, 1047, 1319],
  end: [440, 330], turn: [784, 1047]
};

let context;
let output;
let enabled = true;
const buffers = new Map();
const active = new Set();
try { enabled = localStorage.getItem('wordshift_sound') !== 'false'; } catch { /* private mode */ }

export const isSoundEnabled = () => enabled;

async function preload(key, file) {
  try {
    const response = await fetch('/sfx/' + encodeURIComponent(file));
    if (!response.ok) return;
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    const start = buffer.getChannelData(0).findIndex(sample => Math.abs(sample) > 0.008);
    if (start >= 0) buffers.set(key, { buffer, offset: start / buffer.sampleRate });
  } catch { /* synthesized cues are available immediately */ }
}

function unlock() {
  if (!enabled) return;
  try {
    if (!context) {
      context = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      output = context.createGain();
      output.gain.value = 0.65;
      output.connect(context.destination);
      Object.entries(samples).forEach(([key, file]) => preload(key, file));
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  } catch { /* Audio is optional. */ }
}

for (const event of ['pointerdown', 'touchend', 'keydown', 'click']) {
  window.addEventListener(event, unlock, { capture: true, passive: true });
}

export function setSoundEnabled(value) {
  enabled = value;
  try { localStorage.setItem('wordshift_sound', String(value)); } catch { /* session only */ }
  if (!value) {
    for (const source of active) source.stop();
  } else {
    unlock();
    playSound('joined');
  }
}

function track(source, node = output) {
  active.add(source);
  source.onended = () => active.delete(source);
  source.connect(node);
}

export function playSound(key) {
  if (!enabled || !context || document.hidden || context.state !== 'running') return;
  const sample = buffers.get(key);
  if (sample) {
    const source = context.createBufferSource();
    source.buffer = sample.buffer;
    track(source);
    source.start(0, sample.offset);
    return;
  }
  const duration = key === 'tap' ? 0.055 : key === 'win' ? 0.38 : 0.16;
  notes[key]?.forEach((frequency, i) => {
    const start = context.currentTime + i * (key === 'win' ? 0.105 : 0.065);
    const note = context.createOscillator();
    note.frequency.value = frequency;
    note.type = key === 'invalid' ? 'triangle' : 'sine';
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(key === 'tap' ? 0.13 : 0.35, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(output);
    track(note, gain);
    note.start(start);
    note.stop(start + duration);
  });
}
