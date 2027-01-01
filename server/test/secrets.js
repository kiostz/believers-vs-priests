/* Believers vs Priests: does any phone learn a secret?      node test/secrets.js [first number for chance]
 * Part 1 plays random games with the rules alone. At random moments it copies the game, changes one hidden fact in the copy,
 *        and compares what every player sees who may not know this fact (design, section 7.8). It must be exactly equal.
 * Part 2 plays random games through the room with invented connections, and looks at who gets a message because of whom (section 9.5).
 * Part 3 sends nonsense, and tries to act for others, twice, too late, asleep, and without the key.
 * Every kind of fault is printed once, with an example. The exit code is 1 if there is any. */
import assert from 'node:assert';
import { SPECIAL, NOBODY, suggest, deal, act, over, awake, side, seatOf, targets, strikes } from '../src/rules.js';
import { view } from '../src/views.js';
import { Room, ROOM } from '../src/room.js';
import words from '../../assets/words.js';
import roles from '../../assets/roles.js';

let seed = Number(process.argv[2]) || 7;
const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const any = a => a[rnd(a.length)], json = JSON.stringify, copy = structuredClone, chance = p => rnd(100) < p, START = Date.now();
const NAMES = ['Zoe', 'Ben', 'Yara', 'Cem', 'Xaver', 'Dora', 'Wim', 'Eli', 'Vera', 'Finn', 'Uma', 'Gus', 'Tess', 'Hugo', 'Sven', 'Ida', 'Rosa', 'Jon', 'Quin', 'Kim', 'Pia', 'Leo', 'Olga', 'Max', 'Nils', 'Ada', 'Moe'];
const faults = new Map(), counted = {}, note = k => { counted[k] = (counted[k] || 0) + 1; };
const fault = (kind, example) => { const f = faults.get(kind); if (f) f.n++; else faults.set(kind, { n: 1, example }); };
const differ = (a, b) => { let k = 0; while (a[k] === b[k]) k++; return `...${a.slice(Math.max(0, k - 50), k + 60)}...  or  ...${b.slice(Math.max(0, k - 50), k + 60)}...`; };
const NIGHT = ['night', 'late', 'event', 'answer'], SECRET = [...NIGHT, 'news', 'samson'];

/* ---------- part 1: the views ---------- */
const sees = (g, i) => json(view(g, i, { code: 'code of ' + i }));
const compare = (kind, g, h, may) => { note(kind); g.seats.forEach((p, i) => { if (may.includes(i)) return; const a = sees(g, i), b = sees(h, i); if (a !== b) fault(`"${kind}" is seen by ${p.role} in step ${g.step}`, differ(a, b)); }); };
const seats = g => g.seats.map((p, k) => k), mover = (g, h) => (strikes(g) !== strikes(h) || g.night.hit !== h.night.hit) && g.step === 'late' ? [seatOf(g, 'jesus')] : [];
/* Each change gives [the other game, who may see the difference], or nothing if it does not fit now. */
const CHANGES = {
  'two of the same side swap cards': g => {
    const a = any(seats(g)), all = seats(g).filter(k => k !== a && side(g, k) === side(g, a) && g.seats[k].role !== g.seats[a].role && g.seats[k].up === g.seats[a].up); if (!all.length) return null;
    const b = any(all), h = copy(g), S = seatOf(g, 'samuel'), may = [a, b]; h.seats[a].role = g.seats[b].role; h.seats[b].role = g.seats[a].role;
    if (S === a || S === b) { if (g.medium) may.push(g.mediumSeat); if (g.step === 'night' && g.medium) may.push(...g.night.pack); if (g.step === 'answer') may.push(g.night.vision); }
    return [h, may];
  },
  'whom Peter guards': g => { if (!NIGHT.includes(g.step)) return null; const h = copy(g); h.night.guard = chance(30) ? null : any(seats(g)); return [h, [seatOf(g, 'peter'), ...mover(g, h)]]; },
  'whom Peter guarded last night': g => { const h = copy(g); h.guarded = any(seats(g)); return [h, [seatOf(g, 'peter')]]; },
  'whom Samuel checks': g => { if (!NIGHT.includes(g.step)) return null; const h = copy(g); h.night.check = g.night.check && chance(30) ? null : { target: any(seats(g)), result: any(['red', 'blue']) }; return [h, [seatOf(g, 'samuel')]]; },
  'who is accused': g => { const h = copy(g); h.accused = seats(g).filter(() => chance(40)); return [h, []]; },
  'who uses a skill tonight': g => { if (g.step !== 'late') return null; const h = copy(g), r = any(SPECIAL); h.night.use[r] = g.night.use[r] == null ? chance(50) : null; return [h, [seatOf(g, r)]]; },
  'which skills are still to come': g => { if (g.step !== 'event' && g.step !== 'answer') return null; const h = copy(g); h.night.queue = SPECIAL.filter(() => chance(50)); return [h, []]; },
  'the answer inside an event': g => { if (g.step !== 'event') return null; const h = copy(g); h.night.ev.result = g.night.ev.result ? null : any(['yes', 'no', 'show']); h.night.ev.target = any(seats(g)); return [h, [g.night.ev.who]]; },
  'the answer of Jesus': g => { if (!['late', 'event', 'answer'].includes(g.step)) return null; const h = copy(g); h.night.save = any([true, false, null].filter(x => x !== g.night.save)); return [h, [seatOf(g, 'jesus')]]; },
  'who is attacked': g => { if (!['late', 'event', 'answer'].includes(g.step)) return null; const h = copy(g); h.night.hit = any([null, ...awake(g)]); return [h, mover(g, h)]; },
  'the stones and who has locked': g => { if (g.step !== 'night' || !g.night.pack.length) return null; const h = copy(g), N = h.night; N.stones = {}; N.marks = {}; for (const k of N.pack) { const t = any(awake(g)); N.stones[k] = t; N.marks[t] = { n: 1, at: k }; } N.locked = N.pack.filter(() => chance(50)); return [h, N.pack]; },
  'whether Nicodemus is converted': g => { const C = seatOf(g, 'nicodemus'); if (C < 0 || g.step === 'news') return null; const h = copy(g); h.converted = g.converted ? 0 : g.round; return [h, [C]]; },
  'who is the Medium': g => { const all = seats(g).filter(k => g.seats[k].role === 'priest'); if (!g.medium || !all.length) return null; const h = copy(g), b = any(all); h.seats[g.mediumSeat].role = 'priest'; h.seats[b].role = 'medium'; h.mediumSeat = b; return [h, [b, g.mediumSeat, seatOf(g, 'saul')]]; },
  'what Samuel was told': g => { if (seatOf(g, 'samuel') < 0) return null; const h = copy(g); h.looks = Object.fromEntries(seats(g).filter(() => chance(40)).map(k => [k, any(['red', 'blue'])])); return [h, [seatOf(g, 'samuel')]]; },
  'the list of Jesus': g => { if (!g.list || seatOf(g, 'jesus') < 0) return null; const h = copy(g); h.list = seats(g).filter(() => chance(30)); return [h, [seatOf(g, 'jesus')]]; },
  'whether the kiss has hit': g => { const J = seatOf(g, 'jesus'); if (J < 0 || g.step === 'news') return null; const h = copy(g); h.cross = g.cross === g.round ? 0 : g.round; return [h, g.step === 'talk' || g.step === 'vote' ? [J] : []]; },
  'when Jesus rises': g => { const J = seatOf(g, 'jesus'); if (J < 0 || g.seats[J].up || g.step === 'news') return null; const h = copy(g); h.due = g.due ? 0 : g.round + 2; return [h, [J]]; },
  'whom Jesus wants to wake': g => { if (!NIGHT.includes(g.step)) return null; const h = copy(g); h.night.wake = any(seats(g)); return [h, [seatOf(g, 'jesus')]]; },
  'whether Stephen protects this night': g => { if (!g.night) return null; const h = copy(g); h.shield = g.shield === g.round ? 0 : g.round; return [h, mover(g, h)]; },
  'whom Samson takes along': g => { if (g.step !== 'samson') return null; const h = copy(g); h.pillar = g.pillar == null ? any(awake(g)) : null; return [h, [g.falling]]; },
  'how somebody votes': g => { if (g.step !== 'vote') return null; const h = copy(g), k = any(awake(g)); h.vote.on[k] = any([NOBODY, ...awake(g)]); return [h, [k]]; },
  'who is ready': g => { const a = g.ready.length ? any(g.ready) : null, rest = seats(g).filter(k => !g.ready.includes(k)); if (a == null || !rest.length) return null; const h = copy(g), b = any(rest); h.ready = g.ready.map(k => (k === a ? b : k)); return [h, [a, b]]; },
  'what others have written down': g => { const h = copy(g), k = any(seats(g)); h.seats[k].notes.push({ k: 'note.kissed', round: 99 }); return [h, [k]]; },
  'who has closed a picture': g => { if (!NIGHT.includes(g.step)) return null; const h = copy(g), k = any(seats(g)); h.night.shut.push(k, g.n + ':' + k); return [h, [k]]; },
};
const ENGLISH = Object.fromEntries(Object.entries(roles.ROLES).map(([k, r]) => [r.zh.name, k])), ROLE = new RegExp([...Object.keys(roles.ROLES), ...Object.keys(ENGLISH)].join('|'), 'gi');
/* What a phone makes of the codes in a view: the codes, their values and the sentences are all searched, in both languages. */
const spoken = x => (!x || typeof x !== 'object' ? '' : (typeof x.k === 'string' ? words.LANGS.map(l => words.say(x, l)).join(' ') + ' ' : '') + Object.values(x).map(spoken).join(' '));
/* Read every view as text: which words are in it that this player may not read? */
const read = (g, i) => {
  if (g.step === 'end') return; note('views read as text'); const [s, d] = view(g, i, { code: 'code of ' + i }), r = g.seats[i].role, pack = g.step === 'night' && g.night.pack.includes(i), vision = NIGHT.includes(g.step) && g.night.vision === i, eyes = r === 'jesus' && g.step === 'night' && g.round === 3;
  const { counts, role, notes, event, act: what, passage, verse, skill, samson, note: hint, ...rest } = d, acts = (NIGHT.includes(g.step) && g.night.ev && g.night.ev.who === i) || (r === 'samuel' && g.step === 'night'), shown = acts ? rest : { ...rest, hint }, text = json(shown) + ' ' + spoken(shown), at = `${r} in step ${g.step} (${s})`;
  if (role !== r) fault('a wrong card', at); if (json(notes) !== json(g.seats[i].notes)) fault('notes that are not on the own card (or missing ones)', at); if (json(counts) !== json(g.counts)) fault('the numbers of the roles change', at);
  if (event && event !== g.night.ev.role) fault('a wrong event', at); if (skill && skill !== r) fault('a skill of somebody else is asked for', at); if (samson && g.step !== 'samson' && g.step !== 'news') fault('Samson is named', at);
  for (const [w] of text.matchAll(ROLE)) {
    const x = ENGLISH[w] || w.toLowerCase(), ok = x === r || (x === 'samson' && g.step === 'news') || (x === 'priest' && pack) || (x === 'samuel' && (vision || r === 'medium')) || (x === 'medium' && (vision || r === 'saul')) || (r === 'judas' && pack);
    if (!ok) fault(`the word ${x} is on the phone of ${at}`, text.slice(0, 300));
  }
  if (/"(camp|tag)":/.test(text) && !pack && !eyes && !vision) fault(`sides are marked on the phone of ${at}`, text.slice(0, 300));
  if (d.known && (!g.seats[i].up || !['talk', 'vote'].includes(g.step) || !['jesus', 'samuel', 'saul', 'medium'].includes(r))) fault(`marks on the phone of ${at}`, json(d.known));
  g.seats.forEach((q, k) => { if (k === i) return; if (text.includes('code of ' + k + '"')) fault('a seat code of somebody else', at); for (const t of q.notes) if (!g.seats[i].notes.some(x => json(x) === json(t)) && json(d).includes(json(t))) fault(`notes of somebody else on the phone of ${at}`, json(t)); });
  for (const key of ['risen', 'fallen']) if (d[key] && d[key].length > 1) { note(key + ' with two names'); const a = d[key].map(p => p.name); if (json(a) !== json([...a].sort())) fault(`"${key}": the names are not in alphabetical order, Jesus always comes first`, `step ${g.step}, day ${g.round}: ${a.join(', ')}; Jesus is ${g.seats[seatOf(g, 'jesus')].name}`); }
};
/* An event goes on in two ways: nobody but the one who acts may see a difference before the talk (Jesus: before the talk; the new Medium at once). */
const twins = g => {
  if (g.step !== 'event' || g.night.ev.result) return; const e = g.night.ev, all = targets(g, e.who, e.role), hits = all.filter(k => (e.role === 'saul' ? 'priest' : 'jesus') === g.seats[k].role), x = hits.length ? any(hits) : any(all), y = any(all.filter(k => k !== x)); if (x == null || y == null) return;
  const a = copy(g), b = copy(g); assert(act(a, e.who, { do: 'act', seat: x }) && act(b, e.who, { do: 'act', seat: y })); const may = [e.who, ...(e.role === 'saul' ? [x, y] : [])];
  compare(`whom ${e.role} chooses in the event`, a, b, may); over(a); over(b); compare(`whom ${e.role} chose, during the answer`, a, b, may);
  if (e.role === 'judas' || e.role === 'caiaphas') for (let k = 0; k < 9 && a.step !== 'talk' && a.step !== 'end' && a.step === b.step; k++) { over(a); over(b); if (a.step !== 'talk' && a.step !== 'end') compare(`whom ${e.role} chose, until the talk`, a, b, may); }
};
/* Something this player might do now; mostly allowed, and often what makes a game interesting. */
const wish = (g, i) => {
  const r = g.seats[i].role, N = g.night, J = seatOf(g, 'jesus'), at = (a, best) => { const t = targets(g, i, a); return best != null && t.includes(best) && chance(45) ? best : t.length ? any(t) : 0; };
  switch (g.step) {
    case 'cards': return { do: 'ready' };
    case 'night': if (N.pack.includes(i)) return chance(70) ? { do: 'pick', seat: at('attack') } : { do: 'attack' }; if (chance(25)) return { do: 'sleep' }; return { do: 'act', seat: at(r === 'jesus' ? 'wake' : r === 'peter' ? 'peter' : 'samuel') };
    case 'late': return { do: r === 'jesus' ? any(['save', 'save', 'sleep']) : any(['use', 'use', 'keep']) };
    case 'event': return chance(80) ? { do: 'act', seat: at(N.ev.role, N.ev.role === 'saul' ? seats(g).find(k => g.seats[k].role === 'priest') : J) } : { do: 'sleep' };
    case 'answer': return { do: 'sleep' };
    case 'samson': return { do: 'act', seat: at('samson') };
    case 'talk': return { do: 'vote' };
    case 'vote': return chance(60) ? { do: 'pick', seat: chance(55) ? NOBODY : at('vote') } : { do: 'done' };
    default: return { do: 'ready' };
  }
};
const FINAL = ['act', 'attack', 'save', 'use', 'keep', 'done', 'vote', 'ready'], DOS = ['ready', 'pick', 'attack', 'act', 'save', 'sleep', 'use', 'keep', 'vote', 'done', 'stop', 'toString', '__proto__', undefined];
const ODD = [undefined, null, true, '', '1', '__proto__', 'constructor', -2, -1e9, 1.5, 1e308, 2 ** 53, [], [1], [[2]], {}, { length: 3 }, { toString: 1, valueOf: 1 }, 'x'.repeat(400)];
/* Things that must not work: asleep, twice, on odd or wrong targets. */
const forbidden = g => {
  for (const i of seats(g)) {
    const p = g.seats[i], N = g.night, may = !p.up && ((g.step === 'night' && p.role === 'jesus' && g.due === g.round) || (g.step === 'samson' && g.falling === i));
    if (!p.up && !may && g.step !== 'cards' && g.step !== 'end') for (const d of DOS) { const h = copy(g); note('acting while asleep'); if (act(h, i, { do: d, seat: any(awake(g)) })) fault(`somebody asleep can act: ${p.role}, "${d}" in step ${g.step}`, json(p)); }
    for (const seat of ODD) for (const d of ['act', 'pick']) { if (d === 'pick' && seat === null) continue; const h = copy(g); note('odd targets'); try { if (act(h, i, { do: d, seat })) fault(`an odd target is taken: ${p.role}, "${d}" in step ${g.step}`, String(json(seat))); } catch (e) { fault(`the rules throw an error on an odd target in step ${g.step}`, e.message); } }
    if (N && g.step === 'night') for (const k of seats(g)) if (!g.seats[k].up || k === i) { const h = copy(g); if (p.role !== 'jesus' && act(h, i, { do: 'act', seat: k })) fault(`a forbidden target is taken: ${p.role}`, `seat ${k}`); const f = copy(g); if (act(f, i, { do: 'pick', seat: k })) fault(`a stone on a forbidden target: ${p.role}`, `seat ${k}`); }
  }
};
const look = g => {
  if (g.step === 'end') return; seats(g).forEach(i => read(g, i)); twins(g);
  for (const k in CHANGES) { const c = CHANGES[k](g); if (c) compare(k, g, c[0], c[1]); }
};
for (let round = 0; Date.now() - START < 13000 && (round < 4 || Date.now() - START < 9000); round++) for (let n = 6; n <= 27; n++) {
  const g = deal(NAMES.slice(0, n).map((name, k) => ({ name, look: k })), suggest(n), rnd, 5); note('games with the rules alone');
  for (let steps = 0; g.step !== 'end' && steps < 400; steps++) {
    if (chance(60)) look(g); if (chance(4)) forbidden(g); const now = g.n;
    for (let k = 0, most = g.step === 'vote' ? n * 2 : n + 4; k < most && g.n === now; k++) {
      const i = k < n ? k : rnd(n), a = wish(g, i); if (!act(g, i, a)) continue;
      if (g.n === now && FINAL.includes(a.do) && !(a.do === 'act' && g.night && g.seats[i].role === 'samuel' && a.do === 'sleep')) { const h = copy(g); note('acting twice'); if (act(h, i, { ...a, seat: a.seat == null ? undefined : any(seats(g)) })) fault(`the same thing works twice: ${g.seats[i].role}, "${a.do}" in step ${g.step}`, json(a)); }
      if (chance(12)) look(g);
    }
    if (chance(35)) look(g); if (g.n === now) over(g);
  }
  if (Date.now() - START > 13000) break;
}

/* ---------- part 2: the room ---------- */
/* The last one who acts at night makes the clock shorter for everybody. That message may change nothing else. */
const clock = x => { const [was, is] = [x.was, x.is].map(t => t && JSON.parse(t)); if (!was || !is || !(is.ends < was.ends)) return false; note('shorter clocks'); return json({ ...was, ends: 0, now: 0 }) === json({ ...is, ends: 0, now: 0 }); };
const table = n => {
  const w = { now: 1e9, alarm: null, all: [], kept: new Map(), sent: 0 };
  const io = {
    now: () => w.now, rnd, token: () => Array.from({ length: 48 }, () => 'abcdef0123456789'[rnd(16)]).join(''), conns: () => w.all.filter(c => c.open), seen: c => (c.quiet ? c.at : w.now),
    send: (c, text) => { const m = JSON.parse(text), g = w.room.S.game; c.got.push(text); if (m.t === 'view') { c.was = c.is; c.is = text; } if (m.t === 'whisper') { note('whispers delivered'); const k = g ? g.ids.indexOf(c.me) : -1; if (!g || g.step !== 'night' || !g.night.pack.includes(k)) fault('a whisper reaches somebody who is not an attacker', `${g && g.seats[k] ? g.seats[k].role : 'at the door'} in step ${g && g.step}: ${text}`); if (g && m.lines.some(l => l.r !== g.round)) fault('whispers of an earlier night are sent', text); } },
    drop: c => { c.open = false; }, save: t => { w.saved = t; }, line: (id, t) => w.kept.set(id, t), lines: () => [...w.kept.keys()].sort().map(k => w.kept.get(k)), clear: () => w.kept.clear(), wipe: () => w.kept.clear(), wake: ms => { w.alarm = ms; },
  };
  w.room = new Room(io); w.open = (ip = '1') => { const c = { me: null, ok: false, ip, open: true, got: [], keep() {}, at: w.now }; w.all.push(c); return c; };
  w.say = (c, o) => { try { w.room.message(c, typeof o === 'string' ? o : json(o)); return true; } catch (e) { fault(`the server throws an error (${e.message})`, typeof o === 'string' ? o : json(o)); return false; } };
  w.token = c => { const t = c.got.map(x => JSON.parse(x)).filter(m => m.t === 'you').pop(); return t && t.token; };
  w.pass = ms => { w.now += ms; if (w.alarm != null && w.now >= w.alarm) w.room.tick(); };
  w.players = Array.from({ length: n }, (_, k) => { const c = w.open(); w.say(c, { t: 'hello', v: 2 }); w.say(c, { t: 'enter', name: NAMES[k], look: k }); c.token = w.token(c); return c; });
  w.door = w.open('2'); w.say(w.door, { t: 'hello', v: 2 }); // somebody who only stands at the door
  w.start = () => { const key = w.players.find(c => c.me === w.room.S.key); w.say(key, { t: 'do', do: 'start' }); for (const c of w.players) w.say(c, { t: 'do', do: 'here' }); assert(w.room.S.game, 'the game has not started'); };
  w.seat = c => (w.room.S.game ? w.room.S.game.ids.indexOf(c.me) : -1);
  w.back = c => { c.open = false; w.room.closed(c); const d = w.open(); d.token = c.token; w.say(d, { t: 'hello', v: 2, token: c.token }); w.players[w.players.indexOf(c)] = d; return d; };
  /* Which other connections get something because of this? */
  w.because = fn => { const was = w.all.map(c => c.got.length); fn(); return w.all.filter((c, k) => c.got.length > (was[k] ?? 0)); };
  /* No token and no seat code of somebody else in anything that was ever sent. */
  w.check = () => { const S = w.room.S, g = S.game; if (w.door.got.some(t => NAMES.some(x => t.includes(`"${x}"`)) || t.includes('"notes"'))) fault('somebody at the door reads names', w.door.got.at(-1)); for (const c of w.all) { const own = c.token, k = w.seat(c); for (const t of c.got) { note('messages read'); for (const m of S.list) if (m.token !== own && t.includes(m.token)) fault('a secret token of somebody else is sent', t.slice(0, 200)); if (g && k >= 0) g.codes.forEach((x, j) => { if (j !== k && t.includes(x)) fault('a seat code of somebody else is sent', t.slice(0, 200)); }); if (g && g.step !== 'end' && t.includes('"codes"')) fault('all codes are sent', ''); } c.got = c.got.slice(0, 0); } };
  return w;
};
const ask = (g, i) => { const a = wish(g, i); return a.do === 'pick' ? { t: 'pick', n: g.n, seat: a.seat } : { t: 'do', n: g.n, do: a.do, seat: a.seat }; };
for (const n of [6, 9, 11, 13, 15, 18, 22, 27]) for (let turn = 0; turn < 3 && Date.now() - START < 20000; turn++) {
  const w = table(n), S = () => w.room.S; w.start(); note('games through the room');
  for (let steps = 0; S().game && steps < 160; steps++) {
    const g = S().game, now = g.n;
    for (const k of seats(g).sort(() => rnd(3) - 1)) {
      if (!S().game || g.n !== now) break; w.pass(300); if (!S().game || g.n !== now) break; // the clock moves on by itself
      let c = w.players.find(x => w.seat(x) === k); const step = g.step, pack = step === 'night' ? [...g.night.pack] : [], medium = g.medium, role = g.seats[k].role;
      if (chance(8)) { // the connection goes and comes back
        const got = w.because(() => { c = w.back(c); }).filter(x => x !== c); note('coming back'); if (SECRET.includes(step) && got.length) fault(`others get a message when a connection comes back in step ${step}`, got[0].got.at(-1).slice(0, 300)); continue;
      }
      const o = chance(12) ? { t: 'say', n: g.n, text: 'Hello ' + k } : ask(g, k), got = w.because(() => w.say(c, o)).filter(x => x !== c); if (!SECRET.includes(step) || !S().game || g.n !== now) continue;
      note('actions at night through the room');
      for (const x of got) { const j = w.seat(x); if ((pack.includes(k) && pack.includes(j)) || (!medium && g.medium && j === g.mediumSeat) || clock(x)) continue; fault(`the phone of ${g.seats[j] ? g.seats[j].role : 'somebody at the door'} gets a message when ${role} acts in step ${step}`, `${json(o)} -> ${x.got.at(-1).slice(0, 420)}`); }
    }
    if (S().game && g.n === now && g.ends) w.pass(Math.max(0, g.ends - w.now)); if (chance(20)) w.check();
  }
  w.check();
}
/* "Stop this game" at night: does its number tell that somebody has lost the connection, or is back? */
{
  const w = table(9), g = () => w.room.S.game, stopOf = t => (t.match(/"stop":(\[[^\]]*\]|null)/) || [''])[0], until = step => { for (let k = 0; k < 40 && g().step !== step; k++) w.pass(Math.max(0, g().ends - w.now)); assert.equal(g().step, step); };
  w.start(); until('vote'); const far = w.players[8], near = w.players[1]; far.open = false; w.room.closed(far); until('night'); w.say(w.players[0], { t: 'do', do: 'stop' }); const before = stopOf(near.got.at(-1));
  until('late'); w.now = g().ends - 10; const idle = w.because(() => w.say(w.players[2], { t: 'do', do: 'nothing', n: -1 })).filter(c => c !== w.players[2]);
  if (idle.length) fault('at night every phone is told that a connection has been lost for 2 minutes, by the number behind "want to stop" (and only when somebody else acts)', `${before} then ${stopOf(near.got.at(-1))} in step ${g().step}, sent to ${idle.length} phones`);
  const back = w.because(() => { const d = w.open(); w.say(d, { t: 'hello', v: 2, token: far.token }); }).filter(c => w.players.includes(c)); if (back.length) fault('at night every phone gets a message at the moment when a lost connection comes back, by the number behind "want to stop"', `${stopOf(near.got.at(-1))} in step ${g().step}, sent to ${back.length} phones`);
}
/* Too late: the time of the step is up, but the clock has not told the room yet. */
{
  const w = table(11), g = () => w.room.S.game; w.start(); w.pass(g().ends - w.now); assert.equal(g().step, 'night'); const n = g().n, night = g().night; w.now = g().ends + 5;
  for (const c of w.players) for (const o of [{ t: 'do', do: 'act', seat: 1, n }, { t: 'pick', seat: 2, n }, { t: 'say', text: 'late', n }]) w.say(c, o);
  if (night.guard != null || night.check || Object.keys(night.stones).length || w.kept.size) fault('something counts although the time was up', json(night));
}

/* ---------- part 3: nonsense and cheating ---------- */
{
  const w = table(9), S = w.room.S, T = ['hello', 'enter', 'back', 'mix', 'suggest', 'minutes', 'pace', 'say', 'pick', 'do', 'alive', '__proto__', 'constructor', undefined, 5, {}, []], F = ['v', 'token', 'name', 'look', 'code', 'counts', 'minutes', 'what', 'seconds', 'n', 'text', 'seat', 'do'], DO = ['addbot', 'kick', 'start', 'here', 'without', 'wait', 'ask', 'hold', 'give', 'replay', 'stop', 'ready', ...DOS];
  const one = c => { const o = { t: any(T) }; for (const f of F) if (chance(55)) o[f] = any(ODD); if (o.t === 'do' && chance(80)) o.do = any(DO.filter(d => d !== 'start' && d !== 'stop')); if (w.room.S.game && chance(60)) o.n = w.room.S.game.n; if (o.t === 'hello') delete o.token; return o; };
  // without the key
  const poor = w.players[3]; for (const d of ['start', 'without', 'wait', 'hold', 'give', 'addbot', 'kick']) { const was = json([S.key, S.roll, S.game, S.list.length]); w.say(poor, { t: 'do', do: d, seat: 3 }); if (json([S.key, S.roll, S.game, S.list.length]) !== was) fault(`"${d}" works without the key`, ''); }
  for (const o of [{ t: 'mix', counts: { priest: 5 } }, { t: 'minutes', minutes: 9 }, { t: 'pace', what: 'choose', seconds: 60 }, { t: 'suggest' }]) { const was = json([S.mix, S.minutes, S.pace]); w.say(poor, o); if (json([S.mix, S.minutes, S.pace]) !== was) fault(`"${o.t}" works without the key`, ''); }
  // raw texts, from somebody who has only just connected and from a player
  const raw = ['', '{', 'null', '1', '"x"', '[]', '[[]]', '{}', '{"t":null}', '{"__proto__":{"t":"hello","v":2}}', '{"t":"hello","v":{"toString":1,"valueOf":1}}', '{"t":"hello","v":[1]}', '{"t":"hello","v":2,"token":{"a":1}}', '{"t":"hello","v":2,"token":"__proto__"}', '{"t":"enter","name":{"toString":1,"valueOf":1}}', '{"t":"enter","name":[["a"]]}', '{"t":"back","code":{"toString":1,"valueOf":1}}', '{"t":"back","code":""}', '{"t":"do","do":"give","seat":{"toString":1,"valueOf":1}}', '{"t":"do","do":"give","seat":"__proto__"}', '{"t":"do","do":{"toString":1}}', '{"t":"mix","counts":[1,2]}', '{"t":"mix","counts":{"__proto__":{"priest":3},"priest":1e99}}', '{"t":"minutes","minutes":1e99}', '['.repeat(2000), `{"t":"enter","name":${'['.repeat(900)}${']'.repeat(900)}}`];
  for (const text of raw) { const c = w.open(); w.say(c, text); w.say(c, { t: 'hello', v: 2 }); w.say(c, text); c.open = false; w.room.closed(c); w.now += 20000; w.say(w.players[4], text); }
  if (S.list.length !== 9) for (const m of [...S.list]) if (!NAMES.includes(m.name)) S.list.splice(S.list.indexOf(m), 1);
  w.players = w.players.map(c => (c.open && c.me && c.ok ? c : (() => { const d = w.open(); d.token = c.token; w.say(d, { t: 'hello', v: 2, token: c.token }); return d; })()));
  w.start(); const g = w.room.S.game;
  for (let k = 0; k < 6000 && w.room.S.game && Date.now() - START < 25000; k++) {
    if (k % 40 === 0) w.pass(g.ends ? Math.max(0, g.ends - w.now) : 0); if (!w.room.S.game) break; w.now += 40; const c = any(w.players); if (!c.open || !c.me) continue;
    const o = one(c), old = chance(30); if (old) { o.n = any([g.n - 1, g.n + 1, String(g.n), [g.n], null]); o.t = any(['pick', 'do', 'say']); if (o.do === 'stop') o.do = 'act'; if (chance(60)) o.seat = rnd(9); }
    const was = old ? json(w.room.S) : '', n = g.n; note('odd messages'); w.say(c, o); if (old && w.room.S.game && g.n === n && json(w.room.S) !== was) fault('a message with a wrong step number has an effect', json(o));
    if (!c.open) { const d = w.open(); d.token = c.token; w.say(d, { t: 'hello', v: 2, token: c.token }); w.players[w.players.indexOf(c)] = d; }
    else if (!c.me) w.say(c, { t: 'hello', v: 2, token: c.token });
  }
}
/* Somebody whose connection the server closes, or who says hello again without a token, must count as away, or stays in the room for ever. */
{
  const w = table(7), flood = w.players[2], again = w.players[4], who = [flood.me, again.me]; for (let k = 0; k < 200 && flood.open; k++) w.say(flood, { t: 'nothing' }); w.say(again, { t: 'hello', v: 2 });
  again.open = false; w.room.closed(again); for (let k = 0; k < 30; k++) w.pass(60000); const left = w.room.S.list.filter(m => who.includes(m.id)).length;
  if (flood.open) fault('200 messages at once are not punished', ''); else if (w.room.S.list.some(m => m.id === who[0])) fault('whoever is thrown out for too many messages stays in the list for ever (the room is never told that this connection is gone)', `${left} ghost(s) in the list after 30 minutes`); if (w.room.S.list.some(m => m.id === who[1])) fault('whoever says hello twice stays in the list for ever', '');
}

console.log(Object.entries(counted).map(([k, n]) => `${String(n).padStart(8)}  ${k}`).join('\n')); console.log(`${((Date.now() - START) / 1000).toFixed(1)} seconds`);
for (const [k, f] of faults) console.log(`\nFAULT (${f.n} times): ${k}\n   ${f.example}`);
for (const k of Object.keys(CHANGES)) assert(counted[k] > 20, `too few tries: ${k}`); assert(counted['risen with two names'] > 0, 'nobody ever rose');
console.log(faults.size ? `\n${faults.size} kinds of faults` : '\nNo phone learns a secret.'); process.exitCode = faults.size ? 1 : 0;
