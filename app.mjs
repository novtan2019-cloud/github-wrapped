import { summarise, demoData } from './stats.mjs';
import { buildDeck, countdown, setTheme, THEMES } from './cards.mjs';
import { startScore, pauseScore, resumeScore, boom, mute, audioTracks } from './score.mjs';

const $ = s => document.querySelector(s);
const canvas = $('#card'), g = canvas.getContext('2d');
const DURATION = 7;
let wide = innerWidth > innerHeight, rec = null, clip = null, mode = 'share', muted = false, boomed = false;
let deck = [], index = 0, elapsed = 0, last = 0, paused = false, login = '', recording = false;
// H.264 MP4 is what phones and Instagram handle; anything else falls back to an image.
const VIDEO_TYPES = ['video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4'];
const videoType = window.MediaRecorder && canvas.captureStream && VIDEO_TYPES.find(t => MediaRecorder.isTypeSupported(t));

await Promise.all(['900 40px Unbounded', '500 40px Unbounded', '700 40px "Space Grotesk"'].map(f => document.fonts.load(f))).catch(() => {});
$('#repo').href = window.REPO_URL;

let loading = false;
async function load(user) {
  if (loading) return;
  loading = true;
  $('#msg').textContent = 'Counting your commits…';
  try {
    let data;
    if (!user) {
      const year = new Date().getFullYear();
      data = { login: 'demo', year, collection: demoData(year), lines: { added: 48213, deleted: 19877, repos: 4 } };
    } else {
      if (!window.API_URL) throw new Error('Live lookup is not set up yet. Try the demo.');
      const res = await fetch(`${window.API_URL}?user=${encodeURIComponent(user)}`);
      data = await res.json();
      if (!res.ok) throw new Error(data.error);
    }
    login = data.login;
    deck = buildDeck({ ...summarise(data.collection), login, year: data.year, lines: data.lines });
    $('#bars').innerHTML = deck.map(() => '<i><b></b></i>').join('');
    $('#msg').textContent = '';
    $('#start').hidden = true;
    $('#ready').hidden = false;
    $('#who').textContent = `@${login}`;
  } catch (e) {
    loading = false;
    $('#msg').textContent = e.message;
  }
}

function go(i) {
  if (recording) return;
  resetClip();
  index = Math.max(0, Math.min(deck.length - 1, i));
  elapsed = 0;
  boomed = false;
  [...document.querySelectorAll('#bars b')].forEach((b, n) => b.style.width = n < index ? '100%' : '0');
}

function frame(now) {
  if (!paused || recording) elapsed += Math.min(0.05, (now - (last || now)) / 1000);
  last = now;
  const dpr = Math.min(devicePixelRatio, 2), cw = Math.round(canvas.clientWidth * dpr), ch = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  canvas.pad = ($('#dock').offsetHeight + 12) * dpr;
  if (rec) deck[index].draw(rec, elapsed);
  if (elapsed < 0) countdown(g, -elapsed);
  else deck[index].draw(g, elapsed);
  if (!boomed && elapsed > 0.1) { boomed = true; boom(); }
  $('#end').hidden = !(index === deck.length - 1 && elapsed > 3);
  document.querySelectorAll('#bars b')[index].style.width = `${Math.max(0, Math.min(1, elapsed / DURATION)) * 100}%`;
  if (!recording && !clip && elapsed > DURATION && index < deck.length - 1) go(index + 1);
  requestAnimationFrame(frame);
}

async function send(file) {
  try {
    if (mode === 'share' && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text: `My year in code: ${window.SHORT_URL || location.href}` });
    } else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  } catch (e) {
    if (e.name !== 'AbortError') $('#note').textContent = 'Sharing did not work. Try again.';
  }
}

function output() {
  return Object.assign(document.createElement('canvas'), wide ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 });
}
async function shareImage() {
  const off = output();
  deck[index].draw(off.getContext('2d'), 3);
  const blob = await new Promise(r => off.toBlob(r, 'image/png'));
  await send(new File([blob], `${login}-${deck[index].name}.png`, { type: 'image/png' }));
}

function resetClip() {
  clip = null;
  $('#video').textContent = 'Video';
  $('#note').textContent = '';
}

function lock(on) {
  recording = on;
  document.querySelectorAll('#sheet button, #themes button, #sheet .size').forEach(b => b.disabled = on);
}

// Recording takes a few seconds, and browsers only open the share sheet right after a tap,
// so the first tap records and the second one shares.
function shareVideo() {
  if (clip) return send(clip);
  const name = `${login}-${deck[index].name}.mp4`;
  const off = output();
  rec = off.getContext('2d');
  deck[index].draw(rec, 0);
  const stream = off.captureStream(30);
  audioTracks().forEach(t => stream.addTrack(t.clone()));
  const recorder = new MediaRecorder(stream, { mimeType: videoType, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  let failed = false;
  const stop = () => recorder.state !== 'inactive' && recorder.stop();
  const hidden = () => { if (document.hidden) { failed = true; stop(); } };
  recorder.ondataavailable = e => chunks.push(e.data);
  recorder.onerror = () => { failed = true; stop(); };
  recorder.onstop = () => {
    document.removeEventListener('visibilitychange', hidden);
    stream.getTracks().forEach(t => t.stop());
    rec = null;
    lock(false);
    if (failed) { $('#note').textContent = 'Recording stopped. Keep this tab open and try again.'; return; }
    clip = new File(chunks, name, { type: 'video/mp4' });
    if (mode === 'save') { send(clip); $('#note').textContent = 'Saved to your downloads.'; return; }
    $('#video').textContent = 'Send video';
    $('#note').textContent = 'Your clip is ready. Tap Send video.';
  };
  document.addEventListener('visibilitychange', hidden);
  elapsed = 0;
  lock(true);
  $('#note').textContent = 'Rolling… 6 seconds';
  recorder.start();
  setTimeout(stop, 6000);
}

function pickTheme(name) {
  setTheme(name);
  resetClip();
  document.documentElement.style.setProperty('--accent', THEMES[name].lime);
  document.documentElement.style.setProperty('--hot', THEMES[name].pink);
  document.documentElement.style.setProperty('--deep', THEMES[name].blue);
  [...$('#themes').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.theme === name));
  try { localStorage.setItem('theme', name); } catch {}
}
for (const [name, t] of Object.entries(THEMES)) {
  const b = Object.assign(document.createElement('button'), { type: 'button', title: name });
  b.dataset.theme = name;
  b.setAttribute('aria-label', `${name} theme`);
  b.style.background = `linear-gradient(135deg, ${t.blue}, ${t.pink}, ${t.lime})`;
  b.onclick = () => pickTheme(name);
  $('#themes').append(b);
}
let saved;
try { saved = localStorage.getItem('theme'); } catch {}
pickTheme(THEMES[saved] ? saved : 'neon');

$('#start form').onsubmit = e => { e.preventDefault(); load($('#user').value.trim().replace(/^@/, '')); };
$('#demo').onclick = () => load('');
function pickSize(w) {
  wide = w;
  resetClip();
  $('#tall').setAttribute('aria-pressed', !w);
  $('#wide').setAttribute('aria-pressed', w);
}
$('#tall').onclick = () => pickSize(false);
$('#wide').onclick = () => pickSize(true);
pickSize(wide);
document.addEventListener('visibilitychange', () => document.hidden ? pauseScore() : resumeScore());
$('#go').onclick = () => {
  startScore();
  $('#ready').hidden = true;
  $('#story').hidden = false;
  go(0);
  elapsed = -3;
  last = 0;
  requestAnimationFrame(frame);
};
$('#sound').onclick = () => { muted = !muted; mute(muted); $('#sound').textContent = muted ? 'Sound off' : 'Sound on'; };
$('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
$('#again').onclick = () => { go(0); elapsed = -3; };
const sheet = $('#sheet');
for (const [id, m, title] of [['#open', 'share', 'Share this scene'], ['#save', 'save', 'Download this scene']])
  $(id).onclick = () => { mode = m; resetClip(); $('#sheet h2').textContent = title; paused = true; sheet.showModal(); };
sheet.onclose = () => { paused = false; };
sheet.oncancel = e => { if (recording) e.preventDefault(); };
sheet.onclick = e => { if (e.target === sheet && !recording) sheet.close(); };
$('#close').onclick = () => sheet.close();
$('#share').onclick = shareImage;
$('#video').onclick = shareVideo;
$('#video').hidden = !videoType;

// Tap to move, swipe to move, hold to pause.
let down = null;
canvas.onpointerdown = e => { down = { x: e.clientX, at: e.timeStamp }; paused = true; canvas.setPointerCapture(e.pointerId); };
canvas.onpointercancel = () => { down = null; paused = false; };
canvas.onpointerup = e => {
  if (!down) return;
  const dx = e.clientX - down.x, quick = e.timeStamp - down.at < 300;
  down = null;
  paused = false;
  if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
  else if (quick) go(index + (e.offsetX < canvas.clientWidth / 3 ? -1 : 1));
};
document.onkeydown = e => {
  if ($('#story').hidden || sheet.open) return;
  if (e.key === 'ArrowRight') go(index + 1);
  if (e.key === 'ArrowLeft') go(index - 1);
};
