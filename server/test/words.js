/* The two languages: is every text there, in both, with the same values? Then whole games, drawn for every phone in both languages.
 *   node server/test/words.js */
import fs from 'node:fs';
import vm from 'node:vm';
import roles from '../../assets/roles.js';
import words from '../../assets/words.js';
import { Room } from '../src/room.js';

let failed = 0;
const job = (title, fn) => { const wrong = []; let n = 0; try { fn((yes, what) => { n++; if (!yes) wrong.push(what); return !!yes; }); } catch (e) { wrong.push(String(e.stack).split('\n').slice(0, 3).join(' ')); } if (wrong.length) failed++; console.log(`${wrong.length ? 'FAILED' : 'ok    '} ${title} (${n - wrong.length} of ${n})${[...new Set(wrong)].slice(0, 15).map(w => '\n         - ' + w).join('')}`); };
const json = JSON.stringify, HAN = /\p{Script=Han}/u, file = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const { WORDS } = words;

/* ---------- the list ---------- */
/* Values a text may get, several ways, because a sentence can depend on them. */
const TRIES = [1, 2, 3].flatMap(n => [true, false].flatMap(yes => ['red', 'blue'].map(side => ({ n, yes, side }))));
const sample = ({ n, yes, side }, k) => ({ n, off: yes ? n : -n, of: 9, day: 4, round: 2, night: yes ? 3 : 0, side, yes, but: yes, full: yes, hope: yes, wins: yes, still: yes, evening: yes, away: yes, watches: yes, set: yes, plays: 1, bots: yes ? 1 : 0, awake: 3, days: 40, time: '0:30', code: 'AB', title: 'Ti', skill: 'Sk', role: 'Ro', what: 'Wh',
  name: 'Ann', to: yes || k !== 'see.takes' ? 'Bob' : undefined, taken: yes ? 'Bob' : undefined, out: yes ? 'Bob' : null, host: 'Cy', names: ['Ann', 'Bob', 'Cy'].slice(0, n), by: ['Ann', 'Bob', 'Cy'].slice(0, n), votes: yes ? [['Ann', ['Bob']], [null, ['Cy']]] : [], when: { k: 'chat.when', evening: yes, day: 4 }, why: { k: 'mix.saul' }, all: [{ k: 'you' }, 'x'] });
const PLURAL = { 'sees.red': ['n'], 'mix.many': ['n'] }; // only English has to know how many there are
job('every text has both languages', ok => {
  for (const [k, w] of Object.entries(WORDS)) {
    ok(w.length === 2 && w.every(x => (typeof x === 'string' ? x.trim() : typeof x === 'function')), `${k}: a language is missing`);
    for (const t of TRIES) { const [en, zh] = words.LANGS.map(l => words.text(k, sample(t, k), l)); for (const x of [en, zh]) ok(!/undefined|null|NaN|\[object|\{\w+\}/.test(x), `${k}: ${x}`); if (k !== 'lang' && k !== 'lang.label' && !/^(join|room\.sub|see\.ballot|card\.kind|wall\.tag)$/.test(k) && en) ok(HAN.test(zh) && !HAN.test(en), `${k}: ${en} | ${zh}`); }
  }
});
job('both languages use the same values', ok => {
  const uses = (k, l) => { const all = new Set(); for (const t of TRIES) words.text(k, new Proxy(sample(t, k), { get: (o, p) => { if (typeof p === 'string') all.add(p); return o[p]; } }), l); (PLURAL[k] || []).forEach(x => all.delete(x)); return [...all].sort().join(); };
  for (const k of Object.keys(WORDS)) { const [en, zh] = words.LANGS.map(l => uses(k, l)); ok(en === zh, `${k}: ${en} | ${zh}`); }
});
job('every card, passage and question has both languages', ok => {
  for (const [k, r] of Object.entries(roles.ROLES)) { const z = r.zh; if (!ok(z, `${k}: no Chinese`)) continue; for (const f of ['name', 'title', 'skill', 'wins']) ok(z[f] && HAN.test(z[f]) && !/[a-z]/i.test(z[f]), `${k}.${f}`); ok(z.text.length === r.text.length && z.text.flat().every(x => HAN.test(x) && !/[a-z]/i.test(x)), `${k}: the text`); ok((json(r.text).match(/\d+/g) || []).length <= (json(z.text).match(/\d+/g) || []).length + 3, `${k}: numbers`); ok(words.role(k, 'zh').camp === r.camp && words.role(k, 'zh').name === z.name && words.role(k, 'en').name === r.name, `${k}: role()`); }
  ok(new Set(Object.values(roles.ROLES).map(r => r.zh.name)).size === Object.keys(roles.ROLES).length, 'two roles with the same name');
  for (const k of Object.keys(roles.CAMP)) ok(HAN.test(words.camp(k, 'zh')), `camp ${k}`);
  ok(json(Object.keys(roles.SCRIPT).sort()) === json(Object.keys(roles.SCRIPT_ZH).sort()), 'other passages');
  for (const [k, s] of Object.entries(roles.SCRIPT)) { const z = roles.SCRIPT_ZH[k]; if (typeof s === 'string') ok(HAN.test(z), k); else { ok(json(Object.keys(s).sort()) === json(Object.keys(z).sort()), `${k}: other parts`); for (const f in s) ok(!s[f] === !z[f] && (!z[f] || HAN.test(z[f])), `${k}.${f}`); if (s.ref) ok(s.ref.match(/\d+:.*/)[0].replace(/[–—]/g, '-') === z.ref.match(/\d+:.*/)[0], `${k}: ${s.ref} | ${z.ref}`); } }
});
job('a missing text', ok => {
  WORDS['test.only'] = ['Only {name}']; ok(words.text('test.only', { name: 'Ann' }, 'zh') === 'Only Ann', 'English instead'); delete WORDS['test.only'];
  const was = console.error; let said = 0; console.error = () => { said++; }; ok(words.text('no.such') === '' && words.text('constructor') === '' && words.say({ k: '__proto__' }) === '' && said === 3, 'an unknown code'); console.error = was;
  ok(words.say('Night 1: old') === 'Night 1: old' && words.say(null) === '' && words.say('') === '', 'a plain text stays as it is');
});
job('no sentence is left in the code', ok => {
  const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(,])\/\/.*$/gm, '$1');
  for (const f of ['rules', 'views', 'room', 'bots']) for (const m of bare(file(`server/src/${f}.js`)).matchAll(/(['`])((?:(?!\1)[^\n])*)\1/g)) ok(!/[A-Z][a-z]+ [a-z]+/.test(m[2]) && !/[a-z]+ [a-z]+ [a-z]+[.,!?]/.test(m[2]), `${f}.js: ${m[2].slice(0, 80)}`);
  for (const f of ['screens', 'ui', 'game']) for (const m of bare(file(`assets/${f}.js`)).matchAll(/>([^<>$`{}]*[A-Za-z]{3}[^<>$`{}]*)</g)) ok(!/^[A-Z][a-z]+( [a-z]+)*[.?]?$/.test(m[1].trim()), `${f}.js: ${m[1].slice(0, 80)}`);
  const used = [...(file('assets/screens.js') + file('assets/ui.js') + file('assets/game.js')).matchAll(/\bT1?\('([\w.]+)'|k: '([a-z]+\.[\w.]+)'/g)].map(m => m[1] || m[2]).filter(k => !k.endsWith('.')); ok(used.length > 150, `only ${used.length} found`); for (const k of used) ok(Object.hasOwn(WORDS, k), `the page asks for ${k}`);
});

/* ---------- the real screens, without a browser ---------- */
const page = () => {
  const none = class { observe() {} unobserve() {} }, quiet = () => ({ matches: false }), window = { matchMedia: quiet }, errors = [];
  const ctx = vm.createContext({ window, console: { ...console, error: (...a) => errors.push(a.join(' ')) }, document: { addEventListener() {} }, IntersectionObserver: none, ResizeObserver: none, setInterval() {}, requestAnimationFrame() {}, matchMedia: quiet, innerWidth: 360, addEventListener() {} });
  for (const f of ['art', 'roles', 'words', 'ui', 'screens']) vm.runInContext(file(`assets/${f}.js`), ctx);
  let html = ''; window.UI.render = (_, h) => { html = h; }; window.SCREENS.LEAST = 6; const el = { clientWidth: 360, clientHeight: 640, dataset: {}, classList: { toggle() {} }, querySelector: () => null, querySelectorAll: () => [] };
  return { errors, SCREENS: window.SCREENS, draw: (lang, s, v) => { window.WORDS.lang = lang; window.SCREENS.show(el, s, v); return html; } };
};
const P = page(), LANG = /data-do="lang"/;
const latin = html => (html.replace(/<[^>]*>/g, m => (m.match(/(?:aria-label|placeholder|title)="([^"]*)"/g) || []).map(x => ' ' + x.replace(/^[^"]*/, '') + ' ').join('') || ' ').match(/[A-Za-z]{2,}/g) || []).filter(w => !/^(Aa|EN|Switch|to|English|Safari|Chrome|quot|amp|lt|gt)$/.test(w));
const chance = seed => n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const NAMES = ['小明', '<b>"1"', '阿&3', '阿四', '阿五', '阿六', '阿七', '阿八', '阿九', '阿十', '十一', '十二', '十三', '十四'], esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); // no Latin letters but one tag, so that every English word on a Chinese screen stands out

job('whole games in Chinese and in English', ok => {
  const steps = {}, left = new Map(), crossed = new Set();
  for (let seed = 1; seed <= 9; seed++) {
    const rnd = chance(seed * 977), any = a => a[rnd(a.length)], b = { t: 1.8e12, at: null, kept: new Map(), conns: [] }; let serial = 0;
    const io = { now: () => b.t, rnd, token: () => String(++serial).padStart(8, '0') + 'abcdefghijklmnopqrstuvwx', conns: () => [...b.conns], seen: () => b.t, send: (c, x) => { const m = JSON.parse(x), p = c.p; if (m.t === 'view') { p.v = m; p.fresh = true; } else if (m.t === 'chat') p.chat = m.all ? m.lines : [...p.chat, ...m.lines]; else if (m.t === 'whisper') p.wh = m.all ? m.lines : [...p.wh, ...m.lines]; else if (m.t === 'no') p.no = m.why; }, drop: c => { b.conns = b.conns.filter(x => x !== c); }, save() {}, line: (i, s) => b.kept.set(i, s), lines: () => [...b.kept.keys()].sort().map(k => b.kept.get(k)), clear: () => b.kept.clear(), wipe: () => b.kept.clear(), wake: ms => { b.at = ms; } };
    const room = new Room(io), list = NAMES.slice(0, 7 + seed % 8).map((name, look) => { const p = { name, chat: [], wh: [] }, c = { me: null, ok: false, ip: '1', keep() {}, p }; b.conns.push(c); p.tell = o => { b.t += 250; room.message(c, json(o)); }; p.do = (what, more) => p.tell({ t: 'do', do: what, n: p.v.n, ...more }); p.tell({ t: 'hello', v: 2 }); p.tell({ t: 'enter', name, look }); return p; }), key = list[0];
    const both = (s, d, where) => {
      const [en, zh, again] = ['en', 'zh', 'en'].map(l => P.draw(l, s, d)); ok(en === again, `${where}: the language stays behind somewhere`);
      for (const h of [en, zh]) ok(!/undefined|\[object|NaN|\{\w+\}|<b>"1"/.test(h), `${where}: ${(h.match(/.{0,60}(undefined|\[object|NaN|\{\w+\}|<b>"1").{0,40}/) || [])[0]}`);
      for (const w of latin(zh)) left.set(w, where); if (en.includes(esc('<b>"1"'))) crossed.add(s); return [en, zh];
    };
    const show = p => {
      if (!p.fresh) return; p.fresh = false; const { s, n } = p.v, d = { ...p.v.d, ...(n ? { lamp: .5, left: '0:30' } : {}) }, at = `seed ${seed}, ${s}`; steps[s] = (steps[s] || 0) + 1;
      if (s === 'watch') d.chat = d.whispers ? p.wh : p.chat; else if (s === 'priests') d.chat = [{ note: d.intro, icon: 'hood' }, ...p.wh]; else if (s === 'talk' || s === 'asleep') d.chat = p.chat;
      const first = both(s, d, at); if (s === 'watch' || s === 'room') ok(first.every(h => LANG.test(h)), `${s}: no switch`);
      if (d.code && !d.box && s !== 'end') ok(both(s, { ...d, peek: true }, at + ' card').every(h => LANG.test(h)), `${s}: no switch on the own card`); if (d.passage) both(s, { ...d, passage: '' }, at); if (s === 'room') both('roles', { ...d, n: Math.max(6, d.plays), guest: '' }, 'roles');
      if (s === 'pick' && !d.result) both(s, { ...d, passage: '', picked: 1 }, at); if (s === 'talk') both('desk', d, at);
    };
    const all = () => list.forEach(show); all(); while (key.v.d.players.length < 11) { key.do('addbot'); all(); }
    if (seed % 3 === 0) key.do('watch', { on: true }); const n = key.v.d.plays ?? 11, more = ['jesus', 'samuel', 'peter', 'samson', 'nicodemus', 'judas', 'caiaphas', 'saul']; key.tell({ t: 'mix', counts: { priest: 2, ...Object.fromEntries(more.map(r => [r, 1])), believer: Math.max(0, n - 10) } }); b.t += 3000; all(); if (key.v.d.wrong) key.tell({ t: 'suggest' }); all();
    b.t += 11000; key.do('start'); all(); for (const p of list) if (p.v.d.box === 'here') p.do('here'); all(); if (!ok(key.v.s !== 'room', `seed ${seed}: no game`)) continue;
    for (let r = 0; r < 4000 && key.v.s !== 'end'; r++) {
      for (const p of list) {
        const { s, d, n } = p.v, id = [s, n, d.picked != null, !!d.result, !!d.skill, !!d.mine].join(); if (p.did === id) continue; p.did = id; if (!rnd(12)) continue;
        const open = (d.players || []).map((_, i) => i).filter(i => !d.players[i].locked && (d.act === 'wake' ? d.players[i].out : !d.players[i].out));
        if (s === 'role') p.do('ready'); else if (s === 'priests') { if (d.picked == null) p.tell({ t: 'pick', n, seat: any(open) }); else if (!d.waiting && !d.done) { p.tell({ t: 'say', n, text: '嘘' }); p.do('attack'); } } else if (s === 'pick') { if (d.result) p.do('sleep'); else if (open.length) p.do('act', { seat: any(open) }); } else if (s === 'save') p.do(any(['save', 'sleep'])); else if (s === 'sees') p.do('sleep'); else if (s === 'late') { if (d.skill) p.do(any(['use', 'use', 'keep'])); } else if (s === 'talk') { if (!d.mine) { p.tell({ t: 'say', n, text: '你好 <i>' }); p.do('vote'); } } else if (s === 'vote' && !d.asleep && !d.result && !d.waiting) { if (d.cross || d.picked != null) p.do('done'); else p.tell({ t: 'pick', n, seat: rnd(6) ? any(open) : -1 }); }
        all();
      }
      if (key.v.s === 'end') break; b.t = Math.max(b.t + 1, b.at || b.t + 1000); b.at = null; room.tick(); all();
    }
    ok(key.v.s === 'end', `seed ${seed}: no end`);
  }
  const bots = new RegExp(`^(${file('server/src/bots.js').match(/NAMES = \[([^\]]*)\]/)[1].replace(/['\s]/g, '').replace(/,/g, '|')}|i)$`); // names stay as they are
  for (const [w, where] of left) ok(bots.test(w), `English in Chinese, ${where}: ${w}`); ok(!P.errors.length, P.errors[0]); ok(Object.keys(steps).length >= 14, `only these screens: ${Object.keys(steps)}`); ok(crossed.size > 8, 'a name with HTML signs was hardly seen');
  console.log('       ' + Object.entries(steps).map(([k, n]) => `${k} ${n}`).join(', '));
});
job('the entry, the small windows, and the switch', ok => {
  for (const d of [{}, { playing: { day: 2, awake: 4, of: 9 } }, { problem: 'playing' }, { member: true, playing: { day: 2, awake: 4, of: 9 } }]) for (const l of words.LANGS) { const h = P.draw(l, 'enter', { name: '阿', look: 1, inside: 3, trouble: '', hint: '', ...d }); ok(LANG.test(h), `no switch at the entry: ${json(d)}`); if (l === 'zh') ok(!latin(h).length, latin(h).join()); ok(h.includes(l === 'zh' ? '>EN<' : '>中文<'), 'the switch shows the other language'); }
  for (const problem of ['taken', 'empty', 'role', 'code', 'many', 'sent']) ok(!latin(P.draw('zh', 'enter', { name: '阿', look: 1, problem, trouble: { k: 'door.network' }, hint: { k: 'door.browser' } })).filter(w => w !== 'W').length, problem);
  for (const k of Object.keys(P.SCREENS.BOX)) { P.draw('zh', 'enter', { name: '', look: 1 }); const d = { name: '阿', names: ['阿', '明'], code: '22', day: 4, wrong: { k: 'mix.judas' }, counts: { priest: 1 }, has: {}, set: 'priest' }, h = P.SCREENS.box(k, d); ok(HAN.test(h) && !latin(h).filter(w => w !== 'JavaScript').length, `the window "${k}": ${latin(h)}`); }
});
job('names nobody may take', ok => {
  const room = new Room({ now: () => 1e12, rnd: n => 0, token: (k => () => String(++k).padStart(8, '0') + 'abcdefghijklmnopqrst')(0), conns: () => [c], seen: () => 1e12, send: (_, x) => said.push(JSON.parse(x)), drop() {}, save() {}, line() {}, lines: () => [], clear() {}, wipe() {}, wake() {} }), said = [], c = { me: null, ok: false, ip: '1', keep() {} }, tell = o => { c.times = []; said.length = 0; room.message(c, json(o)); return (said.find(m => m.t === 'no') || {}).why; };
  tell({ t: 'hello', v: 2 }); for (const name of [...Object.values(roles.ROLES).map(r => r.zh.name), '你', '无人', '扫罗', '撒 母 耳', 'Samuel', 'Nobody']) ok(tell({ t: 'enter', name }) === 'role', `${name} is allowed`); ok(tell({ t: 'enter', name: '小明' }) === undefined, 'an ordinary name');
  tell({ t: 'say', line: { k: 'bot.hurry' }, text: '' }); ok(!said.some(m => m.t === 'chat'), 'a phone can send a code');
});
console.log(failed ? `${failed} groups FAILED` : 'All groups passed'); process.exitCode = failed ? 1 : 0;
