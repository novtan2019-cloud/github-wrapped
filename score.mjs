// Original upbeat track (124 BPM), synthesised live: no music file, no licence to worry about.
let ac, out, tape, noise, next = 0, step = 0;
const CHORDS = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]];
const hz = m => 440 * 2 ** ((m - 69) / 12);
function env(t, vol, len) {
  const v = ac.createGain();
  v.gain.setValueAtTime(vol, t);
  v.gain.exponentialRampToValueAtTime(0.001, t + len);
  v.connect(out);
  return v;
}
function tone(t, midi, len, vol, type, to) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(hz(midi), t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  o.connect(env(t, vol, len));
  o.start(t);
  o.stop(t + len);
}
function hit(t, freq, len, vol) {
  const n = ac.createBufferSource(), f = ac.createBiquadFilter();
  n.buffer = noise;
  f.type = 'highpass';
  f.frequency.value = freq;
  n.connect(f).connect(env(t, vol, len));
  n.start(t);
  n.stop(t + len);
}
// One sixteenth note of the loop.
function play(i, t) {
  const c = CHORDS[Math.floor(i / 16) % 4], b = i % 16;
  if (b % 4 === 0) tone(t, 36, 0.18, 0.7, 'sine', 40);
  if (b % 8 === 4) hit(t, 1500, 0.18, 0.3);
  if (b % 2 === 0) hit(t, 8000, b % 4 === 2 ? 0.12 : 0.04, 0.12);
  if (b % 4 === 2) { tone(t, c[0] - 24, 0.2, 0.16, 'sawtooth'); c.forEach(n => tone(t, n, 0.16, 0.035, 'sawtooth')); }
  if ([0, 3, 6, 8, 11, 14].includes(b)) tone(t, c[[0, 2, 1][b % 3]] + 12, 0.22, 0.06, 'square');
}
export function startScore() {
  if (ac) return ac.resume();
  ac = new (window.AudioContext || window.webkitAudioContext)();
  out = ac.createGain();
  out.connect(ac.destination);
  tape = ac.createMediaStreamDestination();
  out.connect(tape);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  next = ac.currentTime + 0.05;
  setInterval(() => {
    while (next < ac.currentTime + 0.15) { play(step++, next); next += 60 / 124 / 4; }
  }, 30);
}
export const pauseScore = () => ac?.suspend();
export const resumeScore = () => ac?.resume();
// Impact as each card lands.
export const boom = () => { if (ac) { tone(ac.currentTime, 45, 0.7, 0.5, 'sine', 30); hit(ac.currentTime, 3000, 0.5, 0.18); } };
export const mute = on => { if (out) out.gain.value = on ? 0 : 1; };
export const audioTracks = () => tape?.stream.getAudioTracks() || [];
