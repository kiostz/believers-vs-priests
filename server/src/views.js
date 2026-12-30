/* Believers vs Priests: what one player's phone may show.
 * Every view is built from nothing, by naming each thing this player may know (design, section 7.8). Never send the game itself.
 * A view is [name of a screen in assets/screens.js, its data]. */
import { target, SPECIAL, NOBODY, awake, seatOf, side, names, list, strikes, asked, onCross, targets, lastChance, won, LAST_DAY } from './rules.js';

const SLEEPS = 'You are asleep. You can follow, but not act.';
const ANSWER = {
  judas: { yes: 'They are on the cross. They cannot vote today, and will be asleep when the day ends.' },
  caiaphas: { yes: 'The next time Samuel checks them, they look Red. Judas and Nathanael always look Blue.' },
  saul: { yes: 'Now Red knows Samuel. Keep the Medium awake, secretly.' },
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
  const S = seatOf(g, 'samuel'), warning = !lastChance(g) ? '' : g.round === LAST_DAY ? 'This is the last day.' : 'If nobody falls asleep today, the game ends without a winner.';
  switch (g.step) {
    case 'cards': return ['role', { ...base, waiting: g.ready.includes(i) ? g.seats.length - g.ready.length : 0, ready: g.ready.includes(i) }];
    case 'night': return night();
    case 'late': return late();
    case 'event': case 'answer': return event();
    case 'news': return news();
    case 'samson': {
      const s = g.falling, b = { ...base, day: g.round, evening: g.evening };
      if (s !== i) return ['late', { ...b, samson: name(s), text: p.up ? '' : SLEEPS }];
      return g.pillar != null ? ['late', { ...b, samson: name(s), text: `You take ${name(g.pillar)} with you.` }] : ['pick', { ...b, act: 'samson', players: wall({}, targets(g, i, 'samson')) }];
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
      const who = [...(by.includes(i) ? ['you'] : []), ...names(g, by.filter(k => k !== i))], top = Math.max(0, ...Object.values(T.stones));
      return ['vote', { ...base, day: g.round, players: wall(), result: { stones: T.stones, out: T.out, by: `${by.length} of ${sum} votes: ${list(who)}`, head: T.out != null ? '' : !sum ? 'No votes. Nobody falls asleep' : T.nobody > top ? 'Most votes for nobody. Nobody falls asleep' : 'A tie. Nobody falls asleep' } }];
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
      const all = pack.length === 1 ? 'You attack alone tonight.' : `The attackers are ${list(['you', ...names(g, pack.filter(k => k !== i))])}. The most stones decide. If it is a tie, whoever was chosen first.`;
      const hit = open.length ? null : target(N);
      return ['priests', { ...b, passage: verse, players: wall(marks, targets(g, i, 'attack')), picked: N.stones[i] ?? null, votes, ask: r === 'judas' ? 'Judas, all the priests are asleep. The attack is yours now.' : pack.length === 1 ? 'Open your eyes. You are the only attacker. Who will you attack?' : '', intro: `${all} When time runs out, your stone counts.`, waiting: !N.locked.includes(i) ? 0 : open.length === 1 ? name(open[0]) : open.length, done: hit == null ? '' : `The attack is on ${name(hit)}` }];
    }
    if (r === 'peter' && p.up) return N.guard == null ? pick('peter') : idle(`You guard ${name(N.guard)} tonight.`);
    if (r === 'samuel' && p.up) return !N.check ? pick('samuel', { note: p.notes.slice(-3).join(' ') }) : !N.shut.includes(i) ? pick('samuel', { passage: '', picked: N.check.target, result: N.check.result }) : idle(`${name(N.check.target)} looked ${N.check.result === 'red' ? 'Red' : 'Blue'}.`);
    if (r === 'jesus' && !p.up && g.due === g.round) { const can = targets(g, i, 'wake'); return !can.length ? idle('Tomorrow you rise.') : N.wake != null ? idle(`Tomorrow you rise. You want to wake ${name(N.wake)}.`) : ['pick', { ...b, act: 'wake', passage: verse, players: wall(Object.fromEntries(can.map(k => [k, { open: true }])), can) }]; }
    if (r === 'jesus' && p.up && g.round === 3 && !N.shut.includes(i)) return ['sees', { ...b, red: g.list.map(name), players: wall(Object.fromEntries(Object.entries(marks).map(([k, c]) => [k, { camp: c, tag: c === 'red' ? 'down' : 'up' }]))) }];
    return idle(r === 'jesus' && !p.up && g.due ? `You are asleep, and rise on day ${g.due}.` : '');
  }

  function late() {
    const b = { ...base, night: g.round }, say = text => ['late', { ...b, text }];
    if (r === 'jesus' && p.up && g.round >= 3) {
      if (!strikes(g) || N.hit === i) return say('Jesus, you cannot save anyone tonight.');
      return N.save == null ? ['save', { ...b, target: card(N.hit) }] : say(N.save ? `You fall asleep in place of ${name(N.hit)}.` : `You let ${name(N.hit)} fall asleep.`);
    }
    if (asked(g, i)) return N.use[r] == null ? ['late', { ...b, skill: r, ...(r === 'saul' && g.medium ? { tip: 'The Medium is here. Go on asking every night, only for show. If your passage stops, everybody can guess it.' } : {}) }] : say(N.use[r] ? 'You use your skill tonight. Your moment comes soon.' : 'You keep your skill.');
    return say(!p.up ? SLEEPS : SPECIAL.some(x => g.counts[x] && !g.used[x]) ? '' : 'The night is almost over.');
  }

  function event() {
    const e = N.ev, shut = N.shut.includes(e.role + ':' + i), b = { ...base, night: g.round }, say = text => ['late', { ...b, event: e.role, text }];
    if (e.who === i) {
      if (e.result === 'show' || (e.result && shut)) return say('Your part is done.');
      if (e.result) return ['pick', { ...b, act: e.role, players: wall(), picked: e.target, result: e.result, note: (ANSWER[e.role] || {})[e.result] || '' }];
      if (g.step === 'answer') return say(e.role === 'saul' ? 'You did not ask anybody tonight.' : 'You keep your skill.');
      return ['pick', { ...b, act: e.role, passage: e.role, players: wall({}, targets(g, i, e.role)), note: e.role !== 'saul' ? '' : g.medium ? 'The Medium is already here. This is only for show.' : p.notes.slice(-3).join(' ') }];
    }
    if (g.step === 'answer' && N.vision === i) return shut ? say('You are the Medium now.') : ['sees', { ...b, samuel: name(S), players: wall({ [S]: { camp: 'blue', tag: 'eye' } }) }];
    return say('');
  }

  function news() {
    const w = g.news, b = { ...base, day: g.round, evening: w.evening }, J = seatOf(g, 'jesus');
    if (w.kind === 'rise') return ['rise', { ...b, risen: w.seats.map(card).sort((p, q) => (p.name < q.name ? -1 : 1)) }];
    const red = awake(g).filter(k => side(g, k) === 'red').length, blue = awake(g).filter(k => side(g, k) === 'blue').length;
    const more = (g.todo.includes('samson') && g.falling != null) || (g.todo.includes('rise') && g.due === g.round && !g.seats[J].up) || (g.todo.includes('cross') && onCross(g) && J >= 0 && g.seats[J].up); // something else comes first
    const next = more || !red || red >= blue || (w.evening && lastChance(g)) ? '' : w.evening ? 'Night falls again.' : 'Next, everyone talks.';
    return ['morning', { ...b, fallen: w.seats.map(card), text: w.kind !== 'samson' ? '' : w.seats.length ? `${name(w.who)} takes them along.` : 'Samson takes nobody along.', samson: w.kind === 'samson', next }];
  }

  function sleeper() {
    if (r === 'jesus') return g.due ? `You rise on day ${g.due} if the game is still going on.` : 'This time you stay asleep.';
    const blue = side(g, i) === 'blue' && g.counts.jesus;
    return `${blue ? 'Stay close: someone may wake you.' : 'Stay and see how it ends.'}${r === 'saul' ? '' : ' If your side wins, you win too.'}`;
  }
};

/* What the spectator sees: the key holder who has set up a game and watches it. Every card and every choice, in one screen for all steps.
 * Only for somebody without a seat. o: { lost, bots } as above */
const SKILLED = {
  saul: (a, k, x) => (x === 'show' ? `${a} asks, only for show.` : `${a} asks ${k}, who ${x === 'yes' ? 'is the Medium now' : 'is not the one'}.`),
  nicodemus: (a, k, x) => `${a} visits ${k}, who ${x === 'yes' ? `is Jesus. ${a} is Blue now` : 'is not Jesus'}.`,
  judas: (a, k, x) => `${a} kisses ${k}, who ${x === 'yes' ? 'is Jesus' : 'is not Jesus'}.`,
  caiaphas: (a, k) => `${a} accuses ${k}.`,
};
const TITLE = { cards: 'The cards', night: 'The town sleeps', late: 'The end of the night', event: 'A special skill', answer: 'A special skill', news: 'The news', samson: 'Samson falls', talk: 'Everyone talks', vote: 'The vote', result: 'The votes are in' };
export const watching = (g, o = {}) => {
  const N = g.night, V = g.vote, name = k => g.seats[k].name, by = r => { const k = seatOf(g, r); return k < 0 ? '' : name(k); }, live = awake(g).length, up = r => { const k = seatOf(g, r); return k >= 0 && g.seats[k].up; };
  const stones = g.step === 'night' ? votes(N.stones) : g.step === 'vote' ? votes(V.on) : g.step === 'result' ? g.tally.stones : {}, dark = ['night', 'late', 'event', 'answer'].includes(g.step);
  const ballots = on => { const all = {}; for (const i in on) (all[on[i]] = all[on[i]] || []).push(+i); return Object.keys(all).map(k => `${+k === NOBODY ? 'Nobody' : name(k)}: ${list(names(g, all[k]))}.`); };
  const LINES = {
    cards: () => [`${g.ready.length} of ${g.seats.length} have read their card.`],
    night: () => [
      ...Object.keys(N.stones).map(i => `${name(i)} ${N.locked.includes(+i) ? 'attacks' : 'points at'} ${name(N.stones[i])}.`),
      ...(N.guard != null ? [`${by('peter')} guards ${name(N.guard)}.`] : []),
      ...(N.check ? [`${by('samuel')} checks ${name(N.check.target)}: ${N.check.result === 'red' ? 'Red' : 'Blue'}.`] : []),
      ...(g.round === 3 && up('jesus') ? [`${by('jesus')} learns who is Red.`] : []),
      ...(N.wake != null ? [`${by('jesus')} wants to wake ${name(N.wake)}.`] : []),
    ],
    late: () => [
      N.hit == null ? 'Nobody was attacked.' : `The attack is on ${name(N.hit)}${strikes(g) ? '.' : N.hit === N.guard ? ', who is guarded.' : ', but it fails tonight.'}`,
      ...(N.save == null ? [] : [N.save ? `${by('jesus')} falls asleep in place of ${name(N.hit)}.` : `${by('jesus')} saves nobody.`]),
      ...SPECIAL.filter(r => N.use[r] != null).map(r => `${by(r)} ${N.use[r] ? 'uses the special skill tonight' : 'keeps the special skill'}.`),
    ],
    event: () => { const e = N.ev, a = name(e.who); return [e.result ? SKILLED[e.role](a, name(e.target), e.result) : g.step === 'event' ? `${a} is choosing.` : `${a} did not choose.`]; },
    news: () => { const w = g.news, all = names(g, w.seats), are = all.length > 1 ? 'are' : 'is'; return [w.kind === 'rise' ? `${list(all)} ${are} awake again.` : w.kind === 'samson' ? `${name(w.who)} takes ${all.length ? list(all) : 'nobody'} along.` : `${all.length ? list(all) : 'Nobody'} fell asleep.`]; },
    samson: () => [g.pillar != null ? `${name(g.falling)} takes ${name(g.pillar)} along.` : `${name(g.falling)} is choosing whom to take along.`],
    talk: () => [`${g.ready.length} of ${live} are ready to vote.`, ...(onCross(g) ? [`${by('jesus')} is on the cross.`] : [])],
    vote: () => [`${V.done.length} of ${live} are done.`, ...ballots(V.on)],
    result: () => [g.tally.out == null ? 'Nobody falls asleep.' : `${name(g.tally.out)} falls asleep.`, ...ballots(g.tally.on)],
  };
  return ['watch', {
    [dark ? 'night' : 'day']: g.round, dark, evening: g.evening, title: TITLE[g.step], awake: live, of: g.seats.length, me: -1, lines: (LINES[g.step === 'answer' ? 'event' : g.step] || (() => []))(), whispers: g.step === 'night',
    players: g.seats.map((q, k) => ({ name: q.name, look: q.look, role: q.role, camp: side(g, k), out: !q.up, ...(stones[k] ? { stones: stones[k] } : {}), ...(o.lost && o.lost.includes(k) ? { lost: true } : {}), ...(o.bots && o.bots.includes(k) ? { bot: true } : {}) })),
  }];
};
const votes = on => { const n = {}; for (const i in on) if (on[i] !== NOBODY) n[on[i]] = (n[on[i]] || 0) + 1; return n; };

/* The end screen. Everything is open now. The spectator has no seat (i is -1): they neither win nor lose. */
export const ending = (g, i) => {
  const E = g.end, J = seatOf(g, 'jesus'), K = seatOf(g, 'saul'), C = seatOf(g, 'nicodemus'), name = k => g.seats[k].name, seat = i >= 0, me = seat ? side(g, i) : '', missions = [];
  if (J >= 0) missions.push({ ok: won(g, J), text: `${name(J)} was Jesus: ${g.converted ? `Nicodemus turned Blue on night ${g.converted}.` : 'Nicodemus stayed Red.'}` });
  if (K >= 0) missions.push({ ok: won(g, K), text: `${name(K)} was King Saul: ${g.medium ? `the Medium came on night ${g.medium}${E.win === 'red' && !won(g, K) ? ', but one of the two is asleep' : ''}.` : 'the Medium never came.'}` });
  if (C >= 0) missions.push({ ok: won(g, C), text: `${name(C)} was Nicodemus and ended ${g.converted ? 'Blue' : 'Red'}.` });
  return { winner: E.win === 'blue' ? 'Blue' : E.win === 'red' ? 'Red' : '', day: E.day, why: E.why, ...(seat ? {} : { watch: true }), won: seat && won(g, i), near: seat && !!E.win && !won(g, i) && (me === E.win || me === 'grey'), missions, me: i, players: g.seats.map((q, k) => ({ name: q.name, look: q.look, role: q.role, camp: side(g, k), out: !q.up })) };
};
export { NOBODY };
