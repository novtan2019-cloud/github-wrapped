#!/usr/bin/env node
// GitHub Wrapped: your coding year as an SVG card. No dependencies, Node 18+.
import { writeFileSync } from 'node:fs';
import { personas } from './personas.mjs';
import { QUERY, summarise, demoData } from './stats.mjs';

const args = process.argv.slice(2);
const demo = args.includes('--demo');
const user = args.find(a => !a.startsWith('--')) || process.env.GITHUB_REPOSITORY_OWNER;
const year = Number(process.env.YEAR) || new Date().getUTCFullYear();

async function fetchData() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('Set GITHUB_TOKEN (or try --demo)');
  if (!user) throw new Error('Usage: node wrapped.mjs <username>');
  const now = new Date();
  const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'github-wrapped' },
    body: JSON.stringify({ query: QUERY, variables: {
      login: user, from: `${year}-01-01T00:00:00Z`, to: (now < end ? now : end).toISOString() } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors || !json.data?.user)
    throw new Error(json.errors?.[0]?.message || json.message || 'User not found');
  return json.data.user.contributionsCollection;
}

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function render(s, name) {
  const p = personas.find(x => x.match(s));
  const text = (x, y, size, fill, value, weight = 700) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}">${esc(value)}</text>`;
  const greens = ['#21262d', '#0e4429', '#006d32', '#26a641', '#39d353'];
  const lead = new Date(s.days[0].date + 'T00:00:00Z').getUTCDay();
  const squares = s.days.map((d, i) => {
    const level = d.contributionCount ? Math.min(4, Math.ceil(4 * d.contributionCount / s.best.count)) : 0;
    return `<rect x="${28 + Math.floor((i + lead) / 7) * 10}" y="${200 + ((i + lead) % 7) * 10}" width="8" height="8" rx="2" fill="${greens[level]}"/>`;
  }).join('');
  const stats = [[s.total, 'contributions'], [s.streak, 'day streak'], [s.prs, 'pull requests']]
    .map(([v, l], i) => text(28 + i * 185, 164, 34, '#fff', v.toLocaleString('en-US'), 800) + text(28 + i * 185, 184, 12, '#8b949e', l, 400)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="586" height="310" viewBox="0 0 586 310" font-family="Segoe UI, Helvetica, Arial, sans-serif">
<rect width="586" height="310" rx="18" fill="#0d1117"/>
<path d="M0 18Q0 0 18 0H568Q586 0 586 18V112H0Z" fill="#3b3bff"/>
<circle cx="520" cy="56" r="40" fill="#ff5ca8"/><circle cx="520" cy="56" r="20" fill="#d4ff3f"/>
${text(28, 36, 13, '#fff6e9', `@${name} · ${year} wrapped`)}
${text(28, 72, 28, '#d4ff3f', p.title, 800)}
${text(28, 96, 13, '#fff', p.line, 400)}
${stats}${squares}
${text(28, 292, 12, '#8b949e', 'Top languages: ' + (s.languages.slice(0, 3).join(', ') || 'none yet'), 400)}
</svg>\n`;
}

try {
  const data = demo ? demoData(year) : await fetchData();
  writeFileSync('wrapped.svg', render(summarise(data), demo ? 'demo' : user));
  console.log('Wrote wrapped.svg');
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
