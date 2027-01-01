/* Setting players' cards, and the spectator (docs/specs/2026-12-30-set-cards-design.md, section 10).
 *   node server/test/cards.js */
import words from '../../assets/words.js';
import { Room, ROOM } from '../src/room.js';
import { deal, suggest, DECK, awake } from '../src/rules.js';

const MIN = 60000, json = JSON.stringify; let failed = 0;
const chance = seed => n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const job = (title, fn) => { const wrong = []; let n = 0; try { fn((yes, what) => { n++; if (!yes) wrong.push(what); return !!yes; }); } catch (e) { wrong.push(String(e.stack).split('\n').slice(0, 3).join(' ')); } if (wrong.length) failed++; console.log(`${wrong.length ? 'FAILED' : 'ok    '} ${title} (${n - wrong.length} of ${n})${[...new Set(wrong)].map(w => '\n         - ' + w).join('')}`); };
const NAMES = ['Ann', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gus', 'Hugo', 'Ida', 'Jon', 'Kim', 'Leo'];

/* A room with a clock of its own. Everything a phone receives is kept with its time. */
const bench = (n, seed = 1) => {
  const b = { t: 1.8e12, conns: [], at: null, state: '', kept: new Map(), rnd: chance(seed) }; let serial = 0;
  const io = {
    now: () => b.t, rnd: k => b.rnd(k), token: () => String(++serial).padStart(12, '0') + 'token', conns: () => [...b.conns], seen: () => b.t, drop: c => { b.conns = b.conns.filter(x => x !== c); },
    send: (c, s) => { const m = JSON.parse(s); c.got.push([b.t, s]); if (m.t === 'view') c.v = m; if (m.t === 'you') c.token = m.token; if (m.t === 'whisper' || m.t === 'chat') c[m.t] = m.all ? m.lines : [...(c[m.t] || []), ...m.lines]; },
    save: s => { b.state = s; }, line: (id, s) => { b.kept.set(id, s); }, lines: () => [...b.kept.keys()].sort().map(k => b.kept.get(k)), clear: () => b.kept.clear(), wipe: () => b.kept.clear(), wake: ms => { b.at = ms; },
  };
  b.room = new Room(io);
  b.dial = (name, token) => { const c = { me: null, ok: false, ip: '1', got: [], keep() {}, name, token }; c.tell = o => b.room.message(c, json(o)); c.do = (what, more) => c.tell({ t: 'do', do: what, n: c.v.n, ...more }); b.conns.push(c); c.tell({ t: 'hello', v: 2, token }); if (!token) c.tell({ t: 'enter', name, look: 1 }); return c; };
  b.hang = c => { b.conns = b.conns.filter(x => x !== c); b.room.closed(c); };
  b.pass = ms => { const end = b.t + ms; let r = 0; while (b.at && b.at <= end) { if (r++ > 20000) throw new Error('the clock never comes to rest'); b.t = Math.max(b.t, b.at); b.at = null; b.room.tick(); } b.t = end; };
  b.until = (fn, ms = 900 * MIN) => { const end = b.t + ms; while (!fn() && b.t < end) b.pass(b.at ? Math.max(1, b.at - b.t) : 1000); return !!fn(); };
  b.list = NAMES.slice(0, n).map(x => b.dial(x)); b.key = b.list[0];
  b.set = (name, role, by = b.key) => by.do('set', { seat: b.S.list.findIndex(m => m.name === name), name, role });
  b.mark = name => (b.key.v.d.players.find(p => p.name === name) || {}).set || '';
  b.start = () => { b.key.do('start'); for (const p of b.list) if (p.v.d.box === 'here') p.do('here'); };
  b.role = name => (b.g.seats.find(p => p.name === name) || {}).role;
  Object.defineProperties(b, { S: { get: () => b.room.S }, g: { get: () => b.room.S.game } }); return b;
};

job('the deal: set cards, the whole mix, and even chances for the rest', ok => {
  const rnd = chance(5), n = 9, people = NAMES.slice(0, n).map((name, look) => ({ name, look })), mix = suggest(n), samuel = Array(n).fill(0), DEALS = 20000;
  for (let k = 0; k < DEALS; k++) {
    const g = deal(people, mix, rnd, 5, undefined, [, 'priest', , 'jesus']), have = {}; g.seats.forEach((p, i) => { have[p.role] = (have[p.role] || 0) + 1; if (p.role === 'samuel') samuel[i]++; });
    if (!ok(g.seats[1].role === 'priest' && g.seats[3].role === 'jesus', 'a set card went to somebody else') || !ok(DECK.every(r => (have[r] || 0) === (mix[r] || 0)), 'the mix was not dealt')) return;
  }
  const want = DEALS / (n - 2); samuel.forEach((x, i) => ok(i === 1 || i === 3 ? !x : Math.abs(x - want) < 5 * Math.sqrt(want), `seat ${i} got Samuel ${x} times, expected about ${want.toFixed(0)}`));
  ok(json(deal(people, mix, chance(9)).seats) === json(deal(people, mix, chance(9), 5, undefined, []).seats), 'an empty list changes the deal');
});

job('setting cards in the room', ok => {
  const b = bench(8), plain = b.list.map(c => c.got.length); b.set('Ben', 'priest'); b.set('Cleo', 'samuel');
  ok(b.mark('Ben') === 'priest' && b.mark('Cleo') === 'samuel', 'the key holder sees no marks'); ok(b.list.slice(1).every((c, k) => c.got.length === plain[k + 1]), 'another phone got a message');
  b.set('Dan', 'samuel'); ok(!b.mark('Dan'), 'Samuel was given out twice'); b.set('Dan', 'nathanael'); ok(!b.mark('Dan'), 'a role that is not in the mix');
  b.set('Dan', '__proto__'); b.set('Dan', 7); ok(!b.mark('Dan'), 'nonsense as a role'); b.key.do('set', { seat: 3, name: 'Eva', role: 'peter' }); ok(!b.mark('Dan') && !b.mark('Eva'), 'the name does not match');
  b.set('Dan', 'peter', b.list[1]); ok(!b.S.set.some(x => x.role === 'peter'), 'somebody without the key set a card'); b.list[1].do('watch', { on: true }); ok(!b.S.watch, 'somebody without the key watches');
  b.set('Ben', ''); ok(!b.mark('Ben'), 'back to by chance'); b.set('Ben', 'priest'); b.set('Ann', 'peter'); b.key.do('start'); b.set('Eva', 'samson'); b.key.do('watch', { on: true }); ok(!b.mark('Eva') && !b.S.watch, 'changed during the roll call');
  for (const p of b.list) if (p.v.d.box === 'here') p.do('here'); ok(b.role('Ben') === 'priest' && b.role('Cleo') === 'samuel' && b.role('Ann') === 'peter', 'the set cards were not dealt'); b.set('Eva', 'priest'); ok(!b.S.set.length, 'a card was set during a game');
  b.list.forEach(c => c.do('stop')); ok(!b.g, 'the game was not stopped'); b.key.do('replay'); ok(b.S.set.length === 0 && !b.mark('Ben'), 'set cards outlive the game');
});

job('bots get cards too', ok => { const b = bench(3); for (let k = 0; k < 4; k++) b.key.do('addbot'); const bot = b.S.list[4].name; b.set(bot, 'samuel'); b.start(); ok(b.role(bot) === 'samuel', 'the bot has another card'); });

job('no other phone can tell that cards were set', ok => {
  for (let seed = 1; seed <= 12; seed++) {
    const play = roles => { const b = bench(9, seed); b.pass(3000); if (roles) roles.forEach((r, i) => b.set(NAMES[i], r)); else b.key.do('hold'); b.rnd = chance(seed + 100); return b; };
    const a = play(null); a.start(); const roles = a.g.seats.map(p => p.role), h = play(roles); h.start();
    ok(json(h.g.seats.map(p => p.role)) === json(roles), 'not the same cards'); h.g.codes = [...a.g.codes]; for (const x of [a, h]) x.rnd = chance(seed + 200);
    const from = [a, h].map(x => x.list.map(c => c.got.length));
    for (let i = 1; i < 9; i++) { const cut = c => c.got.filter(([, s]) => !s.includes('"code"')).map(([t, s]) => t + s).join('\n'); ok(cut(a.list[i]) === cut(h.list[i]) && from[0][i] === from[1][i], 'a phone got something else before the cards'); }
    const taps = chance(seed), DO = ['ready', 'act', 'attack', 'sleep', 'use', 'keep', 'save', 'vote', 'done'];
    for (let k = 0; k < 400 && a.g && h.g; k++) { const i = taps(9), seat = taps(9), what = DO[taps(DO.length)], pick = taps(3) === 0, ms = taps(9000); for (const x of [a, h]) { const c = x.list[i]; if (pick) c.tell({ t: 'pick', n: c.v.n, seat }); else c.do(what, { seat }); x.pass(ms); } }
    for (let i = 1; i < 9; i++) { const rest = (x, f) => x.list[i].got.slice(f).map(([t, s]) => t + s.replace(/"code":"\w+"/g, '')).join('\n'); if (!ok(rest(a, from[0][i]) === rest(h, from[1][i]), `phone ${i} got something else in the game`)) return; }
  }
});

job('set cards are cleared when the key moves', ok => {
  const ways = {
    given: b => b.key.do('give', { seat: 1 }), 'asked and answered': b => { b.list[1].do('ask'); b.key.do('gone'); }, 'asked, no answer': b => { b.list[1].do('ask'); b.pass(ROOM.key + 1000); }, 'the holder is off the list': b => { b.hang(b.key); b.pass(ROOM.away + 1000); },
    'given during the roll call': b => { b.key.do('start'); b.key.do('give', { seat: 1 }); },
  };
  for (const [what, go] of Object.entries(ways)) for (const watch of [false, true]) { const b = bench(8); b.set('Cleo', 'priest'); if (watch) b.key.do('watch', { on: true }); go(b); ok(b.S.key === b.S.list.find(m => m.name === 'Ben').id, `${what}: the key did not move`); ok(!b.S.set.length && !b.S.watch, `${what}: something is still set`); ok(!b.list.slice(1).some(c => c.v.d.players.some(p => p.set || p.watch)), `${what}: a mark is left`); }
  const b = bench(8); b.set('Cleo', 'priest'); b.list[1].do('ask'); b.key.do('hold'); ok(b.mark('Cleo') === 'priest', 'cleared although the key stayed');
  const c = bench(8); c.set('Cleo', 'priest'); c.key.do('start'); for (const p of c.list.slice(1)) p.do('here'); ok(c.g && c.role('Cleo') === 'priest', 'the plain start');
  const d = bench(8); d.set('Cleo', 'saul'); d.set('Dan', 'priest'); d.key.do('start'); d.hang(d.key); for (const p of d.list.slice(1, 7)) p.do('here'); d.S.list[0].off = d.t - ROOM.away; d.list[7].do('here'); ok(!d.S.set.length, 'the holder left during the roll call, and the cards stayed');
});

job('the mix changes under the set cards', ok => {
  const b = bench(9); b.set('Ben', 'priest'); b.set('Cleo', 'priest'); b.set('Dan', 'samson'); const c = { ...b.key.v.d.counts, priest: 1, believer: b.key.v.d.counts.believer + 1 }, before = b.list.slice(1).map(x => x.v.d);
  b.key.tell({ t: 'mix', counts: c }); ok(b.mark('Ben') === 'priest' && !b.mark('Cleo') && b.mark('Dan') === 'samson', 'not the priest set last went back'); ok(/no longer fit/.test(words.say(b.key.v.d.note)), 'the key holder is not told'); ok(before.length && b.list.slice(1).every(x => !x.v.d.note), 'others are told');
  b.key.tell({ t: 'mix', counts: { ...c, samson: 0, believer: c.believer + 1 } }); ok(!b.mark('Dan'), 'Samson is out of the mix but still set'); b.set('Dan', 'peter'); ok(!b.key.v.d.note, 'the line stays');
  const d = bench(9); d.set('Cleo', 'jesus'); d.set('Ben', 'samuel'); d.hang(d.list[8]); d.pass(ROOM.away + 1000); ok(!d.mark('Cleo') && d.mark('Ben') === 'samuel', 'with 8 players there is no Jesus');
  const e = bench(9); e.set('Ben', 'samuel'); e.key.do('kick', { seat: 1, name: 'Ben' }); ok(!e.S.set.length && !e.key.v.d.note, 'the card of somebody who left');
});

job('the start without somebody', ok => {
  const go = (role, all = 9) => { const b = bench(all); b.set('Cleo', role); b.key.do('start'); for (const p of b.list.slice(1, -1)) p.do('here'); b.pass(ROOM.roll + 500); ok(b.key.v.d.box === 'missing', 'nobody is missing'); b.key.do('without'); return b; };
  const a = go('jesus'); ok(!a.g && !a.S.roll, 'the game started without Jesus in the mix'); ok(a.mark('Cleo') === 'jesus' && /^Without Ida the set cards do not fit/.test(words.say(a.key.v.d.note)), 'the key holder is not told who and what'); ok(a.list.slice(1).every(c => c.v.s === 'room' && !c.v.d.note && !c.v.d.box), 'the others are not simply back in the room');
  const b = go('samuel'); ok(b.g && b.role('Cleo') === 'samuel', 'cards that fit do not start');
});

job('who counts when somebody watches', ok => {
  const b = bench(6); b.key.do('watch', { on: true }); ok(b.list.every(c => c.v.d.plays === 5 && c.v.d.players[0].watch), 'the others do not see who watches'); b.key.do('start'); ok(!b.S.roll, '5 players and a spectator start a game');
  b.key.do('addbot'); b.start(); ok(b.g && b.g.seats.length === 6 && !b.role('Ann'), 'with one bot more it does not start, or the spectator has a card'); ok(b.key.v.s === 'watch', 'the spectator sees another screen');
  const c = bench(1); for (let k = 0; k < 6; k++) c.key.do('addbot'); c.key.do('watch', { on: true }); c.key.do('start'); ok(!c.S.roll && !c.g, 'a game of nothing but bots'); c.key.do('watch', { on: false }); c.key.do('start'); ok(!!c.g, 'playing along again');
  const d = bench(8); d.set('Ann', 'peter'); d.key.do('watch', { on: true }); ok(!d.S.set.length && d.S.watch, 'the spectator keeps a card'); d.set('Ann', 'peter'); ok(!d.S.watch && d.mark('Ann') === 'peter', 'a card for oneself means playing');
  const e = bench(7); e.key.do('watch', { on: true }); e.key.do('start'); for (const p of e.list.slice(1, 6)) p.do('here'); e.pass(ROOM.roll * 3); ok(!e.g && !e.S.roll, '5 answers and a spectator are enough');
});

job('the spectator: sees everything, does nothing, comes back', ok => {
  const steps = new Set(), ALL = ['cards', 'night', 'late', 'event', 'answer', 'newsfall', 'newssamson', 'newsrise', 'samson', 'talk', 'vote', 'result'];
  for (let seed = 1; seed <= 8 || (seed <= 120 && !ALL.every(s => steps.has(s))); seed++) {
    const b = bench(11, seed); b.key.do('watch', { on: true }); for (let k = 0; k < 6; k++) b.key.do('addbot'); b.start(); if (!ok(b.g, 'no game')) return; let last = 0, me = b.key; const tap = chance(seed), DO = ['ready', 'act', 'attack', 'sleep', 'use', 'keep', 'save', 'vote', 'done'];
    for (let r = 0; b.g && r < 6000; r++) {
      if (b.g.n !== last) {
        last = b.g.n; const g = b.g, d = me.v.d; steps.add(g.step + (g.step === 'news' ? g.news.kind : '')); ok(me.v.s === 'watch' && me.v.n === g.n && me.v.ends === g.ends, `${g.step}: not the watch screen`);
        ok(json(d.players.map(p => p.role)) === json(g.seats.map(p => p.role)) && json(d.players.map(p => !p.out)) === json(g.seats.map(p => p.up)), `${g.step}: a role or a lamp is wrong`); ok(Array.isArray(d.lines) && d.lines.every(x => ['en', 'zh'].every(l => words.say(x, l) && !/undefined|null|NaN|\[object/.test(words.say(x, l)))), `${g.step}: ${json(d.lines)}`);
        const was = json({ ...b.S, list: 0 }); for (const what of [...DO, 'stop', 'start', 'here', 'without', 'addbot']) me.do(what, { seat: tap(16) }); me.tell({ t: 'pick', n: me.v.n, seat: 1 }); me.tell({ t: 'say', n: me.v.n, text: 'I know it' }); me.tell({ t: 'enter', name: 'Zed', look: 3 }); ok(json({ ...b.S, list: 0 }) === was && !b.S.list.some(m => m.name === 'Zed'), `${g.step}: the spectator changed something`);
        const old = json([me.v.s, me.v.d]), talk = json(me.chat), low = json(me.whisper || []); b.hang(me); const c = b.dial('', me.token); ok(b.g.n === last && json([c.v.s, c.v.d]) === old, `${g.step}: coming back shows something else`); if (g.step === 'night') ok(json(c.whisper || []) === low, 'the whispers after a reload'); ok(json(c.chat) === talk, 'the talk after a reload'); b.list[0] = b.key = me = c;
      }
      const i = 1 + tap(10), c = b.list[i], seat = tap(16); if (tap(3)) c.do(DO[tap(DO.length)], { seat }); else c.tell({ t: 'pick', n: c.v.n, seat }); if (b.g && b.g.step === 'night' && !tap(4)) { const k = b.list.findIndex(x => x.v.s === 'priests'); if (k > 0) { b.list[k].tell({ t: 'say', n: b.g.n, text: 'psst' }); ok((me.whisper || []).some(l => l.text === 'psst'), 'a whisper did not reach the spectator'); } } b.pass(300 + tap(4000));
    }
    ok(!b.g && me.v.s === 'end' && me.v.d.watch && !me.v.d.won && me.v.d.players.length === 16, 'no end screen'); me.do('replay'); ok(me.v.s === 'room' && !b.S.watch, 'still a spectator afterwards');
  }
  for (const s of ALL) ok(steps.has(s), `never seen: ${s}`);
});

job('only the spectator is there: the clock stands still', ok => { const b = bench(8); b.key.do('watch', { on: true }); b.start(); for (const c of b.list.slice(1)) b.hang(c); ok(b.g.ends === null, 'it runs on'); b.dial('', b.list[1].token); ok(b.g.ends > b.t, 'it does not go on'); });

job('a room saved by an older version', ok => { const b = bench(8), old = JSON.parse(b.state); for (const k of ['set', 'setBy', 'watch', 'note']) delete old[k]; const c = new Room(b.room.io, old); b.room = c; b.key.tell({ t: 'minutes', minutes: 6 }); b.set('Ben', 'priest'); ok(b.mark('Ben') === 'priest', 'cards cannot be set'); b.start(); ok(b.g && awake(b.g).length === 8, 'it does not start'); });

console.log(failed ? `${failed} FAILED` : 'All groups passed'); process.exitCode = failed ? 1 : 0;
