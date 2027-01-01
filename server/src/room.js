/* Believers vs Priests: the one room. Who is inside, who has the key, the clock, the chat, and which phone gets which message.
 * It knows nothing about Cloudflare. worker.js (online) and ../local.js (on your own computer) hand it an "io":
 *   now() ms · rnd(n) whole number below n · token() long random text · conns() all open connections · send(c, text) · drop(c) · seen(c) last sign of life
 *   save(text) the whole state · line(id, text) one chat line · lines() all of them · clear() forget the chat · wipe() forget everything · wake(ms) call tick() then
 * A connection c has c.me (the member it belongs to, or null), c.ok (it has said hello), c.ip, c.last (a sign for the last view it got), and c.keep(), which stores these four. */
import roles from '../../assets/roles.js';
import { TIMES, LEAST, MOST, DECK, MAX, adapt, wrong, suggest, deal, act, over, stop, awake, settled, least, PACE, pace } from './rules.js';
import { view, watching, ending } from './views.js';
import { NAMES, need, choose } from './bots.js';

const SEC = 1000, OLDEST = 2, CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0, O, 1, I, L
export const ROOM = { away: 120 * SEC, bot: 120 * SEC, empty: 1800 * SEC, roll: 20 * SEC, key: 20 * SEC, again: 60 * SEC, sign: 60 * SEC, near: 120 * SEC, silent: 60 * SEC };
const clean = (s, max) => [...(typeof s === 'string' ? s : '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim();
const alike = s => s.normalize('NFKD').toLowerCase().replace(/[\p{Mn}\p{Cf}\s\p{P}\u115f\u1160\u2800\u3164\uffa0]/gu, ''); // Ben, ben and B.e.n are the same name
const TAKEN = new Set(['you', 'nobody', 'saul', 'medium', '你', '无人', '扫罗', ...Object.values(roles.ROLES).flatMap(r => [alike(r.name), alike(r.zh.name)])]);
const SENT = '{"t":"no","why":"sent"}';
const fresh = () => ({ v: 1, list: [], key: null, mix: null, minutes: 5, roll: null, want: null, asked: 0, game: null, done: null, lines: 0, whispers: 0, empty: 0, set: [], watch: false, note: '' });

const mark = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36); }; // a short sign for a long text

export class Room {
  constructor(io, saved) { this.io = io; this.S = saved && saved.v === 1 ? saved : fresh(); this.tries = new Map(); }

  /* ---------- small questions ---------- */
  of(c) { return (c.me && this.S.list.find(m => m.id === c.me)) || null; }
  on(id) { return this.io.conns().some(c => c.me === id); }
  people() { return this.S.game.ids.filter(id => { const m = this.S.list.find(x => x.id === id); return m && !m.bot; }); } // the seats of a game that belong to a person, there or not
  played(k) { const m = this.S.list.find(x => x.id === this.S.game.ids[k]); return !!m && (!!m.bot || (m.off > 0 && !this.on(m.id) && this.io.now() - m.off >= ROOM.bot)); } // a bot acts for this seat: it is one, or it plays for somebody who has left
  missed(m, ms) { return this.io.now() - Math.max(m.off, this.S.game.day || 0) >= ms; } // away for so long since this day began: nothing by day may tell who was already away at night
  open(k) { const m = this.S.list.find(x => x.id === this.S.game.ids[k]); return this.played(k) && (!!m.bot || this.missed(m, ROOM.bot)); } // everybody may know by day that a bot plays here
  seat(m) { return m && this.S.game ? this.S.game.ids.indexOf(m.id) : -1; }
  watches(m) { return !!m && !!this.S.game && this.S.game.watch === m.id; } // the spectator of the running game
  players() { const S = this.S; return S.watch ? S.list.filter(m => m.id !== S.key) : S.list; } // in the room: everybody who gets a card in the next game
  size() { return Math.max(LEAST, this.players().length); }
  mix() { return this.S.mix || suggest(this.size()); }
  enough(who) { return who.length >= LEAST && who.some(m => !m.bot); } // a game needs at least one person, or its clock would stand still
  here() { return this.players().filter(m => this.S.roll.yes.includes(m.id)); }
  near() { const now = this.io.now(); return this.S.game.ids.filter(id => { const m = this.S.list.find(x => x.id === id); return m && !m.bot && (this.on(id) || now - m.off < ROOM.near); }); } // had a connection during the last 2 minutes

  /* ---------- what a phone sees ---------- */
  see(c) {
    const S = this.S, g = S.game, m = this.of(c), i = this.seat(m), now = this.io.now(), playing = g ? { day: g.round, awake: awake(g).length, of: g.seats.length } : null;
    const box = !m || i >= 0 ? {} : this.box(m);
    if (i >= 0 || this.watches(m)) {
      const day = g.step === 'talk' || g.step === 'vote', lost = !day ? [] : g.ids.map((id, k) => k).filter(k => { const x = S.list.find(y => y.id === g.ids[k]); return x && !x.bot && !this.on(x.id) && this.missed(x, ROOM.sign); }), bots = g.ids.map((id, k) => k).filter(k => S.list.some(x => x.id === g.ids[k] && x.bot) || (lost.includes(k) && this.open(k)));
      const [s, d] = i < 0 ? watching(g, { lost: lost.filter(k => !bots.includes(k)), bots }) : view(g, i, { code: g.codes[i], stop: g.stop.length ? [g.stop.length, this.people().length] : null, stopping: g.stop.includes(i), lost: lost.filter(k => !bots.includes(k)), bots });
      return { s, d, n: g.n, ends: g.ends, len: g.len * SEC };
    }
    if (m && m.fin != null && S.done) return { s: 'end', d: { ...ending(S.done, m.fin), ...box }, n: 0 };
    if (!m || g) return { s: 'enter', d: { inside: S.list.length, full: !m && S.list.length >= MOST && !S.list.some(x => x.bot), playing, member: !!m, ...box }, n: 0 };
    const mine = m.id === S.key, set = id => (mine && this.set().find(x => x.id === id)) || null; // which cards are set, only the key holder may know
    return { s: 'room', d: { players: S.list.map(x => ({ name: x.name, look: x.look, ...(x.bot ? { bot: true } : this.on(x.id) ? {} : { out: true }), ...(x.id === S.key ? { tag: 'key', ...(S.watch ? { watch: true } : {}) } : {}), ...(set(x.id) ? { set: set(x.id).role } : {}) })), plays: this.players().length, ...(mine && S.note ? { note: S.note } : {}), me: S.list.indexOf(m), host: S.list.findIndex(x => x.id === S.key), counts: this.mix(), wrong: this.wrong(), own: !!S.mix, minutes: S.minutes, pace: pace(S), calling: !!S.roll, asking: S.want ? S.want.id === m.id || (S.list.find(x => x.id === S.want.id) || {}).name : '', ...box }, n: 0 };
  }
  wrong() { return wrong(this.mix(), this.size()); }
  box(m) {
    const S = this.S, r = S.roll, name = id => (S.list.find(x => x.id === id) || {}).name;
    if (r && !r.yes.includes(m.id) && this.players().includes(m)) return { box: 'here' };
    if (r && r.ask && m.id === S.key) return { box: 'missing', boxData: { names: this.players().filter(x => !r.yes.includes(x.id)).map(x => x.name) } };
    if (S.want && m.id === S.key) return { box: 'asked', boxData: { name: name(S.want.id) } };
    return {};
  }

  /* ---------- everything that happens goes through here ---------- */
  run(fn) {
    const io = this.io;
    this.due(); if (fn) fn(); this.play(); this.tidy(); io.save(JSON.stringify(this.S)); // saved before anybody is told
    for (const c of io.conns()) { if (!c.ok) continue; const v = JSON.stringify(this.see(c)), h = mark(v); if (h !== c.last) { io.send(c, `{"t":"view","now":${io.now()},${v.slice(1)}`); c.last = h; c.keep(); } } // c.last also survives a sleep of the server: nobody misses a change, and nobody gets a message for nothing
    io.wake(this.next());
  }
  tick() { this.run(); }

  due() {
    const S = this.S, now = this.io.now();
    for (const c of this.io.conns()) if (now - this.io.seen(c) > ROOM.silent) { this.io.drop(c); this.gone(c); }
    for (const m of S.list) if (!m.bot && !m.off && !this.on(m.id)) m.off = now; // a restart of the server cuts all connections without a word
    if (S.list.length && !S.empty && !this.io.conns().some(c => c.me)) S.empty = now;
    this.stand();
    if (S.want && now >= S.want.ends) { if (S.list.some(m => m.id === S.want.id)) S.key = S.want.id; S.want = null; }
    if (S.roll && now >= S.roll.ends) this.rollOver();
    while (S.game && S.game.ends && now >= S.game.ends) this.step(() => over(S.game));
    for (const m of [...S.list]) if (!S.game && m.off && now - m.off >= ROOM.away) this.leave(m);
    if (S.empty && now - S.empty >= ROOM.empty) { this.S = fresh(); this.io.wipe(); }
  }
  next() {
    const S = this.S, t = [], g = S.game, now = this.io.now();
    for (const c of this.io.conns()) if (c.me) t.push(this.io.seen(c) + ROOM.silent + SEC); // a phone can fall silent without a word
    if (S.want) t.push(S.want.ends); if (S.roll) t.push(S.roll.ends); if (S.empty) t.push(S.empty + ROOM.empty); else if (S.list.length) t.push((Math.floor(now / ROOM.empty) + 2) * ROOM.empty); // looks again some time later, in case a restart has cut everybody
    if (g) { if (g.ends) t.push(g.ends); if (g.step === 'talk' || g.step === 'vote') for (const m of S.list) if (m.off && g.ids.includes(m.id)) { const at = Math.max(m.off, g.day || 0); for (const x of [at + ROOM.sign, at + ROOM.bot]) if (x > now) t.push(x); }
      for (const k in g.mind) if (g.mind[k].at) t.push(g.mind[k].at); if (g.ends) for (const m of S.list) if (m.off && m.off + ROOM.bot > now && g.ids.includes(m.id)) t.push(m.off + ROOM.bot); } else for (const m of S.list) if (m.off) t.push(m.off + ROOM.away);
    return t.length ? Math.max(now + 50, Math.min(...t)) : null;
  }
  tidy() { // the key always has an owner, and the Believers of a changed mix follow the number of people
    const S = this.S; if (!S.game && !S.list.some(m => !m.bot)) S.list = []; // bots do not stay alone
    this.holder();
    if (S.want && (!S.list.some(m => m.id === S.want.id) || S.want.id === S.key)) S.want = null;
    const n = this.size();
    if (S.mix && S.n !== n) S.mix = adapt(S.mix, n);
    S.n = n;
    if (!S.game && this.set().length) { const all = S.set.filter(x => S.list.some(m => m.id === x.id)), keep = this.fitting(all, this.mix()); if (keep.length < all.length) S.note = { k: 'room.unset' }; S.set = keep; }
  }

  /* ---------- the cards that the key holder sets, and the spectator ---------- */
  set() { return this.S.set || (this.S.set = []); } // [{ id, role }] in the order they were set; a room saved by an older version has none
  fitting(cards, mix) { const n = {}; return cards.filter(x => (n[x.role] = (n[x.role] || 0) + 1) <= (mix[x.role] || 0)); } // those that were set last go first
  forget() { const S = this.S; S.set = []; S.watch = false; S.note = ''; }
  holder() { // the key always has an owner, and what was set goes when it moves, whichever way: nobody may set cards, pass the key on, and play with what they know
    const S = this.S; if (!S.list.some(m => m.id === S.key)) S.key = (S.list.find(m => !m.bot) || { id: null }).id;
    if (S.setBy !== S.key) { this.forget(); S.setBy = S.key; }
  }
  setCard(x, role, own) {
    const S = this.S; if (role !== '' && (!DECK.includes(role) || this.set().filter(y => y.role === role && y.id !== x.id).length >= (this.mix()[role] || 0))) return;
    S.note = ''; S.set = this.set().filter(y => y.id !== x.id); if (role) S.set.push({ id: x.id, role }); if (own) S.watch = false; // a card of one's own, or one by chance, means playing
  }

  /* ---------- the bots ---------- */
  play() { // whatever a bot does goes through handle(), like a message from a phone
    const g = this.S.game, now = this.io.now(); if (!g) return; if (!g.ends) { g.mind = {}; return; } // nobody is there: they wait too
    const mind = g.mind = g.mind || {}, seats = g.ids.map((id, k) => k), pals = k => (g.night && g.night.pack.includes(k) ? g.night.pack : []);
    for (const k of seats) if (mind[k] && mind[k].at && mind[k].at <= now && this.played(k) && this.S.game === g) {
      const v = view(g, k), n = g.n, c = { me: g.ids[k], ok: true, bot: true, keep() {} }; mind[k].at = 0; if (mind[k].key !== this.wish(k, v)) continue;
      if (need(v) === 'say') { const s = g.spoke[k]; g.spoke[k] = [g.round, s && s[0] === g.round ? s[1] + 1 : 1]; }
      for (const a of choose(v, pals(k), n => this.io.rnd(n))) this.handle(c, { ...a, n }, now);
    }
    if (this.S.game !== g) return; this.follow();
    for (const k of seats) { // when each of them will act next
      const key = this.played(k) ? this.wish(k, view(g, k)) : ''; if (!key) { delete mind[k]; continue; } if (mind[k] && mind[k].key === key) continue;
      const [from, to] = g.step === 'talk' ? [5, 60] : [4, 15], wait = Math.min((from * SEC + this.io.rnd((to - from) * SEC)), (g.ends - now) * 0.7); mind[k] = { key, at: Math.ceil((now + wait) / 1000) * 1000 }; // whole seconds: several act in one go, and are saved once
    }
  }
  wish(k, v) { // what this seat wants to do, with a sign that it is still the same thing
    const g = this.S.game, what = need(v); if (!what || ((what === 'say' || what === 'vote') && !this.open(k))) return ''; if (what !== 'say') return g.n + what;
    const s = (g.spoke = g.spoke || {})[k], n = s && s[0] === g.round ? s[1] : 0; return n < 2 ? g.n + what + n : '';
  }
  follow() { // bots never hold up the vote: they are ready when more than half of the people who are awake are
    const g = this.S.game; if (g.step !== 'talk') return; const live = awake(g), bots = live.filter(k => this.open(k)), people = live.filter(k => !bots.includes(k));
    if (people.length ? people.filter(k => g.ready.includes(k)).length * 2 > people.length : bots.every(k => !this.wish(k, view(g, k)))) for (const k of bots) if (!g.ready.includes(k)) this.step(() => act(g, k, { do: 'vote' }));
  }
  addBot() {
    const S = this.S, io = this.io, free = NAMES.filter(n => !S.list.some(x => alike(x.name) === alike(n))); if (S.list.length >= MOST || !free.length) return;
    S.list.push({ id: io.token().slice(0, 12), token: io.token(), name: free[io.rnd(free.length)], look: io.rnd(28), off: 0, fin: null, bot: true });
  }

  /* ---------- one step of the game ---------- */
  step(fn) {
    const S = this.S, g = S.game, n = g.n, last = g.last, now = this.io.now(), ok = fn();
    if (g.n !== n) { g.began = now; g.quick = false; g.ends = g.len ? now + g.len * SEC : null; if (g.step === 'night') { g.stop = []; S.whispers = 0; } if (g.step === 'talk') g.day = now; }
    else if (g.last && !last) g.ends = Math.min(g.ends, now + Math.max(TIMES.last, pace(g).ready) * SEC);
    if (g.ends && g.step === 'talk' && g.ready.length === awake(g).length) g.ends = Math.min(g.ends, now + pace(g).ready * SEC);
    if (g.ends && !g.quick && settled(g)) { g.quick = true; g.ends = Math.min(g.ends, Math.max(now + pace(g).done * SEC, (g.began || 0) + least(g) * SEC)); } // once: closing a picture must not start the 3 seconds again
    for (const t of g.told.splice(0)) this.line(t);
    if (g.step === 'end') { S.done = g; S.game = null; g.ids.forEach((id, k) => { const m = S.list.find(x => x.id === id); if (m) m.fin = k; }); const w = S.list.find(x => x.id === g.watch); if (w) w.fin = -1; }
    return ok;
  }
  line(o) { const S = this.S, l = { i: S.lines++, ...o }; this.io.line('t' + String(l.i).padStart(6, '0'), JSON.stringify(l)); this.pass({ t: 'chat', lines: [l] }, () => true); }
  whisper(o) { const S = this.S, l = { i: S.whispers++, r: S.game.round, ...o }; this.io.line('w' + String(l.r).padStart(3, '0') + String(l.i).padStart(5, '0'), JSON.stringify(l)); this.pass({ t: 'whisper', lines: [l] }, k => S.game.night.pack.includes(k)); }
  pass(o, may) { const g = this.S.game, text = JSON.stringify(o); for (const c of this.io.conns()) { const m = c.ok ? this.of(c) : null, k = this.seat(m); if (g && (k >= 0 ? may(k) : this.watches(m))) this.io.send(c, text); } }

  /* ---------- coming and going ---------- */
  bind(c, m) { // the newest page plays; an older one on the same seat is told so
    for (const o of this.io.conns()) if (o !== c && o.me === m.id) { this.io.send(o, '{"t":"moved"}'); o.me = null; o.ok = false; o.keep(); this.io.drop(o); }
    c.me = m.id; c.keep(); m.off = 0; const S = this.S, g = S.game, i = this.seat(m), w = this.watches(m), now = this.io.now();
    if (g && i >= 0 && g.left != null) { g.ends = now + g.left; g.left = null; }
    if (i < 0 && !w && m.fin == null) return;
    const all = this.io.lines().map(x => JSON.parse(x)), talk = all.filter(l => l.r === undefined), typed = talk.filter(l => !l.note).slice(-300), first = typed.length ? typed[0].i : 0;
    this.io.send(c, JSON.stringify({ t: 'chat', all: true, lines: talk.filter(l => l.note || l.i >= first) }));
    if (g && g.step === 'night' && (w || (i >= 0 && g.night.pack.includes(i)))) this.io.send(c, JSON.stringify({ t: 'whisper', all: true, lines: all.filter(l => l.r === g.round) }));
  }
  gone(c) {
    const S = this.S, m = this.of(c), now = this.io.now(); c.me = null; c.ok = false; c.keep();
    if (m && !this.on(m.id)) { m.off = now; this.stand(); }
    if (!this.io.conns().some(x => x.me)) S.empty = S.empty || now;
  }
  stand() { const g = this.S.game; if (g && g.ends && !g.ids.some(id => this.on(id))) { g.left = Math.max(1, g.ends - this.io.now()); g.ends = null; } } // nobody is there: the clock stands still
  leave(m) { const S = this.S; S.list = S.list.filter(x => x !== m); if (S.roll) { S.roll.yes = S.roll.yes.filter(id => id !== m.id); this.rollDone(); } }
  sendOut(m) { for (const c of this.io.conns()) if (c.me === m.id) { c.me = null; c.keep(); this.io.send(c, SENT); } if (!m.bot && !this.on(m.id) && m.off) this.S.sent = [...(this.S.sent || []), m.token].slice(-30); this.leave(m); } // the phone stays connected, at the door, and may walk in again
  closed(c) { this.run(() => this.gone(c)); }
  out(c) { this.io.drop(c); this.closed(c); }

  /* ---------- the start ---------- */
  rollDone() { const S = this.S, r = S.roll; if (!S.list.some(m => !m.bot)) { S.roll = null; return; } const all = this.players().every(m => r.yes.includes(m.id)), enough = this.enough(this.here()); if (all) return enough ? this.deal() : undefined; if (!r.ask && enough && this.players().every(m => r.yes.includes(m.id) || !this.on(m.id))) { r.ask = true; r.ends = this.io.now() + ROOM.roll; } }
  rollOver() { const S = this.S, r = S.roll; if (!r.ask && this.enough(this.here())) { r.ask = true; r.ends = this.io.now() + ROOM.roll; } else S.roll = null; }
  deal() {
    this.holder(); // somebody may have left just now
    const S = this.S, io = this.io, who = this.here(), mix = adapt(S.mix, who.length), cards = this.set().filter(x => who.some(m => m.id === x.id)); if (!this.enough(who)) return;
    const names = this.players().filter(m => !who.includes(m)).map(m => m.name), bad = wrong(mix, who.length); // nothing is changed silently here: the game would start at once with a setup nobody chose
    if (bad) { S.roll = null; S.note = { k: 'room.misfit', names, why: bad }; return; }
    if (this.fitting(cards, mix).length < cards.length) { S.roll = null; S.note = { k: 'room.misset', names }; return; }
    const watch = S.watch ? S.key : null, code = () => Array.from({ length: 6 }, () => CHARS[io.rnd(CHARS.length)]).join(''), codes = new Set();
    while (codes.size < who.length) codes.add(code());
    S.roll = null; S.done = null; S.lines = 0; S.whispers = 0; io.clear(); for (const m of S.list) m.fin = null;
    S.game = { ...deal(who, mix, io.rnd, S.minutes, S.pace, who.map(m => (cards.find(x => x.id === m.id) || {}).role)), watch, ids: who.map(m => m.id), codes: [...codes], stop: [], left: null, day: 0, mind: {}, spoke: {} };
    S.game.ends = io.now() + S.game.len * SEC; this.forget(); // they are for one game
    for (const c of io.conns()) if (c.ok && (this.seat(this.of(c)) >= 0 || this.watches(this.of(c)))) io.send(c, '{"t":"chat","all":true,"lines":[]}');
  }

  /* ---------- messages from a phone ---------- */
  message(c, text) {
    const now = this.io.now(); if (typeof text !== 'string' || text.length > 2048) return this.out(c);
    c.times = (c.times || []).filter(t => now - t < 10 * SEC); c.times.push(now); if (c.times.length > 60) return this.out(c);
    let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object' || (!c.ok && m.t !== 'hello')) return;
    this.run(() => { const no = this.handle(c, m, now); if (no) this.io.send(c, JSON.stringify({ t: 'no', why: no })); });
  }
  handle(c, m, now) {
    const S = this.S, io = this.io, me = this.of(c), g = S.game, i = this.seat(me), key = me && S.key === me.id;
    switch (m.t) {
      case 'hello': {
        if (c.ok) return; if (typeof m.v !== 'number' || !(m.v >= OLDEST)) { io.send(c, '{"t":"old"}'); return; }
        c.ok = true; c.me = null; c.last = undefined; S.empty = 0; c.keep(); const x = typeof m.token === 'string' && S.list.find(y => y.token === m.token); if (x) this.bind(c, x); else if (S.sent && S.sent.includes(m.token)) { S.sent = S.sent.filter(t => t !== m.token); io.send(c, SENT); } return; // sent out while away: it is told now, and does not walk in by itself
      }
      case 'enter': {
        const name = clean(m.name, 12), look = Number.isInteger(m.look) && m.look >= 0 && m.look < 99 ? m.look : 0, k = alike(name);
        if (g && !me) return 'playing'; if (i >= 0 || this.watches(me)) return;
        if (!k) return 'empty'; if (TAKEN.has(k)) return 'role'; if (S.list.some(x => x !== me && alike(x.name) === k)) return 'taken';
        if (me) { me.name = name; me.look = look; me.fin = null; return; }
        const last = S.list.length >= MOST && S.list.findLast(y => y.bot); if (S.list.length >= MOST && !last) return 'full';
        const x = { id: io.token().slice(0, 12), token: io.token(), name, look, off: 0, fin: null }; S.list.push(x); S.empty = 0; c.me = x.id; c.keep(); if (last) this.leave(last); io.send(c, JSON.stringify({ t: 'you', token: x.token })); return;
      }
      case 'back': { // the seat code, on another phone
        const old = (this.tries.get(c.ip) || []).filter(t => now - t < 60 * SEC); if (old.length >= 5) return 'many';
        const code = clean(m.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, ''), k = g ? g.codes.indexOf(code) : -1, x = k >= 0 && S.list.find(y => y.id === g.ids[k]);
        if (!x) { this.tries.set(c.ip, [...old, now]); return 'code'; }
        io.send(c, JSON.stringify({ t: 'you', token: x.token })); this.bind(c, x); return;
      }
      case 'mix': {
        if (!key || g || S.roll || !m.counts || typeof m.counts !== 'object') return; const d = {};
        for (const r of DECK) { const n = m.counts[r]; if (Number.isInteger(n) && n > 0) d[r] = Math.min(n, MAX[r] || 1); }
        S.mix = d; S.n = this.size(); S.note = ''; return;
      }
      case 'suggest': if (key && !g && !S.roll) { S.mix = null; S.note = ''; } return;
      case 'minutes': if (key && !g && Number.isInteger(m.minutes)) S.minutes = Math.min(10, Math.max(1, m.minutes)); return;
      case 'pace': if (key && !g && typeof m.what === 'string' && Object.hasOwn(PACE, m.what) && Number.isInteger(m.seconds)) { const [low, high] = PACE[m.what]; S.pace = { ...pace(S), [m.what]: Math.min(high, Math.max(low, m.seconds)) }; } return;
      case 'say': {
        if (i < 0 || m.n !== g.n) return; const words = c.bot === true ? m.line : clean(m.text, 240); // a bot says a code, which each phone puts into words; what comes from a phone is always plain text
        if (!words) return; const talk = g.step === 'talk' && g.seats[i].up;
        if (!talk && !(g.step === 'night' && g.night.pack.includes(i))) return;
        c.said = (c.said || []).filter(t => now - t < 60 * SEC); if (c.said.length >= 20 || c.said.filter(t => now - t < 5 * SEC).length >= 5) return 'fast'; c.said.push(now);
        const o = { who: i, text: words }; if (talk) this.line(o); else this.whisper(o); return;
      }
      case 'pick': if (i >= 0 && m.n === g.n) this.step(() => act(g, i, { do: 'pick', seat: m.seat })); return;
      case 'do': return this.press(c, m, me, i, key, now);
    }
  }
  press(c, m, me, i, key, now) {
    const S = this.S, g = S.game; if (!me) return;
    if (i >= 0) {
      if (m.do === 'stop') { g.stop = g.stop.includes(i) ? g.stop.filter(k => k !== i) : [...g.stop, i]; if (g.stop.includes(i) && g.stop.length * 2 > this.near().length) this.step(() => stop(g)); return; }
      if (m.n === g.n) this.step(() => act(g, i, { do: m.do, seat: m.seat })); return;
    }
    switch (m.do) {
      case 'replay': me.fin = null; return;
      case 'start': if (!key || g || S.roll || !this.enough(this.players()) || this.wrong()) return; S.want = null; S.note = ''; S.roll = { yes: [...(S.watch ? [] : [me.id]), ...S.list.filter(x => x.bot).map(x => x.id)], ask: false, ends: now + ROOM.roll }; return this.rollDone();
      case 'here': if (!S.roll || S.roll.yes.includes(me.id)) return; S.roll.yes.push(me.id); return this.rollDone();
      case 'without': if (key && S.roll && S.roll.ask && this.enough(this.here())) this.deal(); return;
      case 'wait': if (key && S.roll && S.roll.ask) { S.roll.ask = false; S.roll.ends = now + ROOM.roll; } return;
      case 'ask': if (key || g || S.roll || S.want || now - S.asked < ROOM.again) return S.want || key ? undefined : 'asked'; S.asked = now; S.want = { id: me.id, ends: now + ROOM.key }; return;
      case 'hold': if (key) S.want = null; return;
      case 'gone': if (key && S.want) { S.key = S.want.id; S.want = null; } return;
      case 'give': { const x = Number.isInteger(m.seat) ? S.list[m.seat] : null; if (key && !g && x && x !== me && this.on(x.id)) { S.key = x.id; S.want = null; } return; }
      case 'set': { const x = Number.isInteger(m.seat) ? S.list[m.seat] : null; if (key && !g && !S.roll && x && x.name === m.name && typeof m.role === 'string') this.setCard(x, m.role, x === me); return; }
      case 'watch': if (key && !g && !S.roll && typeof m.on === 'boolean') { this.setCard(me, '', true); S.watch = m.on; } return;
      case 'addbot': if (key && !g && !S.roll) this.addBot(); return;
      case 'kick': { const x = Number.isInteger(m.seat) ? S.list[m.seat] : null; if (key && !g && x && x !== me && x.name === m.name) this.sendOut(x); return; } // the name too: the list may have moved since the window was tapped
    }
  }
}
export { suggest };
