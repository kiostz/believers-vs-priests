/* Believers vs Priests: what one player's phone may show.
 * Every view is built from nothing, by naming each thing this player may know (design, section 7.8). Never send the game itself.
 * What the player reads is never a sentence here, but { k: a code in assets/words.js, and its values }. A code and its values must tell no more than the sentence does.
 * A view is [name of a screen in assets/screens.js, its data]. */
import { target, SPECIAL, NOBODY, awake, seatOf, side, names, strikes, asked, onCross, targets, lastChance, won, LAST_DAY } from './rules.js';

const say = (k, more) => ({ k: 'say.' + k, ...more }), some = notes => (notes.length ? { k: 'join', all: notes.slice(-3) } : ''); // the newest notes, one after the other
const SLEEPS = say('sleeps');
const ANSWER = {
  judas: { yes: say('cross') },
  caiaphas: { yes: say('accused') },
  saul: { yes: say('called') },
};

/* What this player has learned about others, for the marks by day: { seat: 'red', 'blue', 'medium' or 'samuel' }, or nothing (docs/specs/2026-12-30-my-marks-design.md).
 * Jesus: as it was on night 3, for good. Judas and King Saul are not on his list, so they look Blue; an accusation of Caiaphas is only for Samuel. Samuel: what he was shown, true or not. */
export const known = (g, i) => {
  const r = g.seats[i].role, S = seatOf(g, 'samuel'), all = r === 'jesus' && g.list ? Object.fromEntries(g.seats.map((p, k) => [k, g.list.includes(k) ? 'red' : 'blue']).filter(([k]) => k !== i))
    : r === 'samuel' ? { ...g.looks } : r === 'saul' && g.medium ? { [g.mediumSeat]: 'medium' } : r === 'medium' && S >= 0 ? { [S]: 'samuel' } : {};
  return Object.keys(all).length ? all : null;
};

/* o: { code, stop: [how many want to stop, of how many], stopping: this player is one of them, lost: seats without a connection (only shown by day), bots: seats that a bot plays (if it plays for somebody who left, only shown by day) } */
export const view = (g, i, o = {}) => {
  const p = g.seats[i], r = p.role, N = g.night, name = k => g.seats[k].name, card = k => ({ name: name(k), look: g.seats[k].look }), live = awake(g).length;
  const base = { role: r, counts: g.counts, notes: p.notes, me: i, awake: live, code: o.code || '', stop: o.stop || null, stopping: !!o.stopping }, marks = p.up && known(g, i), mine = marks ? { known: marks } : {};
  const wall = (more = {}, free = null) => g.seats.map((q, k) => ({ ...card(k), out: !q.up, ...(o.lost && o.lost.includes(k) ? { lost: true } : {}), ...(o.bots && o.bots.includes(k) ? { bot: true } : {}), ...(free && !free.includes(k) ? { locked: true } : {}), ...(more[k] || {}) }));
  const S = seatOf(g, 'samuel'), warning = !lastChance(g) ? '' : g.round === LAST_DAY ? { k: 'warn.last' } : { k: 'warn.quiet' };
  switch (g.step) {
    case 'cards': return ['role', { ...base, waiting: g.ready.includes(i) ? g.seats.length - g.ready.length : 0, ready: g.ready.includes(i) }];
    case 'night': return night();
    case 'late': return late();
    case 'event': case 'answer': return event();
    case 'news': return news();
    case 'samson': {
      const s = g.falling, b = { ...base, day: g.round, evening: g.evening };
      if (s !== i) return ['late', { ...b, samson: name(s), text: p.up ? '' : SLEEPS }];
      return g.pillar != null ? ['late', { ...b, samson: name(s), text: say('take', { name: name(g.pillar) }) }] : ['pick', { ...b, act: 'samson', players: wall({}, targets(g, i, 'samson')) }];
    }
    case 'talk': {
      const J = r === 'jesus' && onCross(g), b = { ...base, ...mine, day: g.round, players: wall(), last: g.last, warn: warning, ...(J ? { box: p.up ? 'cross' : 'crossed', boxData: { day: g.due || g.round + 3 } } : {}) };
      return p.up ? ['talk', { ...b, ready: [g.ready.length, live], mine: g.ready.includes(i) }] : ['asleep', { ...b, text: sleeper() }];
    }
    case 'vote': {
      const V = g.vote, b = { ...base, day: g.round, players: wall(), voted: [V.done.length, live], warn: warning, ...mine };
      if (!p.up) return ['vote', { ...b, asleep: true }];
      return ['vote', { ...b, picked: V.on[i] ?? null, waiting: V.done.includes(i) ? live - V.done.length : 0, cross: onCross(g) && r === 'jesus' }];
    }
    case 'result': {
      const T = g.tally, sum = Object.values(T.stones).reduce((a, b) => a + b, 0) + T.nobody, by = T.out == null ? [] : Object.keys(T.on).filter(k => T.on[k] === T.out).map(Number);
      const who = [...(by.includes(i) ? [{ k: 'you' }] : []), ...names(g, by.filter(k => k !== i))], top = Math.max(0, ...Object.values(T.stones));
      return ['vote', { ...base, day: g.round, players: wall(), result: { stones: T.stones, out: T.out, by: { k: 'vote.by', n: by.length, of: sum, names: who }, head: T.out != null ? '' : { k: !sum ? 'vote.none' : T.nobody > top ? 'vote.nobody' : 'vote.tie' } } }];
    }
    default: return ['end', ending(g, i)];
  }

  function night() {
    const verse = g.round === 1 ? 'first' : g.round === 3 && g.counts.jesus ? 'third' : '', b = { ...base, night: g.round };
    const idle = text => ['idle', { ...b, verse, text: text || (p.up ? '' : SLEEPS) }], pick = (act, more) => ['pick', { ...b, act, passage: verse, players: wall({}, targets(g, i, act)), ...more }];
    if (N.pack.includes(i)) {
      const pack = N.pack, marks = Object.fromEntries(pack.map(k => [k, { tag: 'hood', camp: 'red' }])), open = pack.filter(k => !N.locked.includes(k)), votes = {};
      if (g.medium && r !== 'judas' && S >= 0) marks[S] = { tag: 'eye', camp: 'blue' };
      for (const k in N.stones) votes[N.stones[k]] = (votes[N.stones[k]] || 0) + 1;
      const hit = open.length ? null : target(N);
      return ['priests', { ...b, passage: verse, players: wall(marks, targets(g, i, 'attack')), picked: N.stones[i] ?? null, votes, ask: r === 'judas' ? { k: 'pack.judas' } : pack.length === 1 ? { k: 'pack.only' } : '', intro: pack.length === 1 ? { k: 'pack.alone' } : { k: 'pack.all', names: [{ k: 'you' }, ...names(g, pack.filter(k => k !== i))] }, waiting: !N.locked.includes(i) ? 0 : open.length === 1 ? name(open[0]) : open.length, done: hit == null ? '' : { k: 'pack.done', name: name(hit) } }];
    }
    if (r === 'peter' && p.up) return N.guard == null ? pick('peter') : idle(say('guard', { name: name(N.guard) }));
    if (r === 'samuel' && p.up) return !N.check ? pick('samuel', { note: some(p.notes) }) : !N.shut.includes(i) ? pick('samuel', { passage: '', picked: N.check.target, result: N.check.result }) : idle(say('look', { name: name(N.check.target), side: N.check.result }));
    if (r === 'jesus' && !p.up && g.due === g.round) { const can = targets(g, i, 'wake'); return !can.length ? idle(say('rise')) : N.wake != null ? idle(say('risewake', { name: name(N.wake) })) : ['pick', { ...b, act: 'wake', passage: verse, players: wall(Object.fromEntries(can.map(k => [k, { open: true }])), can) }]; }
    if (r === 'jesus' && p.up && g.round === 3 && !N.shut.includes(i)) return ['sees', { ...b, red: g.list.map(name), players: wall(Object.fromEntries(Object.entries(marks).map(([k, c]) => [k, { camp: c, tag: c === 'red' ? 'down' : 'up' }]))) }];
    return idle(r === 'jesus' && !p.up && g.due ? say('due', { day: g.due }) : '');
  }

  function late() {
    const b = { ...base, night: g.round }, tell = text => ['late', { ...b, text }];
    if (r === 'jesus' && p.up && g.round >= 3) {
      if (!strikes(g) || N.hit === i) return tell(say('nosave'));
      return N.save == null ? ['save', { ...b, target: card(N.hit) }] : tell(say(N.save ? 'saved' : 'let', { name: name(N.hit) }));
    }
    if (asked(g, i)) return N.use[r] == null ? ['late', { ...b, skill: r, ...(r === 'saul' && g.medium ? { tip: say('show') } : {}) }] : tell(say(N.use[r] ? 'use' : 'keep'));
    return tell(!p.up ? SLEEPS : SPECIAL.some(x => g.counts[x] && !g.used[x]) ? '' : say('over'));
  }

  function event() {
    const e = N.ev, shut = N.shut.includes(e.role + ':' + i), b = { ...base, night: g.round }, tell = text => ['late', { ...b, event: e.role, text }];
    if (e.who === i) {
      if (e.result === 'show' || (e.result && shut)) return tell(say('done'));
      if (e.result) return ['pick', { ...b, act: e.role, players: wall(), picked: e.target, result: e.result, note: (ANSWER[e.role] || {})[e.result] || '' }];
      if (g.step === 'answer') return tell(say(e.role === 'saul' ? 'noask' : 'keep'));
      return ['pick', { ...b, act: e.role, passage: e.role, players: wall({}, targets(g, i, e.role)), note: e.role !== 'saul' ? '' : g.medium ? say('onlyshow') : some(p.notes) }];
    }
    if (g.step === 'answer' && N.vision === i) return shut ? tell(say('became')) : ['sees', { ...b, samuel: name(S), players: wall({ [S]: { camp: 'blue', tag: 'eye' } }) }];
    return tell('');
  }

  function news() {
    const w = g.news, b = { ...base, day: g.round, evening: w.evening }, J = seatOf(g, 'jesus');
    if (w.kind === 'rise') return ['rise', { ...b, risen: w.seats.map(card).sort((p, q) => (p.name < q.name ? -1 : 1)) }];
    const red = awake(g).filter(k => side(g, k) === 'red').length, blue = awake(g).filter(k => side(g, k) === 'blue').length;
    const more = (g.todo.includes('samson') && g.falling != null) || (g.todo.includes('rise') && g.due === g.round && !g.seats[J].up) || (g.todo.includes('cross') && onCross(g) && J >= 0 && g.seats[J].up); // something else comes first
    const next = more || !red || red >= blue || (w.evening && lastChance(g)) ? '' : say(w.evening ? 'nightnext' : 'talknext');
    return ['morning', { ...b, fallen: w.seats.map(card), text: w.kind !== 'samson' ? '' : w.seats.length ? say('takes', { name: name(w.who) }) : say('takesnobody'), samson: w.kind === 'samson', next }];
  }

  function sleeper() {
    if (r === 'jesus') return g.due ? say('willrise', { day: g.due }) : say('stay');
    const blue = side(g, i) === 'blue' && g.counts.jesus;
    return say('sleeper', { hope: !!blue, wins: r !== 'saul' });
  }
};

/* What the spectator sees: the key holder who has set up a game and watches it. Every card and every choice, in one screen for all steps.
 * Only for somebody without a seat. o: { lost, bots } as above */
const see = (k, more) => ({ k: 'see.' + k, ...more });
const SKILLED = {
  saul: (name, to, x) => (x === 'show' ? see('show', { name }) : see('asks', { name, to, yes: x === 'yes' })),
  nicodemus: (name, to, x) => see('visits', { name, to, yes: x === 'yes' }),
  judas: (name, to, x) => see('kisses', { name, to, yes: x === 'yes' }),
  caiaphas: (name, to) => see('accuses', { name, to }),
};
export const watching = (g, o = {}) => {
  const N = g.night, V = g.vote, name = k => g.seats[k].name, by = r => { const k = seatOf(g, r); return k < 0 ? '' : name(k); }, live = awake(g).length, up = r => { const k = seatOf(g, r); return k >= 0 && g.seats[k].up; };
  const stones = g.step === 'night' ? votes(N.stones) : g.step === 'vote' ? votes(V.on) : g.step === 'result' ? g.tally.stones : {}, dark = ['night', 'late', 'event', 'answer'].includes(g.step);
  const ballots = on => { const all = {}; for (const i in on) (all[on[i]] = all[on[i]] || []).push(+i); return Object.keys(all).map(k => see('ballot', { ...(+k === NOBODY ? {} : { name: name(k) }), by: names(g, all[k]) })); };
  const LINES = {
    cards: () => [see('read', { n: g.ready.length, of: g.seats.length })],
    night: () => [
      ...Object.keys(N.stones).map(i => see(N.locked.includes(+i) ? 'attacks' : 'points', { name: name(i), to: name(N.stones[i]) })),
      ...(N.guard != null ? [see('guards', { name: by('peter'), to: name(N.guard) })] : []),
      ...(N.check ? [see('checks', { name: by('samuel'), to: name(N.check.target), side: N.check.result })] : []),
      ...(g.round === 3 && up('jesus') ? [see('learns', { name: by('jesus') })] : []),
      ...(N.wake != null ? [see('wake', { name: by('jesus'), to: name(N.wake) })] : []),
    ],
    late: () => [
      N.hit == null ? see('noattack') : see(strikes(g) ? 'attack' : N.hit === N.guard ? 'guarded' : 'fails', { name: name(N.hit) }),
      ...(N.save == null ? [] : [N.save ? see('saves', { name: by('jesus'), to: name(N.hit) }) : see('savesnobody', { name: by('jesus') })]),
      ...SPECIAL.filter(r => N.use[r] != null).map(r => see(N.use[r] ? 'uses' : 'keeps', { name: by(r) })),
    ],
    event: () => { const e = N.ev, a = name(e.who); return [e.result ? SKILLED[e.role](a, name(e.target), e.result) : see(g.step === 'event' ? 'choosing' : 'didnot', { name: a })]; },
    news: () => { const w = g.news, all = names(g, w.seats); return [w.kind === 'rise' ? see('awake', { names: all }) : w.kind === 'samson' ? see('takes', { name: name(w.who), ...(all.length ? { to: all[0] } : {}) }) : see('fell', all.length ? { name: all[0] } : {})]; },
    samson: () => [g.pillar != null ? see('takes', { name: name(g.falling), to: name(g.pillar) }) : see('takeswhom', { name: name(g.falling) })],
    talk: () => [see('ready', { n: g.ready.length, of: live }), ...(onCross(g) ? [see('cross', { name: by('jesus') })] : [])],
    vote: () => [see('done', { n: V.done.length, of: live }), ...ballots(V.on)],
    result: () => [see('falls', g.tally.out == null ? {} : { name: name(g.tally.out) }), ...ballots(g.tally.on)],
  };
  return ['watch', {
    [dark ? 'night' : 'day']: g.round, dark, evening: g.evening, title: { k: 'watch.' + (g.step === 'answer' ? 'event' : g.step) }, awake: live, of: g.seats.length, me: -1, lines: (LINES[g.step === 'answer' ? 'event' : g.step] || (() => []))(), whispers: g.step === 'night',
    players: g.seats.map((q, k) => ({ name: q.name, look: q.look, role: q.role, camp: side(g, k), out: !q.up, ...(stones[k] ? { stones: stones[k] } : {}), ...(o.lost && o.lost.includes(k) ? { lost: true } : {}), ...(o.bots && o.bots.includes(k) ? { bot: true } : {}) })),
  }];
};
const votes = on => { const n = {}; for (const i in on) if (on[i] !== NOBODY) n[on[i]] = (n[on[i]] || 0) + 1; return n; };

/* The end screen. Everything is open now. The spectator has no seat (i is -1): they neither win nor lose. */
export const ending = (g, i) => {
  const E = g.end, J = seatOf(g, 'jesus'), K = seatOf(g, 'saul'), C = seatOf(g, 'nicodemus'), name = k => g.seats[k].name, seat = i >= 0, me = seat ? side(g, i) : '', missions = [];
  if (J >= 0) missions.push({ ok: won(g, J), text: { k: 'end.jesus', name: name(J), night: g.converted } });
  if (K >= 0) missions.push({ ok: won(g, K), text: { k: 'end.saul', name: name(K), night: g.medium, but: E.win === 'red' && !won(g, K) } });
  if (C >= 0) missions.push({ ok: won(g, C), text: { k: 'end.nicodemus', name: name(C), side: g.converted ? 'blue' : 'red' } });
  return { winner: E.win || '', day: E.day, why: E.why, ...(seat ? {} : { watch: true }), won: seat && won(g, i), near: seat && !!E.win && !won(g, i) && (me === E.win || me === 'grey'), missions, me: i, players: g.seats.map((q, k) => ({ name: q.name, look: q.look, role: q.role, camp: side(g, k), out: !q.up })) };
};
export { NOBODY };
