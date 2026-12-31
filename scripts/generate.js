const fs = require('fs');

const USER = 'Damm-kwon';
const KOTA = 'Lhokseumawe';
const ZONA = 'Asia/Jakarta';
const HARI = 7;

const headers = { 'User-Agent': USER, Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function api(path) {
  const res = await fetch('https://api.github.com' + path, { headers });
  if (res.status === 409) return []; // repo masih kosong
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
}

async function ambilCommit() {
  const since = new Date(Date.now() - HARI * 864e5).toISOString();
  const repos = await api(`/users/${USER}/repos?sort=pushed&per_page=10`);
  const semua = [];
  for (const r of repos) {
    if (r.name.toLowerCase() === USER.toLowerCase() || r.pushed_at < since) continue;
    const list = await api(`/repos/${r.full_name}/commits?author=${USER}&since=${since}&per_page=5`);
    for (const c of list) {
      semua.push({ repo: r.name, pesan: c.commit.message.split('\n')[0], waktu: c.commit.author.date });
    }
  }
  return semua.sort((a, b) => b.waktu.localeCompare(a.waktu)).slice(0, 5);
}

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const potong = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const teks = (x, y, isi, warna, ukuran = 13) =>
  `<text x="${x}" y="${y}" fill="${warna}" font-size="${ukuran}">${esc(isi)}</text>`;

function suasana(jam) {
  if (jam >= 6 && jam < 10) return { nama: 'Pagi', atas: '#8ecae6', bawah: '#ffe3b0', dinding: '#c9b8a6', benda: '#ffd166', bx: 100, by: 190 };
  if (jam >= 10 && jam < 17) return { nama: 'Siang', atas: '#3a9bdc', bawah: '#bde6ff', dinding: '#d5c8b5', benda: '#fff3a0', bx: 180, by: 100 };
  if (jam >= 17 && jam < 19) return { nama: 'Sore', atas: '#4b3f72', bawah: '#ff9e5e', dinding: '#a8857a', benda: '#ff7b39', bx: 250, by: 200 };
  return { nama: 'Malam', atas: '#0b1430', bawah: '#27406b', dinding: '#3b3f5c', benda: '#f1f0e4', bx: 230, by: 100, malam: true };
}

function gambar(commits, sekarang) {
  const format = (d, o) => new Intl.DateTimeFormat('id-ID', { timeZone: ZONA, ...o }).format(d);
  const jam = Number(new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', hourCycle: 'h23' }).format(sekarang));
  const s = suasana(jam);

  const bintang = s.malam
    ? [[75, 80], [120, 135], [160, 75], [95, 200], [270, 160], [185, 150]]
        .map(([x, y], i) => `<circle class="kedip" style="animation-delay:${i * 0.4}s" cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('')
    : `<g class="awan" fill="#fff" opacity=".85"><ellipse cx="110" cy="120" rx="34" ry="13"/><ellipse cx="132" cy="110" rx="22" ry="15"/></g>`;

  const baris = commits.length
    ? commits.map((c, i) => {
        const y = 128 + i * 34;
        const tgl = format(new Date(c.waktu), { day: '2-digit', month: 'short' });
        return teks(362, y, potong(c.pesan, 46), '#e6edf3') +
               teks(362, y + 14, `${tgl}  ${potong(c.repo, 30)}`, '#7ee787', 11);
      }).join('')
    : teks(362, 150, `Belum ada commit publik dalam ${HARI} hari.`, '#8b949e');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" font-family="ui-monospace,Consolas,monospace">
<style>
.kedip{animation:k 2.4s infinite}@keyframes k{50%{opacity:.2}}
.awan{animation:a 18s ease-in-out infinite alternate}@keyframes a{to{transform:translateX(100px)}}
.kursor{animation:k 1s steps(1) infinite}
.uap{animation:u 2.5s ease-in-out infinite alternate}@keyframes u{from{opacity:.6;transform:translateY(2px)}to{opacity:1;transform:translateY(-5px)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<defs><linearGradient id="langit" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${s.atas}"/><stop offset="1" stop-color="${s.bawah}"/></linearGradient>
<clipPath id="kaca"><rect x="50" y="60" width="250" height="200"/></clipPath></defs>
<rect width="800" height="450" rx="14" fill="${s.dinding}"/>
<g clip-path="url(#kaca)"><rect x="50" y="60" width="250" height="200" fill="url(#langit)"/>
<circle cx="${s.bx}" cy="${s.by}" r="24" fill="${s.benda}"/>${bintang}
<path d="M50 260V225q50-35 100-8t80-12 70 15v40z" fill="${s.malam ? '#10231c' : '#3f7d4e'}"/></g>
<path d="M50 60h250v200H50zM175 60v200M50 160h250" fill="none" stroke="#6b4f3a" stroke-width="9"/>
<rect x="38" y="262" width="274" height="12" fill="#6b4f3a"/>
<rect y="370" width="800" height="22" fill="#8a5a3b"/>
<path d="M40 392h18v58H40zM742 392h18v58h-18z" fill="#6e452c"/>
<rect x="335" y="55" width="430" height="265" rx="10" fill="#1b1f24"/>
<rect x="347" y="67" width="406" height="241" fill="#0d1117"/>
${teks(362, 92, `$ git log --since="${HARI} days ago"`, '#79c0ff')}
${baris}
<rect class="kursor" x="362" y="290" width="8" height="12" fill="#e6edf3"/>
<path d="M530 320h40l8 42h-56z" fill="#2d333b"/><rect x="490" y="360" width="120" height="10" rx="4" fill="#2d333b"/>
<rect x="385" y="375" width="190" height="12" rx="3" fill="#d0d7de"/>
<path d="M95 335h40v35H95z" fill="#d32f2f"/><path d="M135 342q18 8 0 20" fill="none" stroke="#d32f2f" stroke-width="6"/>
<path class="uap" fill="#fff" fill-opacity=".7" d="M112 330C100 319 128 312 124 303S98 291 101 278S122 268 130 254C135 270 111 275 114 283S140 295 137 309S115 320 112 330Z"/>
${s.malam ? '<path d="M250 300l-45 70h120z" fill="#ffe9a3" opacity=".25"/>' : ''}
<path d="M225 370h50M250 370v-55" stroke="#222" stroke-width="7"/><path d="M225 318q25-42 50 0z" fill="#2a9d8f"/>
</svg>`;
}

ambilCommit().then(commits => {
  fs.writeFileSync('scene.svg', gambar(commits, new Date()));
  console.log(`scene.svg dibuat, ${commits.length} commit`);
}).catch(e => { console.error(e.message); process.exit(1); });
