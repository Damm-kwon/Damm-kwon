const fs = require('fs');
const USER = 'Damm-kwon';
const RED = '#ff2d20', BG = '#0f0607', TXT = '#f2eded', DIM = '#8d7b7b', OFF = '#240c0e';

async function getData() {
  if (process.argv.includes('--demo')) {
    const days = Array.from({ length: 365 }, (_, i) => ({
      date: new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10),
      contributionCount: i > 360 ? 5 : 0 }));
    return { days, total: 25, commits: 23, prs: 0, issues: 0, stars: 0,
      repos: [{ name: 'Simple-turn-based-rpg' }, { name: USER }],
      langs: { Python: 99, JavaScript: 1 } };
  }
  const query = `query($u:String!){user(login:$u){
    pullRequests{totalCount} issues{totalCount}
    contributionsCollection{totalCommitContributions
      contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
    repositories(first:100,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){
      nodes{name stargazerCount languages(first:10){edges{size node{name}}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST', headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}` },
    body: JSON.stringify({ query, variables: { u: USER } }) });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json));
  const u = json.data.user, c = u.contributionsCollection, repos = u.repositories.nodes;
  const langs = {};
  repos.forEach(r => r.languages.edges.forEach(e => langs[e.node.name] = (langs[e.node.name] || 0) + e.size));
  return { days: c.contributionCalendar.weeks.flatMap(w => w.contributionDays),
    total: c.contributionCalendar.totalContributions, commits: c.totalCommitContributions,
    prs: u.pullRequests.totalCount, issues: u.issues.totalCount,
    stars: repos.reduce((a, r) => a + r.stargazerCount, 0), repos, langs };
}

const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
// animasi siklus 30 detik: hilang dari kiri ke kanan, lalu tersusun lagi
const CYCLE = 30;
const key = t => (t / CYCLE).toFixed(4);
const blink = (times, values) => `<animate attributeName="opacity" calcMode="discrete" dur="${CYCLE}s" repeatCount="indefinite" keyTimes="${times.map(key).join(';')}" values="${values.join(';')}"/>`;
const fx = (x, y) => {
  const out = 23 + x / 510 * 1.5;
  const back = 26 + x / 510 * 2 + ((950 - y) % 90) / 90 * 1.5;
  return blink([0, out, back], [1, 0, 1]);
};
const text = (x, y, s, size = 12, fill = TXT, extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}${fx(x, y)}</text>`;
const rect = (x, y, w, h, fill = BG, r = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}">${w < 200 ? fx(x, y) : ''}</rect>`;
const title = (x, y, s) => rect(x, y - 9, 9, 9, RED, 1) + text(x + 16, y, s, 15, TXT, 'font-weight="bold"');

const FONT = { D:'11110 10001 10001 10001 10001 10001 11110', A:'01110 10001 10001 11111 10001 10001 10001',
  M:'10001 11011 10101 10101 10001 10001 10001', K:'10001 10010 10100 11000 10100 10010 10001',
  W:'10001 10001 10001 10101 10101 11011 10001', O:'01110 10001 10001 10001 10001 10001 01110',
  N:'10001 11001 11001 10101 10011 10011 10001', '-':'00000 00000 00000 11111 00000 00000 00000' };
const pixelName = (x, y) => [...'DAMM-KWON'].flatMap((ch, i) => FONT[ch].split(' ').flatMap((row, r) =>
  [...row].map((bit, c) => {
    const col = i * 6 + c, on = bit === '1' ? 1 : 0;
    const out = 23 + col * 0.035, noise = 25.6, done = 27 + col * 0.045;
    const times = [0, out], values = [on, 0];
    for (let t = noise; t < done; t += 0.15) { times.push(t); values.push(Math.random() < 0.6 ? 1 : 0.25); }
    times.push(done); values.push(on);
    return `<rect x="${x + i * 31 + c * 5.2}" y="${y + r * 5.2}" width="4.4" height="4.4" fill="${RED}" opacity="${on}">${blink(times, values)}</rect>`;
  }))).join('');

// gambar header: ditutup lalu dibuka lagi dengan kotak-kotak acak
const dissolve = () => Array.from({ length: 576 }, (_, i) => {
  const cover = 23 + Math.random() * 1.5, open = 25.5 + Math.random() * 2;
  return `<rect x="${46 + (i % 24) * 5.7}" y="${27 + Math.floor(i / 24) * 5.75}" width="5.8" height="5.85" fill="${BG}" opacity="0">${blink([0, cover, open], [0, 1, 0])}</rect>`;
}).join('');

function streaks(days) {
  let run = 0, longest = 0;
  days.forEach(d => { run = d.contributionCount ? run + 1 : 0; longest = Math.max(longest, run); });
  // hari ini yang masih kosong belum memutus streak
  let i = days.length - 1, current = 0;
  if (!days[i].contributionCount) i--;
  while (i >= 0 && days[i].contributionCount) { current++; i--; }
  return { current, longest };
}

function render(d) {
  const art = JSON.parse(fs.readFileSync('assets/art.json'))
    .map(([x, y, c]) => `<rect x="${46 + x * 2.85}" y="${27 + y * 2.88}" width="2.4" height="2.4" fill="${c}"/>`).join('');
  const { current, longest } = streaks(d.days);
  let s = '';

  s += rect(38, 22, 440, 148) + `${art}` + dissolve();
  s += pixelName(196, 68) + text(198, 120, 'Python developer', 12, TXT, 'font-weight="bold"');

  s += rect(38, 182, 440, 114) + title(53, 199, 'about') + text(122, 199, 'git log --graph', 9, DIM);
  [[`HEAD -> main  working on ${d.repos[0]?.name ?? '-'}`, 'this week'], [`made ${d.total} contributions in the last year`, new Date().getFullYear()],
   [`kept a ${longest} day streak going`, 'best'], ['init: Python developer', 'since 2025']].forEach(([msg, when], i) => {
    const y = 222 + i * 20;
    s += rect(55, y - 8, 8, 8, RED, 2) + text(74, y, msg, 11) + text(463, y, when, 9, DIM, 'text-anchor="end"');
  });

  s += rect(38, 308, 440, 90) + title(53, 330, 'stack');
  ['Python', 'JavaScript'].forEach((n, i) => {
    const x = 55 + i * 54;
    s += rect(x, 342, 48, 46, '#1a0b0c', 6) + rect(x + 15, 348, 18, 18, i ? '#f7df1e' : '#3776ab', 3)
      + text(x + 24, 361, i ? 'JS' : 'Py', 9, i ? '#000' : '#fff', 'text-anchor="middle" font-weight="bold"')
      + text(x + 24, 381, n, 7, TXT, 'text-anchor="middle"');
  });

  s += rect(38, 410, 440, 138) + title(53, 431, 'stats') + title(310, 431, 'languages');
  [['commits', d.commits], ['PRs', d.prs], ['issues', d.issues], ['stars', d.stars], ['repos', d.repos.length]].forEach(([n, v], i) => {
    const x = 54 + i * 48, bars = v ? Math.max(1, Math.min(12, Math.round(Math.log2(v + 1) * 2.6))) : 0;
    for (let b = 0; b < bars; b++) s += rect(x, 516 - b * 5.4, 30, 4.4, RED, 0);
    s += text(x + 15, 512 - bars * 5.4, v, 10, TXT, 'text-anchor="middle"') + text(x + 15, 534, n, 8, DIM, 'text-anchor="middle"');
  });
  const sum = Object.values(d.langs).reduce((a, b) => a + b, 0) || 1;
  const top = Object.entries(d.langs).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const colors = [RED, TXT, '#b0645f', '#6b3431'];
  let acc = 0;
  const ends = top.map(([, v]) => acc += v / sum * 100);
  for (let i = 0; i < 100; i++) {
    const k = ends.findIndex(e => i + 0.5 < e);
    s += rect(310 + (i % 10) * 8.4, 442 + Math.floor(i / 10) * 8.4, 7, 7, colors[k] ?? OFF, 1);
  }
  top.forEach(([n, v], i) => s += rect(402, 443 + i * 15, 6, 6, colors[i], 1)
    + text(412, 450 + i * 15, n, 8) + text(468, 450 + i * 15, Math.round(v / sum * 100) + '%', 8, DIM, 'text-anchor="end"'));

  s += rect(38, 560, 440, 108) + title(53, 581, 'streak');
  const offset = new Date(d.days[0].date + 'T00:00:00Z').getUTCDay();
  d.days.forEach((day, i) => {
    const p = i + offset, c = day.contributionCount;
    s += rect(68 + Math.floor(p / 7) * 5.9, 605 + (p % 7) * 6.2, 4.8, 5, c ? (c > 3 ? '#ff6b62' : RED) : OFF, 1);
  });
  s += text(400, 582, d.total, 12, RED) + text(400, 593, 'in the last year', 7, DIM)
    + text(400, 612, `${current} day`, 11) + text(400, 621, 'current streak', 7, DIM)
    + text(400, 641, `${longest} days`, 11) + text(400, 650, 'longest streak', 7, DIM);

  s += rect(38, 680, 440, 30) + title(53, 699, 'projects') + text(140, 699, 'gh repo list', 9, DIM);
  d.repos.slice(0, 2).forEach((r, i) => {
    const x = 42 + i * 220;
    s += rect(x, 720, 214, 80) + text(x + 14, 744, r.name.slice(0, 28), 11, RED, 'font-weight="bold"')
      + text(x + 14, 764, r.languages?.edges[0]?.node.name ?? 'Public', 9, DIM);
  });

  s += rect(38, 830, 440, 80) + text(53, 854, '$ git push origin main', 12, TXT, 'font-weight="bold"')
    + text(53, 870, `Writing objects: 100% (${d.total}/${d.total}), done.`, 9, DIM);
  for (let i = 0; i < 42; i++) s += rect(53 + i * 7.5, 882, 6, 7, RED, 0);
  s += text(463, 889, 'Everything up-to-date', 8, RED, 'text-anchor="end"');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 510 930" width="510" font-family="'JetBrains Mono',Consolas,monospace">${rect(0, 0, 510, 950, '#0d1112', 0)}${s}</svg>`;
}

getData().then(d => fs.writeFileSync('assets/profile.svg', render(d)))
  .catch(e => { console.error(e); process.exit(1); });
