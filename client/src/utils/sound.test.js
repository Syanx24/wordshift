import test from 'node:test';
import assert from 'node:assert/strict';

test('gesture unlock, decoded effects, synthesized cues, immediate mute and unmute', async () => {
  const handlers = {};
  const starts = [];
  const stops = [];
  const source = type => ({
    connect() {}, start(...args) { starts.push([type,...args]); },
    stop() { stops.push(type); }, frequency: {}, type
  });
  class AudioContext {
    currentTime = 1;
    state = 'suspended';
    async resume() { this.state = 'running'; }
    createGain() {
      return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
    async decodeAudioData() { return { sampleRate: 1000, getChannelData: () => [0,0,0.1] }; }
    createBufferSource() { return source('sample'); }
    createOscillator() { return source('tone'); }
  }
  globalThis.window = { AudioContext, addEventListener: (event, fn) => { handlers[event] = fn; } };
  globalThis.document = { hidden: false };
  globalThis.fetch = async () => ({ ok:true, arrayBuffer: async () => new ArrayBuffer(10) });
  const { playSound, setSoundEnabled } = await import('./sound.js');
  playSound('move');
  assert.equal(starts.length, 0);
  handlers.pointerdown();
  await new Promise(resolve => setImmediate(resolve));
  for (const key of ['joined','move','invalid']) playSound(key);
  assert.deepEqual(starts, Array(3).fill(['sample',0,0.002]));
  playSound('tick');
  playSound('win');
  assert.equal(starts.length, 9);
  setSoundEnabled(false);
  assert.equal(stops.filter(type => type === 'sample').length, 3);
  handlers.click();
  for (const key of ['move','invalid','win','tick','go','reaction','tap','turn','joined']) playSound(key);
  assert.equal(starts.length, 9);
  setSoundEnabled(true);
  assert.equal(starts.length, 10);
  document.hidden = true;
  playSound('tick');
  assert.equal(starts.length, 10);
});
