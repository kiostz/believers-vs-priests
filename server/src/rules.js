/* Believers vs Priests: the rules of one running game.
 * No clock, no network, no chance of its own: act() is one player's action, over() means that the time of a step is up.
 * Every step says how long it lasts (g.len, in seconds); room.js keeps the time.
 * The rules are written down in docs/specs/2026-12-26-believers-vs-priests-online-game-design.md, section 7. */

export const TIMES = { cards: 60, verse: 15, answer: 10, news: 8, rise: 15, result: 10, last: 20 };
/* What the key holder can set, in seconds: [least, most, at first]. choose: for every choice; done: how long a part of the night goes on after the last choice; ready: how soon the vote starts when everybody is ready. */
export const PACE = { choose: [15, 90, 30], done: [1, 10, 3], ready: [5, 30, 10] };
export const pace = x => Object.fromEntries(Object.keys(PACE).map(k => [k, (x.pace && x.pace[k]) || PACE[k][2]])); // also for what a version without these settings has saved
export const SPECIAL = ['saul', 'nicodemus', 'judas', 'caiaphas']; // the order of the special events
const PACK = ['priest', 'caiaphas', 'medium'], RED = [...PACK, 'judas'];
export const NOBODY = -1, LAST_DAY = 40, QUIET = 3;

/* ---------- which roles are in a game ---------- */
export const DECK = ['jesus', 'samuel', 'peter', 'samson', 'stephen', 'nathanael', 'believer', 'priest', 'judas', 'caiaphas', 'nicodemus', 'saul'];
export const LEAST = 6, MOST = 27, MAX = { believer: 12, priest: 8 };
const A = 'jesus nicodemus samuel peter samson', B = A + ' judas stephen', C = B + ' caiaphas', D = C + ' nathanael';
const MIXES = { 6: ['samuel saul', 1], 7: ['samuel peter samson caiaphas', 1], 8: ['samuel peter samson caiaphas', 1], 9: [A, 2], 10: [A + ' saul', 2], 11: [B, 2], 12: [B, 2], 13: [B + ' saul', 2], 14: [B, 3], 15: [B + ' saul', 3], 16: [B, 4], 17: [B + ' saul', 4], 18: [C, 4], 19: [C, 4], 20: [C + ' saul', 4], 21: [D, 5], 22: [D + ' saul', 5], 23: [D, 6], 24: [D + ' saul', 6], 25: [D, 7], 26: [D + ' saul', 7], 27: [D, 8] };
export const total = c => DECK.reduce((n, r) => n + (c[r] || 0), 0);
export const suggest = n => {
  const [roles, priests] = MIXES[Math.min(MOST, Math.max(LEAST, n))], c = { priest: priests };
  for (const r of roles.split(' ')) c[r] = 1;
  c.believer = Math.min(MOST, Math.max(LEAST, n)) - total(c); return c;
};
/* What is wrong with a mix, in one sentence, or '' if a game can start with it. */
export const wrong = (c, n) => {
  const has = r => c[r] || 0, sum = total(c), red = has('priest') + has('judas') + has('caiaphas') + has('nicodemus'), blue = sum - red - has('saul');
  return DECK.some(r => has(r) > (MAX[r] || 1)) || has('priest') < 1 ? 'The game needs 1 to 8 priests.'
    : sum !== n ? `${Math.abs(sum - n)} ${sum > n ? 'too many' : 'missing'}.`
    : has('jesus') !== has('nicodemus') ? 'Jesus and Nicodemus belong together.'
    : has('judas') && !has('jesus') ? 'Judas needs Jesus in the game.'
    : has('caiaphas') && !has('samuel') ? 'Caiaphas needs Samuel in the game.'
    : has('saul') && !has('samuel') ? 'King Saul needs Samuel in the game.'
    : blue - red < (has('samson') ? 3 : 2) ? 'There are too many Red players for so few Blue.' : '';
};
/* The mix of the key holder for n players: Believers come and go. If that does not work, the game's own suggestion. */
export const adapt = (c, n) => { if (!c) return suggest(n); const d = { ...c, believer: (c.believer || 0) + n - total(c) }; return d.believer >= 0 && !wrong(d, n) ? d : suggest(n); };

/* ---------- small questions ---------- */
export const seatOf = (g, role) => g.seats.findIndex(p => p.role === role);
export const awake = g => g.seats.map((p, i) => i).filter(i => g.seats[i].up);
const up = (g, i) => i >= 0 && g.seats[i].up;
export const side = (g, i) => { const r = g.seats[i].role; return r === 'saul' ? 'grey' : r === 'nicodemus' ? (g.converted ? 'blue' : 'red') : RED.includes(r) ? 'red' : 'blue'; };
const name = (g, i) => g.seats[i].name;
export const names = (g, a) => a.map(i => name(g, i)).sort((p, q) => (p < q ? -1 : 1)); // the order must not tell who is who
export const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const note = (g, i, text) => { g.seats[i].notes.push(text); };
const tell = (g, text, icon) => { g.told.push({ note: text, icon }); }; // for the chat; room.js takes it from there
export const onCross = g => g.cross === g.round;
/* Would tonight's attack put its target to sleep? Not if Peter guards, nor the night after Stephen was voted out. */
export const strikes = g => g.night.hit != null && g.shield !== g.round && g.night.hit !== g.night.guard;
/* The special skills that are asked for tonight: awake, not used up. Judas may kiss from night 3. King Saul is asked every night. */
export const asked = (g, i) => { const r = g.seats[i].role; return g.seats[i].up && SPECIAL.includes(r) && !g.used[r] && (r !== 'judas' || g.round >= 3); };
/* This step must not tell whether somebody is awake: it depends only on what everybody knows. */
const hasLate = g => (g.counts.jesus && g.round >= 3) || SPECIAL.some(r => g.counts[r] && !g.used[r]);
export const lastChance = g => (g.quiet === QUIET - 1 && !g.moved) || g.round === LAST_DAY; // the game may end tonight without a winner

/* Whom may this player point at now? The page shows it, and act() checks it again. */
export const targets = (g, i, act) => {
  const all = g.seats.map((p, k) => k), N = g.night;
  if (act === 'wake') return all.filter(k => k !== i && !g.seats[k].up && N.was[k] && !(g.list || []).includes(k));
  const live = all.filter(k => g.seats[k].up);
  if (act === 'vote') return live;
  if (act === 'attack') return live.filter(k => !N.pack.includes(k));
  return live.filter(k => k !== i && (act !== 'peter' || k !== g.guarded));
};

/* ---------- the steps ---------- */
const begin = (g, step, len) => { g.step = step; g.len = len; g.n++; g.ready = []; g.last = false; return true; };

/* fixed: the roles that the key holder has set, by seat; the other seats get the rest of the deck by chance. */
export const deal = (people, counts, rnd, minutes = 5, times, fixed = []) => {
  const deck = DECK.flatMap(r => Array(counts[r] || 0).fill(r));
  for (const r of fixed) if (r) deck.splice(deck.indexOf(r), 1);
  for (let i = deck.length - 1; i > 0; i--) { const j = rnd(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const g = {
    v: 1, n: 0, round: 1, minutes, pace: pace({ pace: times }), counts: { ...counts }, told: [], todo: [],
    seats: people.map((p, i) => ({ name: p.name, look: p.look, role: fixed[i] || deck.shift(), up: true, at: 0, notes: [] })),
    used: {}, accused: [], converted: 0, medium: 0, mediumSeat: null, cross: 0, due: 0, shield: 0, guarded: null, list: null,
    quiet: 0, moved: false, evening: false, night: null, news: null, falling: null, vote: null, tally: null, end: null,
  };
  begin(g, 'cards', TIMES.cards); return g;
};

const night = g => {
  const J = seatOf(g, 'judas'), M = seatOf(g, 'jesus'), pack = awake(g).filter(i => PACK.includes(g.seats[i].role));
  g.evening = false; g.moved = false; g.falling = null; g.vote = g.tally = g.news = null;
  g.night = { was: g.seats.map(p => !p.up), pack: pack.length ? pack : up(g, J) ? [J] : [], stones: {}, marks: {}, seq: 0, locked: [], guard: null, check: null, wake: null, shut: [], hit: null, save: null, use: {}, queue: [], ev: null, vision: null };
  if (g.round === 3 && up(g, M)) { // Omniscience
    g.list = g.seats.map((p, i) => i).filter(i => side(g, i) === 'red' && i !== J);
    const S = seatOf(g, 'samuel');
    note(g, M, `Night 3: ${S < 0 ? '' : `${name(g, S)} is Samuel. `}${g.list.length ? `${list(g.list.map(i => name(g, i)))} ${g.list.length > 1 ? 'are' : 'is'} Red.` : 'Nobody on your list is Red.'}`);
  }
  return begin(g, 'night', pace(g).choose + (g.round === 1 || (g.round === 3 && g.counts.jesus) ? TIMES.verse : 0));
};

/* Has everybody done what this part of the night asks of them? Then it ends early (the owner's decision: also if nobody was asked, although a short part can tell that somebody is asleep). */
export const settled = g => {
  const N = g.night, someone = f => g.seats.some((p, i) => f(p.role, p.up, i));
  switch (g.step) {
    case 'night': return N.pack.every(i => N.locked.includes(i)) && !someone((r, on, i) => (r === 'peter' && on && N.guard == null && targets(g, i, 'peter').length) || (r === 'samuel' && on && !N.check)
      || (r === 'jesus' && on && g.round === 3 && !N.shut.includes(i)) || (r === 'jesus' && !on && g.due === g.round && N.wake == null && targets(g, i, 'wake').length));
    case 'late': return !someone((r, on, i) => (asked(g, i) && N.use[r] == null) || (r === 'jesus' && on && g.round >= 3 && N.save == null && strikes(g) && N.hit !== i));
    case 'event': return !!N.ev.result;
    case 'answer': return true;
    case 'samson': return g.pillar != null;
    default: return false;
  }
};
/* How long this part lasts at least, in seconds: a passage has to be read. */
export const least = g => (g.step === 'night' && g.len > pace(g).choose ? TIMES.verse : 0);

/* The most stones decide. A tie: the player who was chosen first, and has had a stone ever since. N.marks[player]: when each of their stones came. */
export const target = N => { let best = null; for (const k in N.marks) { const m = N.marks[k], n = m.length; if (n && (!best || n > best.n || (n === best.n && m[0] < best.at))) best = { n, at: m[0], k: +k }; } return best ? best.k : null; };
const lay = (N, i, k) => { const old = N.stones[i]; if (old === k) return; if (old != null) N.marks[old].pop(); if (k == null) delete N.stones[i]; else { N.stones[i] = k; (N.marks[k] = N.marks[k] || []).push(++N.seq); } };

const endNight = g => { g.night.hit = target(g.night); g.guarded = g.night.guard; return hasLate(g) ? begin(g, 'late', pace(g).choose) : dawn(g); };
const event = g => { const N = g.night, r = N.queue.shift(); N.vision = null; if (!r) return dawn(g); N.ev = { role: r, who: seatOf(g, r), target: null, result: null }; return begin(g, 'event', pace(g).choose); };

/* Falling asleep. Jesus rises three rounds later after a sacrifice, the kiss or the vote, and always if the kiss has hit in this round. */
const sleep = (g, i, how) => {
  const p = g.seats[i]; p.up = false; p.at = g.round * 2 + (g.evening ? 1 : 0); g.moved = true;
  if (p.role === 'jesus') g.due = ['save', 'vote', 'cross'].includes(how) || onCross(g) ? g.round + 3 : 0;
  if (p.role === 'samson' && (how === 'attack' || how === 'vote')) g.falling = i;
  if (p.role === 'stephen' && how === 'vote') g.shield = g.round + 1;
};
const when = g => (g.evening ? `Evening of day ${g.round}` : `Morning of day ${g.round}`);
const news = (g, o) => { g.news = { evening: g.evening, seats: [], ...o }; return begin(g, 'news', o.kind === 'rise' ? TIMES.rise : TIMES.news); };

/* What happens at dawn and in the evening, one thing after the other. Each part starts a step (true) or is skipped (false). */
const flow = g => { while (!g.end && g.todo.length) if (PART[g.todo.shift()](g)) return true; return true; };
const dawn = g => { g.todo = ['attack', 'samson', 'rise', 'count']; return flow(g); };
const PART = {
  attack: g => {
    const hit = strikes(g), i = !hit ? null : g.night.save ? seatOf(g, 'jesus') : g.night.hit;
    if (i != null) sleep(g, i, g.night.save ? 'save' : 'attack');
    tell(g, `${when(g)}. ${i == null ? 'Nobody' : name(g, i)} fell asleep in the night.`, 'sun');
    return news(g, { kind: 'fall', seats: i == null ? [] : [i] });
  },
  samson: g => { if (g.falling == null) return false; g.pillar = null; return begin(g, 'samson', pace(g).choose); },
  taken: g => {
    const s = g.falling, k = g.pillar; g.falling = null; if (k != null) sleep(g, k, 'pillar');
    tell(g, `${name(g, s)} was Samson and ${k == null ? 'took nobody along' : `took ${name(g, k)} along`}.`, 'stone');
    return news(g, { kind: 'samson', who: s, seats: k == null ? [] : [k] });
  },
  rise: g => {
    const J = seatOf(g, 'jesus'); if (!g.due || g.due !== g.round || J < 0 || g.seats[J].up) return false;
    const can = i => i !== J && !g.seats[i].up && g.night.was[i] && side(g, i) === 'blue', all = g.seats.map((p, i) => i).filter(can).sort((a, b) => g.seats[a].at - g.seats[b].at || a - b);
    const c = g.night.wake != null && can(g.night.wake) ? g.night.wake : all.length ? all[0] : null, back = c == null ? [J] : [J, c];
    for (const i of back) g.seats[i].up = true;
    g.due = 0; g.moved = true; tell(g, `${when(g)}. ${list(names(g, back))} ${back.length > 1 ? 'are' : 'is'} awake again.`, 'sun');
    return news(g, { kind: 'rise', seats: back.sort((a, b) => a - b) });
  },
  cross: g => {
    const J = seatOf(g, 'jesus'); if (!onCross(g) || !up(g, J)) return false;
    sleep(g, J, 'cross'); tell(g, `${when(g)}. ${name(g, J)} fell asleep.`, 'moon'); return news(g, { kind: 'fall', seats: [J] });
  },
  count: g => {
    const live = awake(g), red = live.filter(i => side(g, i) === 'red').length, blue = live.filter(i => side(g, i) === 'blue').length;
    if (!red) return finish(g, 'blue', 'Every Red player is asleep.');
    if (red >= blue) return finish(g, 'red', blue ? `${red === blue ? 'As many' : 'More'} Red ${red === blue ? 'as' : 'than'} Blue players are awake.` : 'Every Blue player is asleep.');
    if (!g.evening) { if (onCross(g)) note(g, seatOf(g, 'jesus'), `Night ${g.round}: you were kissed.`); return begin(g, 'talk', g.minutes * 60); } // not before the talk: nobody learns of the kiss earlier
    g.quiet = g.moved ? 0 : g.quiet + 1;
    if (g.quiet >= QUIET) return finish(g, null, 'Nobody fell asleep or woke for three days.');
    if (g.round >= LAST_DAY) return finish(g, null, `${LAST_DAY} days have passed.`);
    g.round++; return night(g);
  },
};
const finish = (g, win, why) => { g.end = { win, why, day: g.round }; g.todo = []; return begin(g, 'end', 0); };
export const stop = g => finish(g, null, 'The players stopped this game.');

/* Who has won? Jesus needs Nicodemus on the Blue side; King Saul needs the Medium and himself awake when Red wins. */
export const won = (g, i) => {
  const w = g.end && g.end.win, r = g.seats[i].role; if (!w) return false;
  if (r === 'saul') return w === 'red' && !!g.medium && g.seats[g.mediumSeat].up && g.seats[i].up;
  if (r === 'jesus') return w === 'blue' && !!g.converted;
  return side(g, i) === w;
};

/* The votes: the most stones on one player, more than for anybody else and more than for nobody. */
const count = g => {
  const stones = {}, on = g.vote.on; let nobody = 0;
  for (const i of awake(g)) { const k = on[i]; if (k == null || (onCross(g) && g.seats[i].role === 'jesus')) continue; if (k === NOBODY) nobody++; else stones[k] = (stones[k] || 0) + 1; }
  const top = Math.max(0, ...Object.values(stones)), first = Object.keys(stones).filter(k => stones[k] === top), out = first.length === 1 && top > nobody ? +first[0] : null;
  g.tally = { stones, nobody, out, on: { ...on }, awake: awake(g).length }; g.evening = true;
  const lines = [...Object.keys(stones).sort((a, b) => stones[b] - stones[a] || a - b).map(k => `${name(g, k)}: ${list(names(g, Object.keys(on).filter(i => on[i] === +k)))}`), ...(nobody ? [`Nobody: ${list(names(g, Object.keys(on).filter(i => on[i] === NOBODY)))}`] : [])];
  tell(g, `Vote of day ${g.round}. ${lines.length ? lines.join('. ') : 'Nobody voted'}. ${out == null ? 'Nobody falls asleep.' : `${name(g, out)} falls asleep.`}`, 'stone');
  if (out != null) sleep(g, out, 'vote');
  g.todo = ['samson', 'cross', 'count']; return begin(g, 'result', TIMES.result);
};

/* ---------- the time of a step is up ---------- */
const OVER = {
  cards: night,
  night: endNight,
  late: g => { g.night.queue = SPECIAL.filter(r => g.night.use[r]); return event(g); },
  event: g => { const e = g.night.ev; if (e.role === 'saul' && e.result === 'yes') g.night.vision = e.target; return begin(g, 'answer', TIMES.answer); },
  answer: event,
  news: flow,
  samson: g => { g.todo.unshift('taken'); return flow(g); },
  talk: g => { g.vote = { on: {}, done: [] }; return begin(g, 'vote', pace(g).choose); },
  vote: count,
  result: flow,
  end: () => false,
};
export const over = g => OVER[g.step](g);

/* ---------- what a player does ---------- */
const right = (g, i, act, k) => Number.isInteger(k) && targets(g, i, act).includes(k);
const SKILL = {
  saul: (g, i, k) => {
    if (g.medium) return 'show'; // the Medium is already here, so this is only for show
    if (g.seats[k].role !== 'priest') { note(g, i, `Night ${g.round}: ${name(g, k)} was not the one.`); return 'no'; }
    g.seats[k].role = 'medium'; g.medium = g.round; g.mediumSeat = k; note(g, i, `Night ${g.round}: ${name(g, k)} became the Medium.`);
    note(g, k, `Night ${g.round}: you became the Medium. ${name(g, seatOf(g, 'samuel'))} is Samuel.`); return 'yes';
  },
  nicodemus: (g, i, k) => { g.used.nicodemus = g.round; const y = g.seats[k].role === 'jesus'; if (y) g.converted = g.round; note(g, i, `Night ${g.round}: ${name(g, k)} ${y ? 'is Jesus. You are Blue now.' : 'is not Jesus. You stay Red.'}`); return y ? 'yes' : 'no'; },
  judas: (g, i, k) => { g.used.judas = g.round; const y = g.seats[k].role === 'jesus'; if (y) g.cross = g.round; note(g, i, `Night ${g.round}: ${name(g, k)} ${y ? 'is Jesus.' : 'is not Jesus.'}`); return y ? 'yes' : 'no'; },
  caiaphas: (g, i, k) => { g.used.caiaphas = g.round; if (!g.accused.includes(k)) g.accused.push(k); note(g, i, `Night ${g.round}: you accused ${name(g, k)}.`); return 'yes'; },
};
/* What Samuel sees. An accusation is used up by the next check, whatever it shows. */
const look = (g, k) => { const r = g.seats[k].role, acc = g.accused.includes(k); g.accused = g.accused.filter(x => x !== k); return r === 'judas' || r === 'nathanael' ? 'blue' : acc || side(g, k) === 'red' ? 'red' : 'blue'; };

/* a: { do, seat }. Returns true if the action is allowed and has changed something. */
export const act = (g, i, a) => {
  const p = g.seats[i], N = g.night, r = p.role, k = a.seat, on = p.up;
  switch (g.step) {
    case 'cards': if (a.do !== 'ready' || g.ready.includes(i)) return false; g.ready.push(i); if (g.ready.length === g.seats.length) over(g); return true;
    case 'night':
      if (a.do === 'sleep') { if (N.shut.includes(i) || !((r === 'samuel' && N.check) || (r === 'jesus' && g.round === 3 && on))) return false; N.shut.push(i); return true; }
      if (N.pack.includes(i) && !N.locked.includes(i)) {
        if (a.do === 'pick') { if (k !== null && !right(g, i, 'attack', k)) return false; if ((N.stones[i] ?? null) === k) return false; lay(N, i, k); return true; }
        if (a.do === 'attack') { if (N.stones[i] == null) return false; N.locked.push(i); return true; }
        return false;
      }
      if (a.do !== 'act') return false;
      if (r === 'peter' && on && N.guard == null && right(g, i, 'peter', k)) { N.guard = k; note(g, i, `Night ${g.round}: you guarded ${name(g, k)}.`); return true; }
      if (r === 'samuel' && on && !N.check && right(g, i, 'samuel', k)) { N.check = { target: k, result: look(g, k) }; note(g, i, `Night ${g.round}: ${name(g, k)} looked ${N.check.result === 'red' ? 'Red' : 'Blue'}.`); return true; }
      if (r === 'jesus' && !on && g.due === g.round && N.wake == null && right(g, i, 'wake', k)) { N.wake = k; return true; }
      return false;
    case 'late':
      if (r === 'jesus' && on && g.round >= 3 && N.save == null && strikes(g) && N.hit !== i) { if (a.do === 'save') { N.save = true; note(g, i, `Night ${g.round}: you fell asleep in place of ${name(g, N.hit)}.`); return true; } if (a.do === 'sleep') { N.save = false; return true; } return false; }
      if (asked(g, i) && N.use[r] == null && (a.do === 'use' || a.do === 'keep')) { N.use[r] = a.do === 'use'; return true; }
      return false;
    case 'event': case 'answer': {
      const e = N.ev;
      if (a.do === 'sleep') { if (N.shut.includes(e.role + ':' + i) || !((e.who === i && e.result) || N.vision === i)) return false; N.shut.push(e.role + ':' + i); return true; }
      if (g.step !== 'event' || e.who !== i || e.result || a.do !== 'act' || !right(g, i, e.role, k)) return false;
      e.target = k; e.result = SKILL[e.role](g, i, k); return true;
    }
    case 'samson': if (g.falling !== i || a.do !== 'act' || g.pillar != null || !right(g, i, 'samson', k)) return false; g.pillar = k; return true;
    case 'talk': if (a.do !== 'vote' || !on || g.ready.includes(i)) return false; g.ready.push(i); if (g.ready.length * 2 > awake(g).length) g.last = true; return true; // the clock drops to 20 seconds, and further when everybody is ready
    case 'vote': {
      const V = g.vote, cross = onCross(g) && r === 'jesus'; if (!on || V.done.includes(i)) return false;
      if (a.do === 'pick') { if (cross || (k !== NOBODY && !right(g, i, 'vote', k)) || V.on[i] === k) return false; V.on[i] = k; return true; }
      if (a.do !== 'done' || (!cross && V.on[i] == null)) return false;
      V.done.push(i); if (V.done.length === awake(g).length) over(g); return true;
    }
    default: return false;
  }
};
