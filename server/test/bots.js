/* The easy bots (docs/specs/2026-12-30-easy-bots-design.md): what they choose, whole games, the room, and a seat that somebody has left.
 *   node server/test/bots.js */
import { Room, ROOM } from '../src/room.js';
import { need, choose, SAY } from '../src/bots.js';
import words from '../../assets/words.js';
import { deal, act, over, suggest, targets, awake } from '../src/rules.js';
import { view } from '../src/views.js';

const MIN = 60000, rnd = n => Math.floor(Math.random() * n), any = a => a[rnd(a.length)], json = JSON.stringify; let failed = 0;
const job = (title, fn) => { const wrong = []; let n = 0; try { fn((yes, what) => { n++; if (!yes) wrong.push(what); return !!yes; }); } catch (e) { wrong.push(String(e.stack).split('\n').slice(0, 3).join(' ')); } if (wrong.length) failed++; console.log(`${wrong.length ? 'FAILED' : 'ok    '} ${title} (${n - wrong.length} of ${n})${[...new Set(wrong)].map(w => '\n         - ' + w).join('')}`); };

/* ---------- a room with a clock of its own ---------- */
const bench = () => {
  const b = { t: 1.8e12, conns: [], at: null, saves: 0, state: '', kept: new Map() }; let serial = 0;
  b.room = new Room({
    now: () => b.t, rnd, token: () => String(++serial).padStart(6, '0') + Math.random().toString(36).padEnd(20, 'x'), conns: () => [...b.conns], seen: () => b.t, send: (c, s) => { const m = JSON.parse(s); c.got.push(m); if (m.t === 'view') c.v = m; if (m.t === 'you') c.token = m.token; }, drop: c => { b.conns = b.conns.filter(x => x !== c); },
    save: s => { if (s !== b.state) b.saves++; b.state = s; }, line: (id, s) => { b.saves++; b.kept.set(id, s); }, lines: () => [...b.kept.keys()].sort().map(k => b.kept.get(k)), clear: () => b.kept.clear(), wipe: () => b.kept.clear(), wake: ms => { if (ms !== b.at) b.saves++; b.at = ms; },
  });
  b.dial = (name, token) => { const c = { me: null, ok: false, ip: '1', got: [], keep() {}, name }; c.tell = o => b.room.message(c, json(o)); c.do = (what, more) => c.tell({ t: 'do', do: what, n: c.v.n, ...more }); b.conns.push(c); c.tell({ t: 'hello', v: 2, token }); if (!token && name) c.tell({ t: 'enter', name, look: 1 }); return c; };
  b.hang = c => { b.conns = b.conns.filter(x => x !== c); b.room.closed(c); };
  b.pass = ms => { const end = b.t + ms; let r = 0; while (b.at && b.at <= end) { if (r++ > 20000) throw new Error('the clock never comes to rest'); b.t = Math.max(b.t, b.at); b.at = null; b.room.tick(); } b.t = end; };
  b.until = (fn, ms = 600 * MIN) => { const end = b.t + ms; while (!fn() && b.t < end) b.pass(b.at ? Math.max(1, b.at - b.t) : 1000); return !!fn(); };
  b.add = (c, n) => { for (let k = 0; k < n; k++) c.do('addbot'); };
  b.start = (...people) => { people[0].do('start'); for (const p of people) if (p.v.d.box === 'here') p.do('here'); };
  Object.defineProperties(b, { S: { get: () => b.room.S }, g: { get: () => b.room.S.game } }); return b;
};
const said = (b, k) => [...b.kept.values()].map(s => JSON.parse(s)).filter(l => l.who === k);

job('the choices: always allowed, everybody equally likely', ok => {
  const seen = {}, act1 = (g, i, a) => a.t === 'pick' ? act(g, i, { do: 'pick', seat: a.seat }) : act(g, i, { do: a.do, seat: a.seat });
  for (let round = 0; round < 700; round++) {
    const n = 8 + rnd(16), mix = suggest(n), g = deal(Array.from({ length: n }, (_, k) => ({ name: 'P' + k, look: k })), mix, rnd);
    for (let s = 0; g.step !== 'end' && s < 200; s++) {
      const now = g.n;
      for (let i = 0; i < n && g.n === now; i++) for (let again = 0; again < 4 && g.n === now; again++) {
        const v = view(g, i), pals = g.night && g.night.pack.includes(i) ? g.night.pack : [], what = need(v); if (!what || what === 'say') break;
        for (const a of choose(v, pals, rnd)) {
          const kind = g.step === 'night' && g.night.pack.includes(i) ? 'attack' : v[0] === 'vote' ? 'vote' : v[1].act, may = Number.isInteger(a.seat) && a.seat >= 0 ? targets(g, i, kind) : null;
          if (may) { if (!ok(may.includes(a.seat), `${kind}: not an allowed person`)) return; if (kind !== 'vote') { const s = seen[kind] = seen[kind] || { n: 0, sum: 0, first: 0, last: 0 }; if (may.length > 2) { s.n++; s.sum += 1 / may.length; if (a.seat === may[0]) s.first++; if (a.seat === may[may.length - 1]) s.last++; } } else { ok(a.seat !== i, 'votes for itself'); ok(!pals.includes(a.seat), 'an attacker votes for a fellow attacker'); } }
          if (g.n === now) ok(act1(g, i, a) || a.t === 'pick', `"${a.do}" of ${g.seats[i].role} in step ${g.step} does nothing`);
        }
      }
      if (g.n === now) over(g);
    }
  }
  for (const k of ['attack', 'samuel', 'peter', 'samson', 'saul', 'nicodemus', 'judas', 'caiaphas']) { const s = seen[k]; if (!ok(s && s.n > 30, `${k}: hardly ever seen (${s && s.n})`)) continue; const off = 5 * Math.sqrt(s.sum); ok(Math.abs(s.first - s.sum) < off && Math.abs(s.last - s.sum) < off, `${k}: not everybody is equally likely (${s.first}, ${s.last}, expected ${s.sum.toFixed(0)})`); }
});
job('voting: Samuel follows what he saw, and nobody now and then', ok => {
  const looked = (name, side) => ({ k: 'note.look', round: 2, name, side }), players = ['Ann', 'Ben', 'Cleo', 'Dan'].map(name => ({ name })), v = (role, notes, more = {}) => ['vote', { me: 0, role, notes, players: players.map((p, k) => ({ ...p, ...(more[k] || {}) })), picked: null, waiting: 0 }], seat = (...a) => choose(v(...a), [], rnd).find(x => x.t === 'pick').seat, many = (...a) => new Set(Array.from({ length: 400 }, () => seat(...a)));
  const red = many('samuel', [looked('Ben', 'blue'), looked('Cleo', 'red')]); ok(red.size === 1 && red.has(2), 'he votes for the Red one'); ok(many('samuel', [looked('Cleo', 'red')], { 2: { out: true } }).size === 3, 'not if that one is asleep'); ok(many('peter', [looked('Cleo', 'red')]).size === 4, 'only Samuel, and everybody else chooses freely, or nobody');
  ok(choose(['vote', { me: 0, role: 'jesus', notes: [], players, cross: true, waiting: 0 }], [], rnd).map(a => a.do).join() === 'done', 'on the cross: only done');
});
job('in the room: adding, sending out, making place', ok => {
  const b = bench(), a = b.dial('Ann'), c = b.dial('Cleo'), d = () => a.v.d, bots = () => d().players.filter(p => p.bot);
  c.do('addbot'); ok(bots().length === 0, 'only the key holder'); b.add(a, 3); ok(bots().length === 3 && d().players.length === 5 && bots().every(p => !p.out), 'one with each tap, and not away');
  a.do('give', { seat: 2 }); ok(d().host === 0, 'a bot never gets the key'); a.do('kick', { seat: 2, name: d().players[2].name }); ok(bots().length === 2, 'sent out'); b.add(a, 40); ok(d().players.length === 27, 'at most 27'); ok(new Set(d().players.map(p => p.name)).size === 27, 'all names differ');
  const last = d().players[26].name, e = b.dial(); ok(!e.v.d.full, 'the door is open while there are bots'); e.tell({ t: 'enter', name: 'Eve', look: 0 }); ok(e.v.s === 'room' && d().players.length === 27 && !d().players.some(p => p.name === last) && d().players[26].name === 'Eve', 'a person takes the place of the last bot');
  b.pass(30 * MIN); ok(bots().length === 24, 'bots are never away'); b.hang(a); ok(c.v.d.host === 0, 'the key waits'); b.pass(2 * MIN + 100); ok(c.v.d.players[c.v.d.host].name === 'Cleo', 'the key goes to a person'); b.hang(c); b.hang(e); b.pass(3 * MIN); ok(b.S.list.length === 0, 'the last person leaves, and the bots too');
  const f = bench(), x = f.dial('Ann'); f.add(x, 4); x.do('start'); ok(x.v.s === 'room' && !x.v.d.calling, 'five are too few'); f.add(x, 1); x.do('start'); ok(x.v.s === 'role', 'one person and five bots: the cards are dealt at once'); x.do('addbot'); ok(f.S.list.length === 6, 'none during a game');
  const full = bench(), p = Array.from({ length: 27 }, (_, k) => full.dial('P' + k)); ok(full.dial().v.d.full && p[0].v.d.players.length === 27, 'full of people: closed as before');
});
job('whole games with one person who does nothing', ok => {
  for (const n of [5, 5, 5, 9, 14, 20, 26, 26]) {
    const b = bench(), a = b.dial('Ann'); b.add(a, n); b.start(a); const from = b.saves, t = b.t; let most = 0, day = 0;
    ok(b.until(() => { const g = b.g; if (g && g.step === 'talk') { day = g.round; for (let k = 1; k <= n; k++) most = Math.max(most, said(b, k).filter(l => l.i >= (b.first ?? 0)).length); } else b.first = b.S.lines; return !g; }), `${n} bots: the game ends`);
    ok(most <= 2, `at most 2 lines a day (${most})`); const hours = (b.t - t) / MIN / 90; ok((b.saves - from) / Math.max(1, hours) < 2000, `${n} bots: ${b.saves - from} saves`); if (n === 26) console.log(`       26 bots: ${b.saves - from} saves in ${((b.t - t) / MIN).toFixed(0)} minutes`); a.do('replay'); ok(a.v.s === 'room' && a.v.d.players.length === n + 1, 'the bots stay for the next game');
  }
});
job('never in the way: the vote and stopping', ok => {
  const b = bench(), a = b.dial('Ann'), c = b.dial('Cleo'); b.add(a, 6); b.start(a, c); ok(b.until(() => b.g && b.g.step === 'talk' && b.g.seats[0].up && b.g.seats[1].up || !b.g) , 'a talk'); if (!b.g) return;
  a.do('vote'); ok(!b.g.last, 'one of two people is not more than half'); c.do('vote'); ok(b.g.last, 'both people are ready: the vote is about to start'); a.do('stop'); ok(json(a.v.d.stop) === '[1,2]', 'only people are counted'); c.do('stop'); ok(a.v.s === 'end', 'and only they are needed');
});
job('somebody leaves a running game', ok => {
  let nights = 0, days = 0;
  for (let r = 0; r < 60; r++) {
    const b = bench(), a = b.dial('Ann'), c = b.dial('Cleo'); b.add(a, 9); b.start(a, c); if (!b.until(() => !b.g || (b.g.step === (r % 2 ? 'talk' : 'cards')))) continue; if (!b.g || !b.g.seats[1].up) continue;
    b.hang(c); const off = b.t, k = 1; let early = false, tagged = false, bad = '';
    for (let s = 0; s < 400 && b.g && b.t < off + 25 * MIN; s++) {
      b.pass(b.at ? Math.max(1, b.at - b.t) : 1000); if (!b.g) break; const day = b.g.step === 'talk' || b.g.step === 'vote', p = a.v.d.players && a.v.d.players[k], away = b.t - off;
      if (away < ROOM.bot && b.g.mind && b.g.mind[k]) early = true; if (p && p.bot) { tagged = true; days++; if (!day) bad = 'the tag shows at night'; if (b.t - b.g.day < ROOM.bot) bad = 'the tag comes early, and tells when somebody left at night'; }
      if (day && b.t - b.g.day < ROOM.bot && away > ROOM.bot) { nights++; if (said(b, k).some(l => l.i >= (b.dayline ?? 1e9))) bad = 'it talks before the tag shows'; } else if (!day) b.dayline = b.S.lines;
    }
    ok(!early, 'a bot plays before 2 minutes are over'); ok(!bad, bad); if (b.g) { const back = b.dial(null, c.token); ok(back.v.s !== 'enter' && back.v.d.me === k, 'the seat is theirs again'); ok(!b.g.mind[k], 'and the bot has stopped'); b.pass(1000); const q = a.v.d.players; ok(!q || !q[k].bot, 'the tag is gone'); }
  }
  ok(days > 20, `the tag was seen by day (${days})`); ok(nights > 5, `mornings with somebody away (${nights})`);
});
job('the first two minutes of a day do not tell who left at night', ok => {
  const looks = { there: [], gone: [] };
  for (const how of ['there', 'gone']) for (let r = 0; r < 60; r++) {
    const b = bench(), a = b.dial('Ann'), c = b.dial('Cleo'); b.add(a, 9); b.start(a, c); if (!b.until(() => !b.g || (b.g.step === 'night' && b.g.round === 2)) || !b.g) continue; if (how === 'gone') b.hang(c);
    if (!b.until(() => !b.g || b.g.step === 'talk') || !b.g || !b.g.seats[0].up || !b.g.seats[1].up) continue; b.pass(5000); a.do('vote'); looks[how].push(json([b.g.last, a.v.d.ready[0]])); if (how === 'there') continue;
    b.pass(58000); if (b.g && b.g.step === 'talk') { ok(a.v.d.players[1].lost && !a.v.d.players[1].bot, 'after a minute: the sign of a lost connection'); b.pass(60000); if (b.g && b.g.step === 'talk') ok(a.v.d.players[1].bot, 'after two minutes: the tag'); if (b.g && b.g.step === 'talk') ok(b.g.last, 'and now the bots follow the people who are there'); }
  }
  for (const how in looks) ok(looks[how].length > 5 && looks[how].every(x => x === '[false,1]'), `"ready" with Cleo ${how}: ${[...new Set(looks[how])]} (${looks[how].length})`);
});
job('the roll call with bots', ok => {
  let b = bench(), a = b.dial('Ann'), c = b.dial('Cleo'); b.add(a, 7); a.do('start'); b.hang(a); b.hang(c); b.t += 2 * MIN + 5000; b.room.tick(); ok(!b.g && !b.S.roll && !b.S.list.length, 'everybody left and the clock came late: no game of bots alone'); const e = b.dial('Eve'); ok(e.v.s === 'room', 'and the room is open');
  b = bench(); a = b.dial('Ann'); c = b.dial('Ben'); b.add(a, 25); b.hang(c); a.do('start'); if (a.v.d.box !== 'missing') b.pass(ROOM.roll + 100); a.do('wait'); ok(!a.v.d.box, 'the key holder waits'); const f = b.dial('Eve'); ok(f.v.d.box === 'here' && !a.v.d.box, 'somebody takes the place of a bot and is asked first');
});
job('at night nobody gets a message when a bot takes over or acts', ok => {
  let n = 0; for (let r = 0; r < 40; r++) { const b = bench(), a = b.dial('Ann'), c = b.dial('Cleo'), e = b.dial('Eve'); b.add(a, 9); b.start(a, c, e); for (const p of [a, c, e]) p.do('ready'); if (!b.until(() => b.g.step === 'night')) continue; b.hang(c); c.off = b.t; if (!b.until(() => !b.g || (b.g.step === 'night' && b.t - c.off > ROOM.bot), 40 * MIN) || !b.g) continue; for (const [p, k] of [[a, 0], [e, 2]]) { if (b.g.night.pack.includes(k)) continue; const was = p.got.length, turn = b.g.n; while (b.g && b.g.n === turn && b.g.ends - b.t > 1500) b.pass(1000); n++; const more = p.got.slice(was), before = p.got.slice(0, was).findLast(m => m.t === 'view'), same = m => json({ ...m, ends: 0, now: 0 }); ok(!more.length || (more.length === 1 && more[0].ends < before.ends && same(more[0]) === same(before)), 'a message at night that is more than a shorter clock'); } }
  ok(n > 5, `nights looked at (${n})`);
});
job('nobody there: the bots wait too', ok => {
  const b = bench(), a = b.dial('Ann'); b.add(a, 7); b.start(a); b.until(() => b.g.step === 'night'); b.hang(a); const was = json([b.g.n, b.g.night]); b.pass(20 * MIN); ok(json([b.g.n, b.g.night]) === was, 'nothing happens'); const back = b.dial(null, a.token); ok(back.v.d.me === 0, 'back'); ok(json([b.g.n, b.g.night]) === was, 'and not everything at once'); ok(b.until(() => !b.g), 'then the game goes on to its end');
});
job('the vote starts 10 seconds after everybody is ready', ok => {
  const talk = (b, a, ...others) => { b.start(a, ...others); for (const p of [a, ...others]) p.do('ready'); return b.until(() => !b.g || b.g.step === 'talk') && b.g && [a, ...others].every((p, i) => b.g.seats[i].up); }, left = b => (b.g.ends - b.t) / 1000; let one = 0, two = 0;
  for (let r = 0; r < 60 && (one < 5 || two < 5); r++) {
    let b = bench(), a = b.dial('Ann'); b.add(a, 8); if (talk(b, a)) { one++; b.pass(1000); a.do('vote'); ok(left(b) === 10, `one person and bots: ${left(b)} s`); b.pass(10100); ok(b.g.step === 'vote', 'the vote has started'); }
    b = bench(); a = b.dial('Ann'); const c = b.dial('Cleo'), e = b.dial('Eve'); b.add(a, 6); if (!talk(b, a, c, e)) continue; two++;
    b.pass(1000); a.do('vote'); ok(!b.g.last, 'one of three'); c.do('vote'); ok(left(b) === 20, `more than half: ${left(b)} s`); b.pass(2000); e.do('vote'); ok(left(b) === 10, `the last one is ready too: ${left(b)} s`); a.do('vote'); b.pass(3000); a.do('vote'); ok(left(b) === 7, 'pressing again changes nothing');
  }
  ok(one >= 5 && two >= 5, `days seen (${one}, ${two})`);
});
job('the times the key holder has set', ok => {
  let days = 0, ends = 0; for (let r = 0; r < 60 && (days < 4 || ends < 10); r++) for (const [choose, done, ready] of [[15, 1, 5], [90, 10, 30]]) {
    const b = bench(), a = b.dial('Ann'); b.add(a, 8); for (const [what, seconds] of Object.entries({ choose, done, ready })) a.tell({ t: 'pace', what, seconds }); b.start(a); a.do('ready'); let n = -1, from = 0, step = '';
    for (let s = 0; s < 400 && b.g && b.g.round < 4; s++) {
      if (b.g.n !== n) { if (step === 'answer') { ends++; ok(b.t - from <= done * 1000 + 100, `an answer lasts ${(b.t - from) / 1000} s, not ${done}`); } n = b.g.n; from = b.t; step = b.g.step; if (['late', 'event', 'vote'].includes(step)) ok(b.g.len === choose, `${step}: ${b.g.len} s, not ${choose}`);
        if (step === 'talk' && b.g.seats[0].up) { b.pass(1000); if (b.g.n !== n) continue; a.do('vote'); days++; ok((b.g.ends - b.t) / 1000 === ready, `the vote comes after ${(b.g.ends - b.t) / 1000} s, not ${ready}`); } }
      b.pass(b.at ? Math.max(1, b.at - b.t) : 1000);
    }
  }
  ok(days >= 4 && ends >= 10, `days ${days}, answers ${ends}`);
  const b = bench(), a = b.dial('Ann'); b.add(a, 6); b.start(a); a.do('ready'); delete b.g.pace; delete b.room.S.pace; b.pass(5 * MIN); ok(b.g && b.g.step !== 'cards', 'a game saved by the version before goes on');
});
job('the parts of a night end 3 seconds after the last action', ok => {
  const NIGHT = ['night', 'late', 'event', 'answer'], long = {}, count = {}; let acted = 0, slow = 0;
  for (let r = 0; r < 150; r++) {
    const b = bench(), a = b.dial('Ann'); b.add(a, 7 + r % 8); b.start(a); let n = -1, from = 0, step = '', round = 0, mine = false;
    for (let s = 0; s < 3000 && b.g; s++) {
      if (b.g.n !== n) { if (NIGHT.includes(step)) { const t = (b.t - from) / 1000; count[step] = (count[step] || 0) + 1; if (mine === false) long[step] = Math.max(long[step] || 0, t); if (step === 'answer') ok(t <= 3.1, `an answer lasts ${t} s`); if (step === 'night' && (round === 1 || (round === 3 && b.g.counts.jesus))) ok(t >= 15, `a passage can be read for ${t} s`); if (step === 'night' && mine) { slow++; ok(t >= 30, `a night with somebody who has not chosen lasts ${t} s`); } } n = b.g.n; from = b.t; step = b.g.step; round = b.g.round; mine = false; }
      const what = need([a.v.s, a.v.d]); if (NIGHT.includes(step) && what && what !== 'close') { if (r % 2) { if (!b.g.seats.some((q, i) => i && need(view(b.g, i)) && !(need(view(b.g, i)) === 'close' && q.role !== 'jesus'))) { // everybody else has finished: now the person chooses, last of all
        const k = b.g.n, pals = b.g.night.pack.includes(0) ? b.g.night.pack : []; for (const x of choose([a.v.s, a.v.d], pals, rnd)) a.tell({ ...x, n: k }); const least = step === 'night' && (round === 1 || (round === 3 && b.g.counts.jesus)) ? Math.max(3000, from + 15000 - b.t) : 3000; acted++; ok(b.g.n === k && b.g.ends - b.t <= least, `the last one has chosen in "${step}", and ${(b.g.ends - b.t) / 1000} s are left`); } } else mine = true; } else if (NIGHT.includes(step) && what && a.v.d.role === 'jesus') mine = null; // Jesus reads the list until it is closed
      b.pass(b.at ? Math.max(1, b.at - b.t) : 1000);
    }
  }
  for (const k of ['night', 'late', 'event']) ok(count[k] > 50 && long[k] <= 35, `"${k}" with quick bots lasts up to ${long[k]} s (${count[k]} seen)`); ok(slow > 20, `nights that waited (${slow})`); ok(acted > 5, `last choices seen (${acted})`);
});
job('Samson: 3 seconds after the choice', ok => {
  let n = 0; for (let r = 0; r < 200 && n < 10; r++) { const b = bench(), a = b.dial('Ann'); b.add(a, 9); b.start(a); a.do('ready'); if (!b.until(() => !b.g || b.g.step === 'samson', 20 * MIN) || !b.g) continue; const at = b.t; if (b.g.falling === 0) { b.pass(2000); a.do('act', { seat: targets(b.g, 0, 'samson')[0] }); ok(b.g.ends - b.t === 3000, `${(b.g.ends - b.t) / 1000} s are left`); n++; continue; } b.until(() => !b.g || b.g.step !== 'samson'); n++; ok(b.t - at <= 19000, `with a bot it takes ${(b.t - at) / 1000} s`); }
  ok(n >= 10, `Samson seen ${n} times`);
});
job('the ready-made lines', ok => { const all = ['en', 'zh'].flatMap(l => SAY.map(f => words.say(f('Ben'), l))); ok(all.every(x => x && x.length <= 240), 'short enough'); ok(!/priest|jesus|samuel|judas|red|blue|believer|role|card|祭司|耶稣|撒母耳|犹大|红方|蓝方|信徒|身份|牌/i.test(all.join(' ') + json(SAY.map(f => f('Ben')))), 'they name no role and no side'); });

console.log(failed ? `${failed} groups failed` : 'All groups passed'); process.exitCode = failed ? 1 : 0;
