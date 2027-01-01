/* Makes docs/chinese-review.html: every text of the game, English and Chinese side by side, in the order of the game.
 *   node tools/build-review.js
 * It reads words.js and roles.js, so it cannot differ from the game. Run it again after changing a text. */
const fs = require('node:fs'), path = require('node:path'), HOME = path.join(__dirname, '..');
const W = require('../assets/words.js'), R = require('../assets/roles.js');
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
/* Example values; a sentence that depends on them is shown once for each form it can take. */
const TRIES = [1, 3].flatMap(n => [true, false].flatMap(yes => ['red', 'blue'].map(side => ({
  n, yes, side, off: yes ? n : -n, of: 9, day: 4, round: 2, night: yes ? 3 : 0, but: yes, full: yes, hope: yes, wins: yes, still: yes, evening: yes, away: yes, watches: !yes, set: true, plays: n, bots: yes ? 2 : 0, awake: 5, days: 40, time: '0:30',
  name: 'Ben', to: 'Cleo', taken: yes ? 'Cleo' : undefined, out: yes ? 'Ben' : null, host: 'Ann', names: ['Ben', 'Cleo', 'Dan'].slice(0, n), by: ['Cleo', 'Dan'], votes: yes ? [['Ben', ['Cleo', 'Dan']], [null, ['Eva']]] : [], when: { k: 'chat.when', evening: yes, day: 4 }, why: { k: 'mix.saul' },
}))));
const both = k => {
  const seen = new Map(); for (const t of TRIES) { const v = { ...t, ...(k === 'see.takes' && !t.yes ? { to: undefined } : {}), ...(/^(see\.fell|see\.falls|chat\.night)$/.test(k) && !t.yes ? { name: undefined } : {}), what: W.LANGS.map(l => W.text('roles.choose', {}, l)), role: 0 }; if (/^mix\.(many|few)$/.test(k)) { v.n = 9; v.off = t.n; } if (k === 'pack.all') v.names = [{ k: 'you' }, 'Ben', 'Cleo'].slice(0, t.n === 1 ? 2 : 3); const line = W.LANGS.map((l, i) => W.text(k, { ...v, what: k === 'wall.tag' ? { k: 'tag.key' } : v.what[i], role: W.role('peter', l).name }, l)); if (line[0] || line[1]) seen.set(line.join('|'), line); }
  return [...seen.values()].slice(0, 6);
};
let n = 0; const row = (lines, where = '') => `<tr><td class="n">${++n}</td><td>${lines.map(l => `<p>${esc(l[0])}</p>`).join('')}</td><td lang="zh-Hans">${lines.map(l => `<p>${esc(l[1])}</p>`).join('')}</td></tr>${where}`;
const parts = []; const part = (title, rows) => parts.push([title, rows]);
part('Roles', Object.entries(R.ROLES).flatMap(([, r]) => [row([[r.name, r.zh.name], [`${r.title}, ${r.skill}`, `${r.zh.title}，${r.zh.skill}`]]), ...r.text.map((t, i) => row([[t[0], r.zh.text[i][0]], [t[1], r.zh.text[i][1]]])), row([['You win if: ' + r.wins, '获胜条件：' + r.zh.wins]])]));
part('Camps on the cards', Object.keys(R.CAMP).map(k => row([[R.CAMP[k], R.CAMP_ZH[k]]])));
part('Bible passages and the questions of the night', Object.entries(R.SCRIPT).map(([k, s]) => { const z = R.SCRIPT_ZH[k]; return row(typeof s === 'string' ? [[s, z]] : ['ref', 'say', 'ask'].filter(f => s[f]).map(f => [s[f], z[f]])); }));
let title = '', rows = []; // the headings of words.js are the headings here
for (const line of fs.readFileSync(path.join(HOME, 'assets/words.js'), 'utf8').split('\n')) {
  const h = line.match(/^ {2}\/\* -+ (.+?) -+ \*\/$/), k = line.match(/^ {2}'([\w.]+)': \[/); if (h) { if (rows.length) part(title, rows); title = h[1][0].toUpperCase() + h[1].slice(1); rows = []; } else if (k && k[1] !== 'join' && !k[1].startsWith('lang')) rows.push(row(both(k[1])));
}
if (rows.length) part(title, rows);
fs.writeFileSync(path.join(HOME, 'docs/chinese-review.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Chinese texts to review</title>
<style>
body { font: 16px/1.5 system-ui, "PingFang SC", "Microsoft YaHei", sans-serif; max-width: 1000px; margin: 0 auto; padding: 24px 16px 60px; color: #1d1b2e; background: #fff; }
h1 { font-size: 26px; margin: 0 0 8px; } h2 { font-size: 19px; margin: 36px 0 8px; } nav { columns: 2; margin: 16px 0; } nav a { color: #1f4f8f; display: block; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; } td { vertical-align: top; padding: 8px 10px; border-top: 1px solid #ddd; overflow-wrap: anywhere; } td p { margin: 0 0 4px; } .n { width: 44px; color: #777; font-variant-numeric: tabular-nums; } td[lang] { background: #f6f4ec; }
</style></head><body>
<h1>Chinese texts to review</h1>
<p>Every text of the game, ${n} lines. To change one, send its number and the new Chinese. Names such as Ben, and the numbers, are examples. Where a sentence has several forms, each is shown.</p>
<nav>${parts.map(([t], i) => `<a href="#p${i}">${esc(t)}</a>`).join('')}</nav>
${parts.map(([t, r], i) => `<h2 id="p${i}">${esc(t)}</h2><table>${r.join('\n')}</table>`).join('\n')}
</body></html>
`);
console.log(`docs/chinese-review.html: ${n} lines`);
