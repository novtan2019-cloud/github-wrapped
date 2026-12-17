// Original score, synthesised live, so there is no music file or licence to worry about.
let ac, out, tape, timer, beat = 0;
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]];
function note(midi, len, vol, type = 'sawtooth', cut = 1200) {
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), v = ac.createGain(), now = ac.currentTime;
  o.type = type;
  o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  f.type = 'lowpass';
  f.frequency.value = cut;
  v.gain.setValueAtTime(0.0001, now);
  v.gain.exponentialRampToValueAtTime(vol, now + Math.min(0.3, len / 4));
  v.gain.exponentialRampToValueAtTime(0.0001, now + len);
  o.connect(f).connect(v).connect(out);
  o.start(now);
  o.stop(now + len);
}
export function startScore() {
  if (ac) return ac.resume();
  ac = new (window.AudioContext || window.webkitAudioContext)();
  out = ac.createGain();
  out.connect(ac.destination);
  tape = ac.createMediaStreamDestination();
  out.connect(tape);
  timer = setInterval(() => {
    const chord = CHORDS[Math.floor(beat / 16) % 4];
    if (beat % 16 === 0) chord.forEach(n => note(n, 4.6, 0.06));
    if (beat % 4 === 0) note(chord[0] - 24, 0.7, 0.25, 'triangle', 400);
    note(chord[beat % 3] + 12, 0.35, 0.035, 'square', 1800);
    beat++;
  }, 280);
}
// Deep boom for each reveal.
export const boom = () => { if (ac) { note(33, 2.2, 0.35, 'sawtooth', 300); note(21, 2.5, 0.4, 'sine'); } };
export const mute = on => { if (out) out.gain.value = on ? 0 : 1; };
export const audioTracks = () => tape?.stream.getAudioTracks() || [];
