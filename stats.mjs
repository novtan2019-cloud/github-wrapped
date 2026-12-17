export const QUERY = `query($login:String!,$from:DateTime!,$to:DateTime!){
  user(login:$login){ id login contributionsCollection(from:$from,to:$to){
    totalCommitContributions totalPullRequestContributions totalIssueContributions
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
    commitContributionsByRepository(maxRepositories:100){
      contributions{ totalCount }
      repository{ name owner{ login } isPrivate primaryLanguage{ name } } }
  } } }`;

export function summarise(c) {
  const days = c.contributionCalendar.weeks.flatMap(w => w.contributionDays);
  let streak = 0, run = 0, weekend = 0, active = 0, best = { date: null, count: 0 };
  const months = Array(12).fill(0);
  for (const { date, contributionCount: n } of days) {
    run = n ? run + 1 : 0;
    streak = Math.max(streak, run);
    if (n) active++;
    if (n > best.count) best = { date, count: n };
    const d = new Date(date + 'T00:00:00Z');
    months[d.getUTCMonth()] += n;
    if (d.getUTCDay() % 6 === 0) weekend += n;
  }
  const langs = {};
  const repos = c.commitContributionsByRepository.filter(r => !r.repository.isPrivate)
    .map(r => ({ name: r.repository.name, commits: r.contributions.totalCount }))
    .sort((a, b) => b.commits - a.commits);
  for (const r of c.commitContributionsByRepository) {
    const name = r.repository.primaryLanguage?.name;
    if (name && !r.repository.isPrivate) langs[name] = (langs[name] || 0) + r.contributions.totalCount;
  }
  const total = c.contributionCalendar.totalContributions;
  const sum = Object.values(langs).reduce((a, b) => a + b, 0);
  return {
    total, streak, months, days, active, best, repos,
    commits: c.totalCommitContributions,
    prs: c.totalPullRequestContributions,
    issues: c.totalIssueContributions,
    weekendShare: total ? weekend / total : 0,
    languages: Object.entries(langs).sort((a, b) => b[1] - a[1]).map(([n]) => n),
    shares: Object.entries(langs).sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, pct: Math.round(100 * n / sum) })),
  };
}

export function demoData(year) {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const days = [];
  for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
    const busy = 0.35 + 0.35 * Math.abs(Math.sin(d.getUTCMonth() / 2));
    days.push({ date: d.toISOString().slice(0, 10), contributionCount: rand() < busy ? Math.ceil(rand() ** 2 * 14) : 0 });
  }
  const repo = (name, lang, totalCount) => ({ contributions: { totalCount }, repository: { name, isPrivate: false, primaryLanguage: { name: lang } } });
  return {
    totalCommitContributions: 812, totalPullRequestContributions: 47, totalIssueContributions: 19,
    contributionCalendar: { totalContributions: days.reduce((s, d) => s + d.contributionCount, 0), weeks: [{ contributionDays: days }] },
    commitContributionsByRepository: [repo('pixel-garden', 'TypeScript', 340), repo('study-bot', 'Python', 260), repo('tiny-shell', 'Rust', 130), repo('dotfiles', 'Shell', 45)],
  };
}
