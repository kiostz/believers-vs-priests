/* The roles stay as the key holder set them (docs/specs/2027-01-02-keep-my-roles-design.md, section 8).
 *   node server/test/mix.js */
import { Room, ROOM } from '../src/room.js';
import words from '../../assets/words.js';
import { DECK, LEAST, MOST, suggest, total, wrong as reason } from '../src/rules.js';

let failed = 0; const json = JSON.stringify;
const job = (title, fn) => { const bad = []; let n = 0; try { fn((yes, what) => { n++; if (!yes) bad.push(what); return !!yes; }); } catch (e) { bad.push(String(e.stack).split('\n').slice(0, 3).join(' ')); } if (bad.length) failed++; console.log(`${bad.length ? 'FAILED' : 'ok    '} ${title} (${n - bad.length} of ${n})${[...new Set(bad)].slice(0, 6).map(w => '\n         - ' + w).join('')}`); };
const chance = seed => n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };

/* A room with a clock of its own. people: with a phone each, the first one has the key. */
const bench = people => {
  const b = { t: 1.8e12, conns: [], at: null, lines: new Map() }, rnd = chance(people); let serial = 0;
  b.room = new Room({
    now: () => b.t, rnd, token: () => String(++serial).padStart(12, '0') + 'token', conns: () => [...b.conns], seen: () => b.t, drop: c => { b.conns = b.conns.filter(x => x !== c); },
    send: (c, s) => { const m = JSON.parse(s); if (m.t === 'view') c.v = m; }, save() {}, line: (id, s) => b.lines.set(id, s), lines: () => [...b.lines.values()], clear: () => b.lines.clear(), wipe: () => b.lines.clear(), wake: ms => { b.at = ms; },
  });
  b.dial = () => { const c = { me: null, ok: false, ip: '1', keep() {} }; c.tell = o => { b.t += 1000; b.room.message(c, json(o)); }; c.do = (what, more) => c.tell({ t: 'do', do: what, n: c.v.n, ...more }); b.conns.push(c); c.tell({ t: 'hello', v: 2 }); c.tell({ t: 'enter', name: 'P' + String.fromCharCode(65 + b.list.length), look: 1 }); b.list.push(c); return c; };
  b.list = []; for (let i = 0; i < people; i++) b.dial(); b.key = b.list[0];
  b.pass = ms => { const end = b.t + ms; while (b.at && b.at <= end) { b.t = Math.max(b.t, b.at); b.at = null; b.room.tick(); } b.t = end; };
  b.bots = n => { for (let i = 0; i < n; i++) b.key.do('addbot'); };
  b.out = () => { const all = b.S.list, seat = all.length - 1; b.key.do('kick', { seat, name: all[seat].name }); };
  b.mix = counts => b.key.tell({ t: 'mix', counts });
  Object.defineProperties(b, { S: { get: () => b.room.S }, d: { get: () => b.key.v.d } }); return b;
};
const special = c => json(DECK.filter(r => r !== 'believer').map(r => c[r] || 0));
const TEN = { priest: 3, samuel: 1, peter: 1, samson: 1, caiaphas: 1, believer: 3 };

const wrong = (c, n) => words.say(reason(c, n));
job('roles set for 10 while 7 are here', ok => {
  const b = bench(1); b.bots(6); b.mix(TEN); ok(words.say(b.d.wrong) === '3 roles too many for 7 players.', `7: ${words.say(b.d.wrong)}`);
  for (const [n, believer, fits] of [[8, 1, false], [9, 2, false], [10, 3, false], [11, 4, true]]) { b.bots(1); ok(special(b.d.counts) === special(TEN), `${n}: the special roles are now ${json(b.d.counts)}`); ok(b.d.counts.believer === believer, `${n}: ${b.d.counts.believer} Believers`); ok(!b.d.wrong === fits, `${n}: ${words.say(b.d.wrong)}`); }
});
job('people come, go and watch: no special role ever changes', ok => {
  for (let seed = 1; seed <= 60; seed++) {
    const rnd = chance(seed), b = bench(1); b.bots(4 + rnd(12)); const own = { priest: 1 + rnd(8), believer: rnd(13) }; for (const r of DECK) if (!['priest', 'believer'].includes(r) && rnd(2)) own[r] = 1; b.mix(own);
    for (let k = 0; k < 25; k++) {
      const was = b.S.list.length - (b.S.watch ? 1 : 0), x = rnd(5); if (x < 2) b.bots(1); else if (x < 4 && b.S.list.length > 1) b.out(); else b.key.do('watch', { on: !b.S.watch });
      const now = b.S.list.length - (b.S.watch ? 1 : 0), n = Math.max(LEAST, now), c = b.d.counts, rest = total({ ...own, believer: 0 });
      ok(special(c) === special(own), `${json(own)} became ${json(c)}`); if (Math.max(LEAST, was) !== n) ok((c.believer || 0) === Math.min(12, Math.max(0, n - rest)), `${n} players, ${rest} others: ${c.believer} Believers`); ok(words.say(b.d.wrong) === wrong(c, n), 'another reason');
    }
  }
});
job('the suggestion: before the first edit, and after the button', ok => {
  const b = bench(1), same = n => json(DECK.map(r => b.d.counts[r] || 0)) === json(DECK.map(r => suggest(n)[r] || 0)); b.bots(5);
  for (let n = LEAST; n <= MOST; n++) { ok(same(n) && !b.d.own && !b.d.wrong, `${n} players`); if (n < MOST) b.bots(1); }
  b.mix(TEN); b.out(); ok(b.d.own, 'the own mix is gone'); b.key.tell({ t: 'suggest' }); for (let n = MOST - 1; n >= LEAST; n--) { ok(same(n) && !b.d.own, `${n} players, after the button`); b.out(); }
});
job('a mix that does not fit cannot start', ok => {
  const b = bench(8); b.mix({ priest: 1, jesus: 1, believer: 6 }); b.key.do('start'); ok(!b.S.roll && !b.S.game, 'it starts'); ok(b.list.every(c => /Nicodemus/.test(words.say(c.v.d.wrong))), 'not everybody reads why'); b.dial(); ok(/Nicodemus/.test(words.say(b.d.wrong)) && b.d.counts.jesus === 1 && b.d.counts.believer === 7, 'somebody comes: still the same mix and reason');
});
job('start without them', ok => {
  const go = mix => { const b = bench(9); b.mix(mix); ok(!b.d.wrong, words.say(b.d.wrong)); b.key.do('start'); for (const c of b.list.slice(1, 8)) c.do('here'); b.pass(ROOM.roll + 500); ok(b.d.box === 'missing', 'nobody is missing'); b.key.do('without'); return b; };
  const fits = go({ priest: 2, samuel: 1, peter: 1, believer: 5 }); ok(fits.S.game && fits.S.game.seats.length === 8 && json(DECK.map(r => fits.S.game.seats.filter(p => p.role === r).length)) === json(DECK.map(r => ({ priest: 2, samuel: 1, peter: 1, believer: 4 })[r] || 0)), 'other cards were dealt');
  const mix = { priest: 3, samson: 1, samuel: 1, believer: 4 }, b = go(mix); ok(!b.S.game && !b.S.roll, 'a game with roles that nobody chose'); ok(words.say(b.d.note) === 'Without PI the roles do not fit. There are too many Red players for so few Blue.', `the line: ${words.say(b.d.note)}`); ok(special(b.d.counts) === special(mix) && b.d.counts.believer === 4 && !b.d.wrong, 'the mix in the room is not the one for everybody'); ok(b.list.slice(1).every(c => c.v.s === 'room' && !c.v.d.note), 'the others are told');
  b.mix({ ...mix, samson: 0, believer: 5 }); ok(!b.d.note, 'the line stays after an edit');
  const c = bench(9); c.mix(mix); c.key.do('start'); for (const x of c.list.slice(1, 8)) x.do('here'); c.key.do('kick', { seat: 8, name: 'PI' }); ok(!c.S.game && !c.S.roll && special(c.d.counts) === special(mix) && !!c.d.wrong, 'somebody leaves during the call');
});
job('the reasons', ok => {
  for (const [c, n, want] of [[{ priest: 1, believer: 6 }, 6, '1 role too many for 6 players.'], [{ priest: 2, believer: 8 }, 8, '2 roles too many for 8 players.'], [{ priest: 2, believer: 6 }, 9, '1 role is missing for 9 players.'], [{ priest: 2, believer: 5 }, 9, '2 roles are missing for 9 players.'],
    [{ priest: 4, samuel: 1, peter: 1, believer: 12 }, 20, '2 roles are missing for 20 players. There can be 12 Believers at most.'], [{ priest: 1, believer: 13 }, 14, 'There can be 12 Believers at most.'], [{ believer: 8 }, 8, 'The game needs 1 to 8 priests.'], [{ priest: 9, believer: 12 }, 21, 'The game needs 1 to 8 priests.'], [{ priest: 2, samuel: 1, believer: 5 }, 8, '']]) ok(wrong(c, n) === want, `${json(c)} for ${n}: ${wrong(c, n)}`);
  const b = bench(1); b.bots(17); b.mix({ priest: 4, samuel: 1, peter: 1, believer: 12 }); ok(!b.d.wrong, `18 players: ${words.say(b.d.wrong)}`); b.bots(1); ok(b.d.counts.believer === 12 && /1 role is missing for 19 players\. There can be 12/.test(words.say(b.d.wrong)), `19 players: ${words.say(b.d.wrong)}`);
});
console.log(failed ? `${failed} groups FAILED` : 'All groups passed'); process.exitCode = failed ? 1 : 0;
