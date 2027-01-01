/* Whole evenings with simulated phones: the room, the chat, the clock, coming back, and the local server.
 *   node server/test/evening.js
 * "serve" groups use real connections. "bench" groups use the same room with a clock that the test moves itself. */
import { serve } from '../local.js';
import { Room, ROOM } from '../src/room.js';
import { suggest, total } from '../src/rules.js';
import words from '../../assets/words.js';

const wait = ms => new Promise(r => setTimeout(r, ms)), MIN = 60000, any = a => a[Math.floor(Math.random() * a.length)];
const until = async (fn, ms = 4000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await wait(4); } return !!fn(); };
let failed = 0;
const crashes = []; process.on('uncaughtException', e => crashes.push(e.message)); // an error that would stop the local server
const group = async (title, fn) => {
  const wrong = []; let n = 0; const ok = (yes, what) => { n++; if (!yes) wrong.push(what); return !!yes; };
  try { await fn(ok); } catch (e) { wrong.push('stopped by an error: ' + String(e.stack || e).split('\n').slice(0, 2).join(' ').replace(/file:\/\/\S*\//g, '')); }
  if (wrong.length) failed++;
  console.log(`${wrong.length ? 'FAILED' : 'ok    '} ${title} (${n - wrong.length} of ${n})${wrong.map(w => '\n         - ' + w).join('')}`);
};

/* ---------- a phone that answers what its screen asks ---------- */
class Phone {
  constructor(name, look = 0) { Object.assign(this, { name, look, v: null, chat: [], whispers: [], no: [], all: [], token: null, moved: 0, shut: true, bot: false, got: 0 }); }
  take(text) {
    const m = JSON.parse(text); this.all.push(text); if (this.all.length > 400) this.all.shift();
    if (m.t === 'view') { this.v = m; this.got++; if (this.bot && this.think) this.think(); }
    else if (m.t === 'chat') this.chat = m.all ? m.lines : [...this.chat, ...m.lines];
    else if (m.t === 'whisper') this.whispers = m.all ? m.lines : [...this.whispers, ...m.lines];
    else if (m.t === 'you') this.token = m.token; else if (m.t === 'no') this.no.push(m.why); else if (m.t === 'moved') this.moved++;
  }
  tell(o) { if (!this.shut) this.out(JSON.stringify(o)); }
  do(what, seat) { this.tell({ t: 'do', do: what, n: this.v.n, seat }); }
  enter(name = this.name) { this.tell({ t: 'enter', name, look: this.look }); }
  answer() {
    const { s, d, n } = this.v, key = [s, n, d.box, d.picked != null, !!d.result, !!d.skill, !!d.mine].join(); if (this.did === key) return; this.did = key; // each thing once, as a person would
    const open = (d.players || []).map((p, k) => k).filter(k => !d.players[k].locked && (d.act === 'wake' ? d.players[k].out : !d.players[k].out));
    if (d.box === 'here') return this.do('here');
    if (s === 'role') { if (!d.ready) this.do('ready'); }
    else if (s === 'priests') { if (d.picked == null) { if (open.length) this.tell({ t: 'pick', n, seat: any(open) }); } else if (!d.waiting && !d.done) { this.tell({ t: 'say', n, text: 'whisper of ' + this.name }); this.do('attack'); } }
    else if (s === 'pick') { if (d.result) this.do('sleep'); else if (open.length) this.do('act', any(open)); }
    else if (s === 'sees') this.do('sleep');
    else if (s === 'save') this.do(Math.random() < 0.3 ? 'save' : 'sleep');
    else if (s === 'late') { if (d.skill) this.do(Math.random() < 0.6 ? 'use' : 'keep'); }
    else if (s === 'talk') { if (!d.mine) { this.tell({ t: 'say', n, text: `day ${d.day}, ${this.name}` }); this.do('vote'); } }
    else if (s === 'vote' && !d.asleep && !d.result && !d.waiting) { if (d.cross || d.picked != null) { if (!this.lazy) this.do('done'); } else this.tell({ t: 'pick', n, seat: any(open) }); }
  }
}
const NAMES = ['Ben', 'Zoë', 'Łukasz', '小明', 'Anna', 'Peter W.', 'José', 'Mia', 'Noor', 'Tom', 'Ida', 'Yuki', 'Eli', 'Ada', 'Max', 'Lea', 'Kai', 'Uma', 'Ravi', 'Sun', 'Gil', 'Ewa', 'Ola', 'Pia', 'Rex', 'Sam', 'Vic'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), sorted = o => Object.entries(o).filter(e => e[1]).sort().join();

/* ---------- real connections ---------- */
const dial = (srv, p, token = p.token) => new Promise((done, no) => {
  const ws = new WebSocket(`ws://127.0.0.1:${srv.port}/ws`), late = setTimeout(() => no(new Error('no view within 4 seconds')), 4000); p.ws = ws; p.shut = true; p.did = '';
  p.think = () => setTimeout(() => { if (p.ws === ws && !p.shut && p.bot) p.answer(); }, 1 + Math.random() * 3);
  p.out = s => { if (ws.readyState === 1) ws.send(s); };
  ws.onmessage = e => { if (e.data === '{"t":"alive"}') return; p.take(e.data); if (e.data.startsWith('{"t":"view"')) { clearTimeout(late); done(p); } };
  ws.onopen = () => { p.shut = false; p.beat = setInterval(() => p.out('{"t":"alive"}'), srv.beat); p.tell({ t: 'hello', v: 2, ...(token ? { token } : {}) }); };
  ws.onclose = () => { clearInterval(p.beat); if (p.ws === ws) p.shut = true; }; ws.onerror = () => {};
});
const hang = p => { clearInterval(p.beat); p.shut = true; p.ws.close(); };
const open = async speed => { const srv = await serve({ port: 0, speed, quiet: true }); srv.beat = Math.max(5, 15000 / speed); return srv; };
const fill = async (srv, n) => { const a = NAMES.slice(0, n).map((x, k) => new Phone(x, k)); for (const p of a) { await dial(srv, p); p.enter(); await until(() => p.v.s === 'room'); } await until(() => a.every(p => p.v.d.players && p.v.d.players.length === n)); return a; };

/* ---------- the same room, with a clock of its own ---------- */
const bench = (saved, t = 1.8e12) => {
  const b = { t, conns: [], kept: new Map(), state: null, at: null, phones: [] }; let serial = 0;
  const io = {
    now: () => b.t, rnd: n => Math.floor(Math.random() * n), token: () => String(++serial).padStart(6, '0') + Math.random().toString(36).slice(2).padEnd(14, 'x') + Math.random().toString(36).slice(2).padEnd(14, 'y'), conns: () => [...b.conns], seen: c => c.seen ?? b.t,
    send: (c, text) => c.phone.take(text), drop: c => { b.conns = b.conns.filter(x => x !== c); c.phone.shut = true; }, save: s => { b.state = s; }, line: (id, s) => b.kept.set(id, s), lines: () => [...b.kept.keys()].sort().map(k => b.kept.get(k)),
    clear: () => b.kept.clear(), wipe: () => b.kept.clear(), wake: ms => { b.at = ms; },
  };
  b.room = new Room(io, saved);
  b.dial = (p, token = p.token, ip = '1') => { const c = { me: null, ok: false, ip, keep() { this.kept = { me: this.me, ok: this.ok, last: this.last }; }, phone: p }; p.c = c; p.shut = false; p.did = ''; b.conns.push(c); p.out = s => b.room.message(c, s); p.think = null; p.tell({ t: 'hello', v: 2, ...(token ? { token } : {}) }); if (!b.phones.includes(p)) b.phones.push(p); return p; };
  b.hang = p => { p.shut = true; b.conns = b.conns.filter(x => x !== p.c); b.room.closed(p.c); };
  b.play = () => { for (let r = 0; r < 12; r++) { let moved = false; for (const p of b.phones) if (p.bot && !p.shut && p.seen !== p.got) { p.seen = p.got; p.answer(); moved = true; } if (!moved) return; } };
  b.pass = ms => { const end = b.t + ms; let r = 0; while (b.at && b.at <= end && r++ < 5000) { b.t = Math.max(b.t, b.at); b.at = null; b.room.tick(); b.play(); } b.t = end; };
  b.fill = n => NAMES.slice(0, n).map((x, k) => { const p = b.dial(new Phone(x, k)); p.enter(); b.t += 200; return p; });
  b.start = a => { a[0].do('start'); for (const p of a) if (p.v.d.box === 'here') p.do('here'); };
  b.until = (fn, ms = 200 * MIN) => { const end = b.t + ms; while (!fn() && b.t < end) { b.play(); if (fn()) return true; const next = b.at ? Math.max(1, b.at - b.t) : 1000; b.pass(next); } return !!fn(); };
  return b;
};

/* ---------- the groups ---------- */
const jobs = [];
const job = (title, fn) => jobs.push([title, fn]);

job('entering: names, looks, full room', ok => {
  const b = bench(), a = b.dial(new Phone('Ben')), say = (p, name) => { p.no = []; p.enter(name); b.t += 1000; return p.no[0] || p.v.s; };
  ok(a.v.s === 'enter' && a.v.d.inside === 0 && !a.v.d.playing, 'the door of an empty room');
  ok(say(a, 'Ben') === 'room' && a.token, 'Ben walks in and gets a token');
  for (const [name, want] of [['ben', 'taken'], ['B.e n', 'taken'], ['BÉN', 'taken'], ['Ｂｅｎ', 'taken'], ['', 'empty'], ['   ', 'empty'], ['...', 'empty'], ['\u200b\u202e', 'empty'], ['\u200d', 'empty'], ['\u3164', 'empty'], ['Ben\u200d', 'taken'], ['Jesus', 'role'], ['j e s u s', 'role'], ['King Saul', 'role'], ['saul', 'role'], ['The Medium', 'role'], ['medium', 'role'], ['You', 'role'], ['nobody', 'role'], ['Believer', 'role'], ['Peter W.', 'room'], ['小明', 'room'], ['Zoë', 'room'], ['👩‍👩‍👧', 'room'], ['Łukasz', 'room']]) { const p = b.dial(new Phone(name)), got = say(p, name); ok(got === want, `the name ${JSON.stringify(name)} gives ${got}, expected ${want}`); if (got !== 'room') b.hang(p); }
  const long = b.dial(new Phone('x')); say(long, 'Maximilian the Great'); ok([...long.v.d.players[long.v.d.me].name].length <= 12, 'names have at most 12 characters');
  const before = a.v.d.me; say(a, 'Benjamin'); ok(a.v.d.me === before && a.v.d.players[before].name === 'Benjamin' && a.v.d.host === before, 'a new name keeps the place and the key');
  const c = bench(); c.fill(27); const last = c.dial(new Phone('Late')); ok(last.v.d.full === true, 'the door says that the room is full'); last.enter(); ok(last.no[0] === 'full' && last.v.s === 'enter', 'the 28th stays outside');
});
job('strange messages do no harm', ok => {
  const b = bench(), a = b.fill(6);
  for (const text of ['', 'x', '1', 'null', '[]', '{"t":"mix","counts":[]}', '{"t":"mix","counts":{"priest":1e9}}', '{"t":"do"}', '{"t":"do","do":"give","seat":"__proto__"}', '{"t":"do","do":"give","seat":99}', '{"t":"back"}', '{"t":"back","code":{"toString":1}}', '{"t":"enter","name":{"toString":1}}', '{"t":"enter","name":["Q"]}', '{"t":"pick","seat":0}', '{"t":"say","text":"x"}']) { try { a[0].out(text); } catch (e) { ok(false, `${text} breaks the server: ${e.message}`); } b.t += 2000; }
  ok(a[1].v.s === 'room', 'the room is still there'); a[0].tell({ t: 'suggest' }); b.start(a); for (const text of ['{"t":"pick","n":1,"seat":"0"}', '{"t":"do","n":1,"do":"act","seat":{}}', '{"t":"say","n":1,"text":{"toString":1}}', '{"t":"do","n":1,"do":"ready","seat":[]}']) { try { a[0].out(text); } catch (e) { ok(false, `${text} breaks the server: ${e.message}`); } }
  ok(a.every(p => p.v.s === 'role'), 'the game is still there');
});
job('the mix and its conditions', ok => {
  const b = bench(), a = b.fill(6), d = () => a[0].v.d;
  ok(sorted(d().counts) === sorted({ samuel: 1, saul: 1, priest: 1, believer: 3 }), 'the suggestion for 6 is Samuel, King Saul, 1 Priest, 3 Believers');
  const p7 = b.dial(new Phone('Seven')); p7.enter(); ok(sorted(d().counts) === sorted({ samuel: 1, peter: 1, samson: 1, caiaphas: 1, priest: 1, believer: 2 }), 'the suggestion for 7');
  a[1].tell({ t: 'mix', counts: { priest: 1, believer: 6 } }); ok(!d().own, 'only the key holder changes the mix');
  a[0].tell({ t: 'mix', counts: { priest: 2, believer: 4 } }); ok(d().own && words.say(d().wrong) === '1 role is missing for 7 players.', 'one card missing is said'); a[0].do('start'); ok(!d().calling, 'a wrong mix cannot start');
  for (const [c, w] of [[{ believer: 7 }, /priest/], [{ priest: 1, jesus: 1, believer: 5 }, /Nicodemus/], [{ priest: 1, saul: 1, believer: 5 }, /Samuel/], [{ priest: 1, caiaphas: 1, believer: 5 }, /Samuel/], [{ priest: 1, judas: 1, believer: 5 }, /Jesus/], [{ priest: 3, believer: 4 }, /too many/], [{ priest: 2, believer: 5 }, /^$/]]) { a[0].tell({ t: 'mix', counts: c }); b.t += 2000; ok(w.test(words.say(d().wrong)), `${JSON.stringify(c)}: ${words.say(d().wrong)}`); }
  const p8 = b.dial(new Phone('Eight')); p8.enter(); ok(d().counts.believer === 6 && d().own && !d().wrong, 'somebody comes: one more Believer');
  a[0].tell({ t: 'minutes', minutes: 99 }); ok(d().minutes === 10, 'at most 10 minutes of talk'); a[0].tell({ t: 'minutes', minutes: 2 }); a[1].tell({ t: 'minutes', minutes: 7 }); ok(d().minutes === 2, 'only the key holder changes the minutes');
  const set = (p, what, seconds) => p.tell({ t: 'pace', what, seconds }), pace = () => JSON.stringify(a[1].v.d.pace); ok(pace() === '{"choose":30,"done":3,"ready":10}', `the times at the start: ${pace()}`);
  for (const [what, low, high] of [['choose', 15, 90], ['done', 1, 10], ['ready', 5, 30]]) { set(a[0], what, 0); ok(a[1].v.d.pace[what] === low, `${what}: at least ${low}`); set(a[0], what, 999); ok(a[1].v.d.pace[what] === high, `${what}: at most ${high}`); }
  const was = pace(); for (const [p, what, s] of [[a[1], 'choose', 20], [a[0], 'x', 20], [a[0], '__proto__', 20], [a[0], 'constructor', 20], [a[0], 'choose', '20'], [a[0], 'choose', 20.5], [a[0], 'choose', null]]) { set(p, what, s); ok(pace() === was, `not taken: ${p === a[0] ? 'key holder' : 'guest'}, ${what}, ${s}`); }
  set(a[0], 'choose', 30); set(a[0], 'done', 3); set(a[0], 'ready', 10);
  a[0].tell({ t: 'suggest' }); ok(!d().own, 'back to the suggestion');
});
job('the roll call', ok => {
  let b = bench(), a = b.fill(8); const here = list => { for (const p of list) if (p.v.d.box === 'here') p.do('here'); };
  a[1].do('start'); ok(!a[0].v.d.calling, 'only the key holder starts'); a[0].do('start'); ok(a[0].v.d.box !== 'here' && a.slice(1).every(p => p.v.d.box === 'here'), 'everybody else is asked'); here(a); ok(a.every(p => p.v.s === 'role'), 'all there: the cards are dealt at once');
  b = bench(); a = b.fill(8); a[0].do('start'); here(a.slice(0, 7)); ok(a[0].v.d.box === undefined, 'no question before 20 seconds'); b.pass(ROOM.roll + 100); ok(a[0].v.d.box === 'missing' && a[0].v.d.boxData.names.join() === a[7].name && a[7].v.d.box === 'here', 'the key holder sees who is missing');
  a[0].do('wait'); ok(a[0].v.d.box === undefined && a[0].v.d.calling, 'wait asks for another 20 seconds'); b.pass(ROOM.roll + 100); ok(a[0].v.d.box === 'missing', 'asked again'); a[0].do('without');
  ok(a.slice(0, 7).every(p => p.v.s === 'role') && total(a[0].v.d.counts) === 7, 'start without: 7 cards'); ok(a[7].v.s === 'enter' && a[7].v.d.member && a[7].v.d.playing.of === 7, 'who is left out keeps the place and sees that a game is on');
  a[7].enter('Another'); ok(a[7].v.s === 'enter' && !a[7].no.length, 'may still change the name'); for (const p of a.slice(0, 4)) p.do('stop'); ok(a[7].v.s === 'room' && a[7].v.d.players.length === 8, 'and is in the room again after the game');
  b = bench(); a = b.fill(7); a[0].do('start'); here(a.slice(0, 6)); b.pass(ROOM.roll + 100); ok(a[0].v.d.box === 'missing', 'missing'); b.pass(ROOM.roll + 100); ok(!a[0].v.d.calling && !a[0].v.d.box && a[6].v.d.box === undefined, 'no answer of the key holder: back in the room');
  a[0].do('start'); here(a.slice(0, 5)); b.pass(ROOM.roll + 100); ok(!a[0].v.d.calling && a.every(p => p.v.s === 'room'), 'fewer than 6: back in the room');
  a[0].do('start'); here(a.slice(0, 6)); b.hang(a[6]); b.pass(ROOM.roll + 100); ok(a[0].v.d.box === 'missing', 'somebody drops during the call'); b.dial(a[6]); ok(a[6].v.d.box === 'here', 'and is asked when back'); a[6].do('here'); ok(a.every(p => p.v.s === 'role'), 'and the game starts with everybody');
  b = bench(); a = b.fill(7); b.hang(a[6]); b.pass(ROOM.away - 10000); a.slice(0, 6).forEach(p => p.do('x')); a[0].do('start'); here(a.slice(0, 6)); b.pass(11000); ok(a[0].v.s === 'role' || (a[0].v.d.box === 'missing' ? a[0].v.d.boxData.names.length > 0 : true), 'the missing one leaves the list during the call: the question names nobody');
  b = bench(); a = b.fill(5); a[0].do('start'); ok(!a[0].v.d.calling, 'five cannot start');
});
job('the key', ok => {
  const b = bench(), a = b.fill(7), host = () => a.find(p => !p.shut).v.d.host;
  ok(host() === 0, 'the first has the key'); a[2].do('ask'); ok(a[0].v.d.box === 'asked' && a[0].v.d.boxData.name === a[2].name, 'the holder is asked'); a[0].do('hold'); b.pass(ROOM.key + 100); ok(host() === 0, 'kept');
  a[3].do('ask'); ok(a[3].no.includes('asked') && !a[0].v.d.box, 'only once a minute'); b.pass(ROOM.again); a[3].do('ask'); b.pass(ROOM.key + 100); ok(host() === 3, 'no answer: the key moves');
  a[3].do('give', 5); ok(host() === 5, 'given away'); a[3].do('give', 1); ok(host() === 5, 'only the holder gives'); b.hang(a[1]); a[5].do('give', 1); ok(host() === 5, 'not to somebody who is away');
  b.hang(a[5]); b.pass(ROOM.away - 1000); ok(a[0].v.d.players.length === 6 || a[0].v.d.players.length === 7, 'still on the list'); b.pass(2000); ok(a[0].v.d.players.length === 5 && host() === 0, 'the holder is off the list: the key goes to the first');
  b.dial(a[5]); ok(a[5].v.s === 'enter' && !a[5].v.d.member, 'the old token does not count any more'); a[5].enter(); ok(a[5].v.s === 'room' && a[5].v.d.me === 5, 'and walks in again at the end of the list');
});
job('sending somebody out of the room', ok => {
  let b = bench(), a = b.fill(8); const d = () => a[0].v.d, names = () => d().players.map(p => p.name), out = (p, k, name = a[k].name) => p.tell({ t: 'do', do: 'kick', seat: k, name });
  out(a[1], 2); ok(names().length === 8, 'only the key holder sends out'); out(a[0], 0); ok(names().length === 8 && d().host === 0, 'not oneself'); for (const [seat, name] of [[99, 'x'], [-1, 'x'], ['2', a[2].name], [2, undefined], [2, a[3].name]]) a[0].tell({ t: 'do', do: 'kick', seat, name }); ok(names().length === 8, 'an odd number, or a place that now belongs to somebody else, does nothing');
  b.hang(a[7]); out(a[0], 7); ok(names().length === 7 && !names().includes(a[7].name), 'somebody away is off the list at once'); b.dial(a[7]); ok(a[7].v.s === 'enter' && !a[7].v.d.member, 'the old token does not count any more');
  out(a[0], 2); ok(names().length === 6 && !names().includes(a[2].name), 'somebody who is there is off the list too'); ok(a[2].v.s === 'enter' && !a[2].v.d.member && a[2].no.includes('sent') && !a[2].shut, 'stands at the door and is told why'); ok(a.slice(0, 7).filter(p => p.no.includes('sent')).length === 1, 'nobody else is told');
  { const n = a[7].no.length; ok(a[7].no.includes('sent'), 'sent out while away: told on coming back'); b.hang(a[7]); b.dial(a[7]); ok(a[7].no.length === n, 'but only once'); }
  a[2].enter(); ok(a[2].v.s === 'room' && a[2].v.d.me === 6 && names().length === 7, 'and may walk in again, at the end of the list');
  a[1].do('ask'); ok(d().box === 'asked', 'somebody asks for the key'); out(a[0], 1); ok(!d().box && d().host === 0, 'sent out: the question is gone and the key stays');
  b = bench(); a = b.fill(8); a[0].do('start'); for (const p of a.slice(1, 7)) p.do('here'); out(a[0], 7); ok(a.slice(0, 7).every(p => p.v.s === 'role' && p.v.d.stop === null) && a[7].v.s === 'enter', 'the last one who does not answer is sent out: the game starts');
  out(a[0], 3); ok(b.room.S.list.length === 7 && a[3].v.s === 'role', 'never during a game');
});
job('away for two minutes, empty for thirty', ok => {
  const b = bench(), a = b.fill(6); b.hang(a[5]); ok(a[0].v.d.players[5].out === true, 'a dark window'); b.pass(1.9 * MIN); ok(a[0].v.d.players.length === 6, 'still on the list just before 2 minutes'); b.dial(a[5]); ok(a[5].v.s === 'room' && !a[0].v.d.players[5].out, 'and back in the same place'); b.hang(a[5]); b.pass(2 * MIN + 100); ok(a[0].v.d.players.length === 5, 'gone after 2');
  b.start(a.slice(0, 5)); const s = b.dial(new Phone('Six')); s.enter(); b.start([...a.slice(0, 5), s]); ok(s.v.s === 'role', 'a game'); for (const p of [...a.slice(0, 5), s]) b.hang(p); b.pass(29 * MIN); b.dial(s); ok(s.v.s === 'role', 'the game is still there after 29 minutes'); b.hang(s); b.pass(30 * MIN + 100); b.dial(s); ok(s.v.s === 'enter' && s.v.d.inside === 0 && !s.v.d.playing, 'empty after 30'); ok(b.kept.size === 0, 'the chat is forgotten');
  const c = bench(), x = c.fill(3); x[0].c.seen = c.t; c.pass(2 * MIN); x[1].tell({ t: 'do', do: 'x' }); ok(x[1].v.d.players[0].out === true, 'a silent phone counts as away'); 
  const e = bench(), y = e.fill(2); y[0].c.seen = e.t; e.pass(2 * MIN); ok(y[1].v.d.players[0].out === true, 'a silent phone counts as away without anybody doing anything');
});
job('nobody there: the clock stands still', ok => {
  const b = bench(), a = b.fill(6); b.start(a); a.forEach(p => p.do('ready')); ok(a[0].v.s !== 'role', 'night 1'); b.pass(20000); const left = a[0].v.ends - b.t, n = a[0].v.n; for (const p of a) b.hang(p); b.pass(20 * MIN); b.dial(a[2]);
  ok(a[2].v.n === n && Math.abs(a[2].v.ends - b.t - left) < 5, `the same step with the time that was left (${a[2].v.ends - b.t} instead of ${left})`); b.pass(left + 100); ok(a[2].v.n > n, 'and it goes on');
});
job('the sign on a lost window, only by day', ok => {
  const b = bench(), a = b.fill(6); b.start(a); a.forEach(p => p.do('ready')); b.hang(a[5]); const got = a[0].got; b.pass(3000); ok(a[0].got === got, 'at night nobody gets a message because of a lost connection');
  ok(b.until(() => ['talk', 'asleep'].includes(a[0].v.s)), 'the talk opens'); const sign = () => { const p = a[0].v.d.players[5]; return p.lost; }; ok(!sign(), 'no sign at the start of the day'); b.pass(59000); ok(!sign(), 'none after 59 seconds'); b.pass(2000); ok(sign() === true, 'a sign after a minute'); b.dial(a[5]); ok(!sign(), 'gone when back');
  b.hang(a[5]); b.pass(61000); const p = () => a[0].v.d.players[5]; if (a[0].v.d.day === 1 && b.room.S.game.step === 'talk') { ok(p().lost && !p().bot, 'left by day: first the sign'); b.pass(60000); if (b.room.S.game.step === 'talk') ok(p().bot && !p().lost, 'and after 2 minutes the tag of a bot'); }
  const c = bench(), z = c.fill(6); c.start(z); z.forEach(p => p.do('ready')); c.hang(z[5]); c.until(() => ['talk', 'asleep'].includes(z[0].v.s)); c.pass(59000); for (const x of c.conns) Object.assign(x, { me: null, ok: false, last: undefined }, x.kept); c.pass(2000); // online a quiet room is put to sleep, and what is only in memory is gone
  ok(z[0].v.d.players[5].lost === true, 'a sign after a minute, also if the room was put to sleep in between');
});
job('at night nobody gets a message when somebody else acts', ok => {
  for (const slept of [false, true]) { // online a quiet room is put to sleep after some seconds, and what is only in memory is gone
    const b = bench(), a = b.fill(9); b.start(a); a.forEach(p => p.do('ready')); b.pass(15000); if (slept) for (const x of b.conns) Object.assign(x, { me: null, ok: false, last: undefined }, x.kept);
    const one = a.find(p => p.v.s === 'pick'), got = a.map(p => p.got); if (!ok(one, 'somebody chooses alone')) continue; one.answer();
    const told = a.filter((p, k) => p.got !== got[k]); ok(told.length === 1 && told[0] === one, `${slept ? 'after a sleep of the server ' : ''}${told.length} of 9 phones get a message when one player acts`);
  }
});
job('stopping a game', ok => {
  const b = bench(), a = b.fill(7); b.start(a); a[0].do('stop'); ok(a.every(p => same(p.v.d.stop, [1, 7])) && a[0].v.d.stopping && !a[1].v.d.stopping, 'one of seven'); a[0].do('stop'); ok(a[1].v.d.stop === null, 'taken back');
  for (const p of a.slice(0, 3)) p.do('stop'); ok(a[0].v.s === 'role', 'three of seven are not enough'); a[3].do('stop'); ok(a.every(p => p.v.s === 'end' && p.v.d.winner === '' && p.v.d.players.every(q => q.role)), 'four of seven end it, with all cards');
  b.start(a); a[0].do('stop'); a.forEach(p => p.do('ready')); ok(!a[1].v.d.stop, 'zero again at night');
  const c = bench(), z = c.fill(7); c.start(z); c.hang(z[6]); c.pass(100000); z[0].do('stop'); ok(same(z[1].v.d.stop, [1, 7]), 'one of seven at night'); c.pass(25000); ok(same(z[1].v.d.stop, [1, 7]), `at night the line about stopping gives away a lost connection: 1 of 7 became ${z[1].v.d.stop.join(' of ')} without a tap`);
});
/* one phone drops and comes back in every kind of step */
job('coming back in every kind of step, with the chat', ok => {
  const seen = new Set();
  for (let round = 0; round < 6; round++) {
    const b = bench(), a = b.fill(12); a.forEach(p => { p.bot = p.lazy = true; }); b.start(a); let n = 0;
    while (a[0].v.s !== 'end' && n++ < 400) {
      const kind = b.room.S.game.step + ' ' + a.map(p => p.v.s).sort().filter((x, k, l) => x !== l[k - 1]).join('+');
      if (!seen.has(kind)) { seen.add(kind); for (const p of a) { const was = JSON.stringify([p.v.s, p.v.d, p.v.n, p.v.ends]), chat = JSON.stringify(p.chat), w = JSON.stringify(p.whispers.filter(l => l.r === b.room.S.game.round)), pack = b.room.S.game.step === 'night' && b.room.S.game.night.pack.includes(p.v.d.me); b.hang(p); p.v = null; p.chat = []; p.whispers = []; b.dial(p); ok(p.v && JSON.stringify([p.v.s, p.v.d, p.v.n, p.v.ends]) === was, `${kind}: another view after coming back`); ok(JSON.stringify(p.chat) === chat, `${kind}: another chat after coming back`); if (pack) ok(JSON.stringify(p.whispers) === w, `${kind}: other whispers after coming back`); else ok(!p.whispers.length, `${kind}: whispers for somebody else`); } }
      b.pass(b.at ? Math.max(1, b.at - b.t) : 1000);
    }
    ok(a.every(p => p.v.s === 'end'), 'the game ends'); const p = a[3], e = JSON.stringify(p.v.d); b.hang(p); b.dial(p); ok(JSON.stringify(p.v.d) === e && p.chat.length > 0, 'the end screen and the chat are there after coming back');
  }
  ok(['cards', 'night', 'late', 'event', 'answer', 'news', 'talk', 'vote', 'result'].every(s => [...seen].some(k => k.startsWith(s))), 'all kinds of steps were seen: ' + [...seen].map(k => k.split(' ')[0]).join());
});
job('the seat code', ok => {
  const b = bench(), a = b.fill(6); b.start(a); const code = a[2].v.d.code, x = b.dial(new Phone('New'), null, '9'); ok(/^[A-HJKMNP-Z2-9]{6}$/.test(code), 'six clear characters'); ok(new Set(a.map(p => p.v.d.code)).size === 6, 'all different');
  x.tell({ t: 'back', code: ` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)} ` }); ok(x.v.s === 'role' && x.v.d.me === 2 && x.token === a[2].token, 'the code opens the seat'); ok(a[2].moved === 1 && a[2].shut, 'the old phone is told'); a[2].tell({ t: 'do', do: 'ready', n: 1 }); ok(!x.v.d.ready, 'and cannot act any more');
  b.dial(a[2]); ok(a[2].v.s === 'role' && x.moved === 1, 'Play here takes it back');
  const y = b.dial(new Phone('Thief'), null, '7'); for (let k = 0; k < 6; k++) { y.tell({ t: 'back', code: 'WRONG' + k }); b.t += 1000; } ok(same(y.no, ['code', 'code', 'code', 'code', 'code', 'many']), 'five wrong codes, then a pause: ' + y.no); y.no = []; y.tell({ t: 'back', code }); ok(y.no[0] === 'many' && y.v.s === 'enter', 'also with the right code'); b.pass(MIN); y.tell({ t: 'back', code }); ok(y.v.s !== 'enter' && y.v.d.me === 2, 'a minute later it works');
  const g = JSON.stringify(b.room.S.game.ids); a[0].enter('Other'); ok(JSON.stringify(b.room.S.game.ids) === g && b.room.S.list[0].name === a[0].name, 'no new name during the game');
});
job('a restart of the server in the middle', ok => {
  for (const stage of ['room', 'cards', 'night', 'talk', 'vote', 'end']) {
    const b = bench(), a = b.fill(9); a.forEach(p => { p.bot = !['room', 'cards'].includes(stage); p.lazy = stage === 'vote'; }); if (stage !== 'room') { b.start(a); b.until(() => (stage === 'end' ? !b.room.S.game : b.room.S.game.step === stage)); }
    const was = a.map(p => [p.v.s, p.v.d.me, p.v.n, p.v.d.role]), chat = a[1].chat.length, c = bench(JSON.parse(b.state), b.t + 3000); c.kept = new Map(b.kept); const io = c.room.io; io.lines = () => [...c.kept.keys()].sort().map(k => c.kept.get(k)); io.line = (id, s) => c.kept.set(id, s);
    c.room.tick(); for (const p of a) { p.v = null; c.dial(p); }
    ok(a.every(p => p.v), `${stage}: everybody is back`); if (!a.every(p => p.v)) continue; ok(a.every((p, k) => stage === 'night' || (p.v.s === was[k][0] && p.v.d.me === was[k][1])), `${stage}: the same screens`); ok(a.every((p, k) => p.v.d.role === was[k][3]), `${stage}: the same cards`); ok(a[1].chat.length >= chat, `${stage}: the chat is there`);
    if (['night', 'talk', 'vote'].includes(stage)) { ok(c.until(() => a.every(p => p.v.s === 'end')), `${stage}: the game goes on to its end`); }
  }
  const b = bench(), a = b.fill(7), c = bench(JSON.parse(b.state), b.t + 1000); c.room.tick(); for (const p of a.slice(0, 6)) c.dial(p); c.pass(11 * MIN); a[0].do('x'); ok(a[0].v.d.players.length === 6, 'who does not come back after a restart is off the list after two minutes');
  const d = bench(), e = d.fill(7); d.start(e); const f = bench(JSON.parse(d.state), d.t + 1000); f.room.tick(); f.dial(e[0]); e[0].do('stop'); ok(e[0].v.s !== 'end', 'after a restart the first who is back cannot stop the game alone');
  const g = bench(), h = g.fill(7); g.start(h); const i = bench(JSON.parse(g.state), g.t + 1000); i.room.tick(); i.pass(20 * MIN); ok(i.room.S.game && i.room.S.game.step === 'cards', 'after a restart with nobody there the clock stands still');
});

/* ---------- with real connections ---------- */
const evening = (size, speed) => job(`an evening with ${size} phones, two games`, async ok => {
  const srv = await open(speed);
  try {
    const a = await fill(srv, size); ok(a.every(p => p.v.s === 'room' && p.v.d.host === 0) && sorted(a[0].v.d.counts) === sorted(suggest(size)), 'everybody is in the room, with the suggested mix'); a[0].tell({ t: 'minutes', minutes: 1 });
    for (let game = 1; game <= 2; game++) {
      a.forEach(p => { p.bot = true; p.chat = []; }); a[0].do('start'); ok(await until(() => a.every(p => p.v.n > 0)), `game ${game} starts, also for those who never closed the end screen`);
      const cards = {}; for (const p of a) cards[p.v.d.role] = (cards[p.v.d.role] || 0) + 1; ok(sorted(cards) === sorted(a[0].v.d.counts) || a.some(p => p.v.d.role === 'medium'), 'the cards are the mix');
      const door = new Phone('Late'); await dial(srv, door); door.enter(); await until(() => door.no.length); ok(door.v.s === 'enter' && door.v.d.playing && door.no[0] === 'playing', 'a late comer stays at the door'); let drops = 0, back = 0; const stop = Date.now() + 14000;
      while (a.some(p => !p.v || p.v.s !== 'end') && Date.now() < stop) { if (game === 2 && drops < 25) { const p = any(a); if (!p.shut && p.v.s !== 'end') { drops++; hang(p); await wait(Math.random() * 20); const n = p.v.n; await dial(srv, p); if (p.v.n >= n || p.v.s === 'end') back++; } } await wait(10); }
      ok(a.every(p => p.v.s === 'end'), `game ${game} ends (${a.map(p => p.v.s).filter((s, k, l) => l.indexOf(s) === k)})`); ok(back === drops, `${drops - back} of ${drops} did not get their seat back`);
      ok(a.every(p => p.v.d.players && p.v.d.players.length === size && p.v.d.winner === a[0].v.d.winner && words.say(p.v.d.why) && same(p.v.d.why, a[0].v.d.why)), 'the same end for everybody'); ok(a.every(p => same(p.chat, a[0].chat)) && a[0].chat.some(l => l.note), `the same chat for everybody (${a.map(p => p.chat.length)})`);
      ok(await until(() => door.v.s === 'enter' && !door.v.d.playing), 'the door opens again'); const secret = a.map(p => p.token); ok(![...a, door].some(p => p.all.some(t => secret.some(s => t.includes(s) && !(t.startsWith('{"t":"you"') && s === p.token)))), 'nobody is sent the token of somebody else'); hang(door);
      a.forEach(p => { p.bot = false; }); a.slice(0, size - 2).forEach(p => p.do('replay')); ok(await until(() => a.slice(0, size - 2).every(p => p.v.s === 'room')) && a[size - 1].v.s === 'end', 'Play again closes the end screen only for those who press it');
    }
  } finally { srv.close(); }
});
evening(6, 150); evening(12, 200); evening(27, 200);
job('the local server: too many messages, moved, away', async ok => {
  const srv = await open(400);
  try {
    const a = await fill(srv, 7), x = a[6]; for (let k = 0; k < 400; k++) x.tell({ t: 'do', do: 'x' }); ok(await until(() => x.shut), 'too many messages: disconnected'); ok(await until(() => a[0].v.d.players.find(p => p.name === x.name)?.out), 'and shown as away'); await wait(ROOM.away / 400 + 300); a[0].do('x'); await wait(50); ok(a[0].v.d.players.length === 6, 'and off the list after two minutes');
    const twin = new Phone('Twin'); await dial(srv, twin, a[1].token); ok(await until(() => a[1].moved === 1 && a[1].shut), 'the older page is told and closed'); ok(twin.v.s === 'room' && twin.v.d.me === 1, 'the newer one plays');
    const big = new Phone('Big'); await dial(srv, big); big.out('x'.repeat(3000)); ok(await until(() => big.shut), 'too long a message: disconnected');
    const web = async (p, want) => { const r = await fetch(`http://127.0.0.1:${srv.port}${p}`); const t = await r.text(); ok(r.status === want, `${p} gives ${r.status}`); return t; }; await web('/ok', 200); await web('/server/local.js', 404); await web('/assets/..%2fserver%2flocal.js', 404); await web('/assets/roles.js', 200); const before = crashes.length; await fetch(`http://127.0.0.1:${srv.port}/%`, { signal: AbortSignal.timeout(500) }).catch(() => {}); ok(crashes.length === before, `the address /% stops the whole server: ${crashes.slice(before)}`);
  } finally { srv.close(); }
});
job('the last phone is thrown out: the clock and the empty room', async ok => {
  const srv = await open(3000); srv.beat = 5;
  try { const p = new Phone('Solo'); await dial(srv, p); p.enter(); await until(() => p.v.s === 'room'); for (let k = 0; k < 400; k++) p.tell({ t: 'do', do: 'x' }); ok(await until(() => p.shut), 'too many messages: disconnected'); await wait(ROOM.empty / 3000 + 400); const q = new Phone('Next'); await dial(srv, q); ok(q.v.d.inside === 0, 'thirty minutes with nobody: the room is empty'); } finally { srv.close(); }
});

job('the local server, fast: phones that send a sign of life every 25 seconds', async ok => {
  const srv = await open(10); srv.beat = 25000;
  try { const a = await fill(srv, 2); await wait(6500); a[1].tell({ t: 'minutes', minutes: 3 }); await wait(200); ok(!a[0].shut, 'a quiet page is thrown out after 6 seconds'); } finally { srv.close(); }
});

const only = process.argv[2], quick = jobs.filter(j => (!only || j[0].includes(only)));
for (const [title, fn] of quick.filter(j => !/phones|local server|last phone/.test(j[0]))) await group(title, fn);
await Promise.all(quick.filter(j => /phones|local server|last phone/.test(j[0])).map(([title, fn]) => group(title, fn)));
if (crashes.length) console.log('Errors that would have stopped the local server: ' + crashes.join('; '));
console.log(failed ? `${failed} groups failed` : 'All groups passed'); process.exit(failed ? 1 : 0);
