import { personas } from './personas.mjs';
export const W = 1080, H = 1920;
const HEAD = 'Unbounded, sans-serif', BODY = '"Space Grotesk", sans-serif';
// Roles stay the same in every theme: blue/violet are deep, orange/pink take dark text, lime is the accent.
export const THEMES = {
  neon: { ink: '#111014', paper: '#fff6e9', pink: '#ff5ca8', lime: '#d4ff3f', blue: '#3b3bff', orange: '#ff6a2b', violet: '#8b5cf6' },
  sunset: { ink: '#1f0f1c', paper: '#fff3e6', pink: '#ff7a85', lime: '#ffe066', blue: '#6a1b6e', orange: '#ff9446', violet: '#a8325a' },
  ocean: { ink: '#06141f', paper: '#effbff', pink: '#5bc0ff', lime: '#b8fff1', blue: '#0b3d91', orange: '#2ec4b6', violet: '#1f5fae' },
  mono: { ink: '#0d0d0f', paper: '#f4f4f4', pink: '#a9a9b0', lime: '#ffffff', blue: '#2b2b2f', orange: '#d2d2d7', violet: '#55555c' },
};
let L = 0, T = 0, VW = W, VH = H;
let ink, paper, pink, lime, blue, orange, violet, clock = 0;
export function setTheme(name) {
  ({ ink, paper, pink, lime, blue, orange, violet } = THEMES[name] || THEMES.neon);
}
setTheme('neon');

const ease = (t, delay = 0, dur = 0.9) => 1 - (1 - Math.min(1, Math.max(0, (t - delay) / dur))) ** 4;
const fmt = n => Math.round(n).toLocaleString('en-US');
const day = d => d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }) : 'none yet';

function text(g, str, x, y, size, color, { font = BODY, weight = 700, max = W - 160, align = 'left', a = 1, rise = 0 } = {}) {
  g.save();
  g.globalAlpha = a;
  g.fillStyle = color;
  g.textAlign = align;
  g.font = `${weight} ${size}px ${font}`;
  const w = g.measureText(str).width;
  if (w > max) g.font = `${weight} ${size * max / w}px ${font}`;
  g.fillText(str, x, y + rise);
  g.restore();
}
const big = (g, s, x, y, size, color, o = {}) => text(g, s, x, y, size, color, { font: HEAD, weight: 900, ...o });
const up = (t, d) => ({ a: ease(t, d), rise: 60 * (1 - ease(t, d)) });
const fill = (g, c) => { g.fillStyle = c; g.fillRect(L, T, VW, VH); aurora(g, [pink, violet, blue, orange]); sparks(g); };
function sparks(g) {
  g.save();
  g.fillStyle = '#fff';
  g.globalAlpha = 0.22;
  for (let i = 0; i < 70; i++) {
    const x = L + (i * 0.7548777 % 1) * VW, y = T + VH - ((i * 0.5698403 * VH + clock * (30 + i % 5 * 18)) % VH);
    g.beginPath(); g.arc(x, y, 3 + i % 4, 0, 7); g.fill();
  }
  g.restore();
}

// Slow drifting colour blobs, drawn behind everything else on the card.
function aurora(g, colors, strength = 0.42) {
  colors.forEach((c, i) => {
    const x = W / 2 + Math.sin(clock * (0.5 + i * 0.13) + i * 1.9) * Math.max(520, VW * 0.45);
    const y = H / 2 + Math.cos(clock * (0.4 + i * 0.11) + i * 2.6) * 850;
    const blob = g.createRadialGradient(x, y, 0, x, y, 720);
    blob.addColorStop(0, c);
    blob.addColorStop(1, c + '00');
    g.save();
    g.globalAlpha = strength;
    g.fillStyle = blob;
    g.fillRect(L, T, VW, VH);
    g.restore();
  });
}
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

function burst(g, x, y, r, points, color, spin) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = spin + i * Math.PI / points, d = i % 2 ? r * 0.72 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.fill();
}
function rings(g, x, y, colors, step, t) {
  colors.forEach((c, i) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, Math.max(0, (colors.length - i) * step * ease(t, i * 0.08, 1.2) + Math.sin(t * 1.5 + i) * 8), 0, 7);
    g.fill();
  });
}

const GREENS = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];
function calendar(g, s, t) {
  g.fillStyle = '#0d1117';
  g.fillRect(L, T, VW, VH);
  aurora(g, ['#006d32', '#0e4429', '#26a641'], 0.3);
  big(g, 'Your year,', 80, 250, 84, '#fff', up(t, 0));
  big(g, 'in green.', 80, 360, 84, '#39d353', up(t, 0.1));
  // Two half-year blocks, so the squares stay big on a tall card.
  const lead = new Date(s.days[0].date + 'T00:00:00Z').getUTCDay();
  const max = Math.max(1, s.best.count), cell = 29, gap = 6;
  s.days.forEach((d, i) => {
    const week = Math.floor((i + lead) / 7), half = week < 27 ? 0 : 1;
    const x = 75 + (week - half * 27) * (cell + gap), y = 500 + half * 340 + ((i + lead) % 7) * (cell + gap);
    const level = d.contributionCount ? Math.min(4, Math.ceil(4 * d.contributionCount / max)) : 0;
    box(g, x, y, cell, cell, 6, t > i / 260 ? GREENS[level] : GREENS[0]);
  });
  big(g, fmt(s.active * ease(t, 0.3, 1.4)), 80, 1400, 200, '#39d353');
  text(g, 'days you showed up', 80, 1480, 56, '#fff', up(t, 0.5));
  text(g, `Biggest day: ${day(s.best.date)}, ${s.best.count} contributions`, 80, 1600, 40, '#8b949e', up(t, 0.8));
}

const slides = {
  intro(g, s, t) {
    fill(g, blue);
    rings(g, W / 2, 760, [pink, orange, lime, ink], 135, t);
    big(g, String(s.year), W / 2, 785, 70, paper, { align: 'center', max: 220, ...up(t, 0.4) });
    big(g, 'WRAPPED', W / 2, 1490, 130, lime, { align: 'center', max: 940, ...up(t, 0.5) });
    text(g, `@${s.login}, let's see what you did.`, W / 2, 1600, 48, paper, { align: 'center', ...up(t, 0.8) });
  },
  total(g, s, t) {
    fill(g, orange);
    burst(g, 880, 330, 330, 14, pink, t * 0.25);
    burst(g, 120, 1640, 380, 9, ink, -t * 0.2);
    text(g, 'This year you made', 80, 720, 58, ink, up(t, 0));
    big(g, fmt(s.total * ease(t, 0.2, 1.6)), 70, 990, 270, ink, { max: 940 });
    big(g, 'contributions', 80, 1110, 80, ink, up(t, 0.5));
    text(g, `${fmt(s.commits)} commits · ${fmt(s.prs)} PRs · ${fmt(s.issues)} issues`, 80, 1240, 46, ink, up(t, 0.9));
  },
  calendar,
  lines(g, s, t) {
    fill(g, ink);
    for (let i = 0; i < 24; i++) {
      const w = 120 + (i * 397) % 620, x = L + ((i * 233 + t * 40) % (VW + w)) - w;
      box(g, x, 40 + i * 80, w, 22, 11, ['#232129', '#2b2833', '#1c1b22'][i % 3]);
    }
    const l = s.lines;
    text(g, 'You wrote', 80, 560, 60, paper, up(t, 0));
    big(g, fmt(l.added * ease(t, 0.2, 1.8)) + (l.partial ? '+' : ''), 70, 830, 230, lime, { max: 940 });
    big(g, 'lines of code', 80, 950, 76, paper, up(t, 0.4));
    box(g, 80, 1070, 920 * ease(t, 0.6), 130, 24, pink);
    text(g, `and deleted ${fmt(l.deleted)}`, 120, 1155, 52, ink, { max: 840, ...up(t, 0.9) });
    // 50 lines per page, 0.1 mm per sheet
    text(g, `Printed out, that's ${fmt(l.added / 50)} pages.`, 80, 1350, 52, paper, up(t, 1.1));
    text(g, `Public, default-branch commits in ${l.repos} repos. Includes generated files.`, 80, 1640, 30, '#8d8a99', up(t, 1.3));
  },
  languages(g, s, t) {
    fill(g, violet);
    big(g, 'You speak', 80, 300, 90, paper, up(t, 0));
    big(g, s.shares[0]?.name || 'nothing yet', 80, 440, 120, lime, up(t, 0.1));
    s.shares.slice(0, 4).forEach((l, i) => {
      const y = 620 + i * 260, c = [lime, pink, orange, paper][i];
      box(g, 80, y, Math.max(400, 920 * l.pct / Math.max(1, s.shares[0].pct) * ease(t, 0.3 + i * 0.15)), 200, 40, c);
      text(g, l.name, 120, y + 90, 60, ink, up(t, 0.6 + i * 0.15));
      text(g, `${l.pct}% of commits`, 120, y + 155, 40, ink, up(t, 0.7 + i * 0.15));
    });
  },
  streak(g, s, t) {
    fill(g, pink);
    rings(g, W / 2, 800, [orange, lime, paper], 170, t);
    big(g, fmt(s.streak * ease(t, 0.3, 1.3)), W / 2, 885, 240, ink, { align: 'center', max: 300 });
    big(g, 'DAY STREAK', W / 2, 1460, 100, ink, { align: 'center', max: 940, ...up(t, 0.5) });
    const m = s.months.indexOf(Math.max(...s.months));
    const name = new Date(Date.UTC(s.year, m)).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
    text(g, `${name} was your loudest month.`, W / 2, 1590, 50, ink, { align: 'center', ...up(t, 0.9) });
  },
  repo(g, s, t) {
    fill(g, lime);
    burst(g, W / 2, 1600, 620, 24, blue, t * 0.15);
    text(g, 'You could not leave', 80, 330, 62, ink, up(t, 0));
    big(g, s.repos[0]?.name || 'any repo yet', 80, 500, 120, blue, up(t, 0.15));
    text(g, 'alone.', 80, 610, 62, ink, up(t, 0.3));
    s.repos.slice(0, 3).forEach((r, i) => {
      const y = 760 + i * 180;
      box(g, 80 - 1100 * (1 - ease(t, 0.4 + i * 0.15)), y, 920, 150, 30, ink);
      big(g, String(i + 1), 120, y + 100, 70, lime, up(t, 0.6 + i * 0.15));
      text(g, r.name, 230, y + 95, 48, paper, { max: 500, ...up(t, 0.7 + i * 0.15) });
      text(g, `${fmt(r.commits)} commits`, 960, y + 92, 36, pink, { align: 'right', ...up(t, 0.8 + i * 0.15) });
    });
  },
  persona(g, s, t) {
    fill(g, ink);
    [violet, blue, pink, orange].forEach((c, i) => burst(g, W / 2, 760, (500 - i * 90) * ease(t, i * 0.1, 1.2), 16, c, t * 0.2 * (i % 2 ? -1 : 1)));
    burst(g, W / 2, 760, 130, 5, lime, -Math.PI / 2 + Math.sin(t) * 0.3);
    text(g, 'Your coder persona is', W / 2, 200, 52, paper, { align: 'center', ...up(t, 0) });
    const words = s.persona.title.replace('The ', '').split(' ');
    text(g, 'THE', W / 2, 1370, 56, paper, { align: 'center', font: HEAD, weight: 500, ...up(t, 0.5) });
    words.forEach((w, i) => big(g, w.toUpperCase(), W / 2, 1500 + i * 130, 120, lime, { align: 'center', max: 940, ...up(t, 0.6 + i * 0.15) }));
    text(g, s.persona.line, W / 2, 1780, 40, paper, { align: 'center', max: 940, ...up(t, 1) });
  },
  summary(g, s, t) {
    fill(g, paper);
    box(g, L, T, VW, 620 - T, 0, blue);
    g.save();
    g.beginPath();
    g.rect(L, T, VW, 620 - T);
    g.clip();
    aurora(g, [violet, pink], 0.35);
    g.restore();
    burst(g, 900, 180, 260, 12, pink, t * 0.2);
    text(g, `@${s.login} · ${s.year}`, 80, 300, 48, paper, { max: 620 });
    big(g, s.persona.title, 80, 500, 78, lime, { max: 920 });
    const stats = [['contributions', s.total], ['lines written', s.lines.added], ['day streak', s.streak], ['pull requests', s.prs]];
    stats.forEach(([label, v], i) => {
      const x = 80 + (i % 2) * 480, y = 800 + Math.floor(i / 2) * 260;
      big(g, fmt(v), x, y, 96, ink, { max: 420, ...up(t, i * 0.1) });
      text(g, label, x, y + 65, 40, '#5b5866', up(t, i * 0.1));
    });
    const max = Math.max(1, ...s.months);
    s.months.forEach((n, i) => {
      const h = Math.max(12, 220 * n / max * ease(t, 0.3 + i * 0.04));
      box(g, 80 + i * 78, 1540 - h, 60, h, 14, [pink, orange, violet, blue][i % 4]);
      text(g, 'JFMAMJJASOND'[i], 110 + i * 78, 1600, 32, '#5b5866', { align: 'center' });
    });
    text(g, 'Top languages', 80, 1720, 34, '#5b5866');
    text(g, s.languages.slice(0, 3).join(' · ') || 'none yet', 80, 1790, 50, ink);
  },
};

function footer(g, name) {
  const link = window.SHORT_URL || (location.protocol.startsWith('http') ? location.host + location.pathname.replace(/\/(index\.html)?$/, '') : '');
  if (!link) return;
  const [bg, fg] = { total: [ink, orange], calendar: ['#161b22', '#39d353'], streak: [ink, pink], repo: [ink, lime], summary: [blue, lime] }[name] || [lime, ink];
  g.font = `700 34px ${BODY}`;
  const w = Math.min(920, g.measureText(link).width + 72);
  box(g, (W - w) / 2, 1826, w, 68, 34, bg);
  text(g, link, W / 2, 1872, 34, fg, { align: 'center', max: w - 72 });
}

// Fit the 1080x1920 layout into any canvas. canvas.pad keeps space clear for the controls.
function place(g, zoom = 1) {
  const c = g.canvas, pad = c.pad || 0, k = Math.min(c.width / W, (c.height - pad) / H);
  const ox = (c.width - W * k) / 2, oy = (c.height - pad - H * k) / 2;
  g.setTransform(k, 0, 0, k, ox, oy);
  L = -ox / k; T = -oy / k; VW = c.width / k; VH = c.height / k;
  g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2);
  g.textBaseline = 'alphabetic';
}
export function countdown(g, left) {
  place(g);
  clock = 3 - left;
  fill(g, ink);
  rings(g, W / 2, H / 2, [blue, pink, ink], 160, 1 - (left % 1) + 0.3);
  big(g, String(Math.ceil(left)), W / 2, H / 2 + 80, 220, paper, { align: 'center' });
}

export function buildDeck(s) {
  s.persona = personas.find(p => p.match(s));
  return Object.entries(slides)
    .filter(([name]) => name !== 'lines' || s.lines.added > 0)
    .map(([name, draw]) => ({ name, draw(g, t) {
      place(g, 1 + 0.08 * (1 - ease(t, 0, 0.7)));
      clock = t;
      draw(g, s, t);
      footer(g, name);
      g.fillStyle = `rgba(0,0,0,${1 - ease(t, 0, 0.4)})`;
      g.fillRect(L - W, T - H, VW + 2 * W, VH + 2 * H);
    } }));
}
