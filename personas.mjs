// First match wins. Add yours above the last one and send a pull request!
// s: total, commits, prs, issues, streak, weekendShare (0-1), months[12], languages[]
export const personas = [
  { title: 'The Hibernator', line: 'Quiet year. The comeback arc starts now.', match: s => s.total < 50 },
  { title: 'The Weekend Warrior', line: 'Weekdays are for planning. Saturdays are for shipping.', match: s => s.weekendShare > 0.4 },
  { title: 'The Unbreakable', line: 'A month straight. Please go outside.', match: s => s.streak >= 30 },
  { title: 'The Collaborator', line: 'Your love language is a pull request.', match: s => s.prs >= 50 },
  { title: 'The Polyglot', line: 'One language was never going to be enough.', match: s => s.languages.length >= 5 },
  { title: 'The Steady Builder', line: 'No drama, just commits.', match: () => true },
];
