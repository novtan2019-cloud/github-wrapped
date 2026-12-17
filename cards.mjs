import { personas } from './personas.mjs';
export let W = 1920, H = 1080;
export function setSize(wide) { W = wide ? 1920 : 1080; H = wide ? 1080 : 1920; }
const HEAD = 'Unbounded, sans-serif', BODY = '"Space Grotesk", sans-serif';
export const THEMES = {
  neon: { lime: '#d4ff3f', pink: '#ff5ca8', blue: '#3b3bff' },
  sunset: { lime: '#ffe066', pink: '#ff7a85', blue: '#8a2390' },
  ocean: { lime: '#b8fff1', pink: '#5bc0ff', blue: '#0b4db1' },
  mono: { lime: '#ffffff', pink: '#a9a9b0', blue: '#45454c' },
};
let theme = THEMES.neon;
export const setTheme = n => { theme = THEMES[n] || THEMES.neon; };

const clamp = v => Math.min(1, Math.max(0, v));
const ease = (t, d = 0, len = 1) => 1 - (1 - clamp((t - d) / len)) ** 4;
const fmt = n => Math.round(n).toLocaleString('en-US');

// Centred line that shrinks to fit. zoom > 1 makes it slam in from large.
function line(g, str, y, size, color, t, d = 0, { font = HEAD, zoom = 1.15 } = {}) {
  const a = ease(t, d, 0.6);
  if (!a) return;
  g.save();
  g.globalAlpha = a;
  g.translate(W / 2, y);
  const z = zoom + (1 - zoom) * a;
  g.scale(z, z);
  g.font = `${font === HEAD ? 900 : 500} ${size}px ${font}`;
  const fit = Math.min(1, W * 0.88 / g.measureText(str).width);
  g.scale(fit, fit);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = font === HEAD ? 40 : 0;
  g.fillText(str, 0, 0);
  g.restore();
}
const small = (g, s, y, t, d, size = 40, color = '#cfccd8') => line(g, s, y, size, color, t, d, { font: BODY, zoom: 1 });

// Night sky: two spotlights and stars flying at the camera.
function sky(g, t) {
  g.fillStyle = '#05040a';
  g.fillRect(0, 0, W, H);
  [theme.blue, theme.pink].forEach((c, i) => {
    const x = W * (0.2 + i * 0.6) + Math.sin(t * 0.5 + i * 3) * W * 0.2;
    const r = g.createRadialGradient(x, i * H, 0, x, i * H, Math.max(W, H) * 0.7);
    r.addColorStop(0, c + 'aa');
    r.addColorStop(1, c + '00');
    g.fillStyle = r;
    g.fillRect(0, 0, W, H);
  });
  g.fillStyle = '#fff';
  for (let i = 0; i < 140; i++) {
    const z = ((i * 0.7548777 + t * 0.07) % 1) ** 3, a = i * 2.39996;
    const d = 60 + z * Math.max(W, H) * 0.8;
    g.globalAlpha = z;
    g.fillRect(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d, 2 + z * 6, 2 + z * 6);
  }
  g.globalAlpha = 1;
}

export function countdown(g, left) {
  g.fillStyle = '#0b0a0f';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#ffffff55';
  g.lineWidth = 6;
  for (const r of [260, 330]) { g.beginPath(); g.arc(W / 2, H / 2, r, 0, 7); g.stroke(); }
  g.fillStyle = '#ffffff18';
  g.beginPath();
  g.moveTo(W / 2, H / 2);
  g.arc(W / 2, H / 2, 330, -Math.PI / 2, -Math.PI / 2 + (1 - (left % 1)) * Math.PI * 2);
  g.fill();
  line(g, String(Math.ceil(left)), H / 2, 260, '#fff', 9);
}

const GREENS = ['#1b1f27', '#0e4429', '#006d32', '#26a641', '#39d353'];
function grid(g, s, t, y) {
  const rows = W > H ? 1 : 2, per = Math.ceil(53 / rows), step = (W * 0.9) / per;
  const lead = new Date(s.days[0].date + 'T00:00:00Z').getUTCDay(), max = Math.max(1, s.best.count);
  s.days.forEach((d, i) => {
    const week = Math.floor((i + lead) / 7), row = Math.floor(week / per);
    const lvl = d.contributionCount ? Math.min(4, Math.ceil(4 * d.contributionCount / max)) : 0;
    g.fillStyle = t > 0.4 + i / 200 ? GREENS[lvl] : GREENS[0];
    g.fillRect(W * 0.05 + (week % per) * step, y + row * step * 8 + ((i + lead) % 7) * step, step - 5, step - 5);
  });
}

// Each scene is a title card: a whispered setup, a huge reveal, then the punchline.
function card(g, t, setup, hero, after, joke, color = theme.lime) {
  const m = H / 2;
  small(g, setup, m - 230, t, 0.1, 52);
  line(g, hero, m, 250, color, t, 0.9, { zoom: 2.4 });
  small(g, after, m + 210, t, 1.6, 56, '#fff');
  small(g, joke, m + 310, t, 2.6, 40);
}

const scenes = {
  title: (g, s, t) => card(g, t, `@${s.login} presents`, String(s.year), 'A year in code', 'Based on a true story.', '#fff'),
  total: (g, s, t) => card(g, t, 'In a world full of unfinished side projects…', fmt(s.total * ease(t, 0.9, 1.8)), 'contributions were made',
    s.total > 1000 ? 'Your keyboard has filed a complaint.' : s.total > 200 ? 'A solid, respectable villain origin.' : 'Quality over quantity. Obviously.'),
  calendar(g, s, t) {
    line(g, `${fmt(s.active)} days you showed up`, H * 0.2, 80, '#39d353', t, 0.2);
    grid(g, s, t, H * (W > H ? 0.38 : 0.3));
    small(g, `Biggest scene: ${s.best.count} contributions in one day`, H * 0.82, t, 2.4, 44);
  },
  lines: (g, s, t) => card(g, t, 'The script ran long.', fmt(s.lines.added * ease(t, 0.9, 1.8)), 'lines of code written',
    `${fmt(s.lines.deleted)} were cut in the edit.`),
  cast(g, s, t) {
    small(g, 'Starring', H / 2 - 330, t, 0.1, 52);
    s.shares.slice(0, 3).forEach((l, i) => {
      line(g, l.name, H / 2 - 160 + i * 220, 130 - i * 30, [theme.lime, theme.pink, '#fff'][i], t, 0.7 + i * 0.7, { zoom: 1.8 });
      small(g, ['in the lead role', 'as the sidekick', 'with a brief cameo'][i] + ` · ${l.pct}%`, H / 2 - 60 + i * 220, t, 1 + i * 0.7, 36);
    });
  },
  streak: (g, s, t) => card(g, t, 'They said you would stop.', `${fmt(s.streak * ease(t, 0.9, 1.4))} DAYS`, 'in a row. You did not.',
    s.streak > 30 ? 'Please go outside.' : 'The sequel could go longer.', theme.pink),
  repo: (g, s, t) => card(g, t, 'One project. You kept going back.', s.repos[0]?.name || 'Untitled', `${fmt(s.repos[0]?.commits || 0)} commits`, 'It was complicated.'),
  persona(g, s, t) {
    card(g, t, 'And the award goes to…', s.persona.title.toUpperCase(), s.persona.line, 'Take a bow.');
    for (let i = 0; i < 120 && t > 1; i++) {
      g.fillStyle = [theme.lime, theme.pink, theme.blue, '#fff'][i % 4];
      g.fillRect((i * 331) % W + Math.sin(t * 2 + i) * 30, ((i * 97 + (t - 1) * (250 + i % 7 * 60)) % (H + 40)) - 20, 12, 22);
    }
  },
  finale(g, s, t) {
    const m = H / 2;
    line(g, `@${s.login} · ${s.year}`, m - 330, 56, '#fff', t, 0);
    line(g, s.persona.title, m - 220, 90, theme.lime, t, 0.3);
    [['contributions', s.total], ['lines written', s.lines.added], ['day streak', s.streak], ['pull requests', s.prs]]
      .forEach(([label, v], i) => {
        line(g, `${fmt(v)} ${label}`, m - 60 + i * 100, 54, '#fff', t, 0.6 + i * 0.25);
      });
    small(g, s.languages.slice(0, 3).join(' · '), m + 370, t, 1.8, 42, theme.pink);
  },
};

export function buildDeck(s) {
  s.persona = personas.find(p => p.match(s));
  return Object.entries(scenes)
    .filter(([n]) => n !== 'lines' || s.lines.added > 0)
    .map(([name, fn]) => ({ name, draw(g, t) {
      sky(g, t);
      g.save();
      // Camera: slow push in, plus a shake when the big reveal lands.
      const z = 1 + Math.min(t, 7) * 0.006, k = t > 1.1 && t < 1.5 ? (1.5 - t) * 30 : 0;
      g.translate(W / 2 + Math.sin(t * 90) * k, H / 2 + Math.cos(t * 70) * k);
      g.scale(z, z);
      g.translate(-W / 2, -H / 2);
      fn(g, s, t);
      g.restore();
      const link = window.SHORT_URL || (location.protocol.startsWith('http') ? location.host + location.pathname.replace(/\/(index\.html)?$/, '') : '');
      small(g, link, H - 45, 9, 0, 28, theme.lime);
      // Fade in from black.
      g.fillStyle = `rgba(0,0,0,${1 - ease(t, 0, 0.5)})`;
      g.fillRect(0, 0, W, H);
    } }));
}
