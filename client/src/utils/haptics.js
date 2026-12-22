const patterns = {
  tap: 9,
  move: 26,
  turn: [20, 45, 35],
  invalid: [35, 35, 35],
  win: [25, 45, 35, 45, 65],
  reaction: 16
};

export const supportsHaptics = () => typeof globalThis.navigator?.vibrate === 'function';

let enabled = true;
try { enabled = localStorage.getItem('wordshift_haptics') !== 'false'; } catch { /* use session preference */ }

export const isHapticsEnabled = () => enabled;

export function vibrate(event) {
  if (!enabled || !supportsHaptics() || document.hidden || !patterns[event]) return;
  try { navigator.vibrate(patterns[event]); } catch { /* The browser may block vibration. */ }
}

export function setHapticsEnabled(value) {
  enabled = value;
  try { localStorage.setItem('wordshift_haptics', String(value)); } catch { /* session only */ }
  if (value) vibrate('turn');
  else if (supportsHaptics()) {
    try { navigator.vibrate(0); } catch { /* Already silent. */ }
  }
}
