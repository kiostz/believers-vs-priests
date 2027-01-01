/* Believers vs Priests: tests of the rules (../src/rules.js) against section 7 of the design.
 * Plain Node, no packages:  node test/rules.js   One line per group, exit code 1 if anything is wrong. */
import words from '../../assets/words.js';
import assert from 'node:assert/strict';
import { TIMES, NOBODY, LAST_DAY, DECK, LEAST, MOST, total, suggest, wrong, adapt, seatOf, awake, side, lastChance, targets, deal, stop, won, over, act } from '../src/rules.js';
import { view } from '../src/views.js';

/* ---------- tools ---------- */
let checks = 0, broken = 0, fails = [];
const is = (got, want, what) => { checks++; try { assert.deepEqual(got, want); } catch { fails.push(`${what}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); } };
const yes = (x, what) => is(!!x, true, what), no = (x, what) => is(!!x, false, what);
const group = (name, fn) => {
  fails = []; const before = checks;
  try { fn(); } catch (e) { fails.push('stopped: ' + String(e.message).split('\n')[0]); }
  console.log(`${fails.length ? 'WRONG' : 'ok   '} ${name} (${checks - before})`);
  for (const f of fails.slice(0, 10)) console.log('        ' + f);
  if (fails.length) broken++;
};
/* A game in which seat i has the i-th role. Seats are called P00, P01, ... */
const people = Array.from({ length: MOST }, (_, i) => ({ name: 'P' + String(i).padStart(2, '0'), look: i }));
const make = (roles, minutes) => {
  const who = roles.split(' '), counts = {};
  for (const r of who) { const d = r === 'medium' ? 'priest' : r; counts[d] = (counts[d] || 0) + 1; }
  const g = deal(people.slice(0, who.length), counts, () => 0, minutes);
  who.forEach((r, i) => { g.seats[i].role = r; }); return g;
};
const CAST = 'jesus nicodemus samuel peter samson judas stephen caiaphas nathanael saul priest priest priest believer believer believer believer believer';
const [J, NI, SA, PE, SM, JU, ST, CA, NA, KS, P1, P2, P3, B1, B2, B3, B4, B5] = CAST.split(' ').map((r, i) => i);
const cast = change => { const g = make(CAST); if (change) change(g); return g; };
const night = (round = 1, g = cast()) => { g.round = round; over(g); return g; }; // the night of this round has just begun
const down = (g, ...a) => { for (const i of a) { g.seats[i].up = false; g.seats[i].at = 2; } return g; };
const steps = (g, until) => { const a = []; while (g.step !== 'end' && a.length < 400) { over(g); a.push(g.step); if (g.step === until) break; } return a; };
const pass = (g, until) => { steps(g, until); return g; }; // at least one step on, until this one
const pick = (g, i, k) => act(g, i, { do: 'pick', seat: k }), go = (g, i, k) => act(g, i, { do: 'act', seat: k }), say = (g, i, what) => act(g, i, { do: what });
const use = (g, i, k) => { if (g.step === 'night') over(g); say(g, i, 'use'); pass(g, 'event'); go(g, i, k); return g; }; // one special skill tonight
const elect = (g, k) => { if (g.step !== 'vote') pass(g, 'vote'); for (const i of awake(g)) pick(g, i, k); over(g); return g; }; // everybody votes for k
const notes = (g, i) => g.seats[i].notes.map(x => words.say(x)).join(' ');

/* ---------- 7.3 ---------- */
group('suggested mixes', () => {
  const nine = 'jesus nicodemus samuel peter samson', eleven = nine + ' judas stephen', eighteen = eleven + ' caiaphas', big = eighteen + ' nathanael';
  const T = [[6, 'samuel saul', 1, 3], [7, 'samuel peter samson caiaphas', 1, 2], [8, 'samuel peter samson caiaphas', 1, 3], [9, nine, 2, 2], [10, nine + ' saul', 2, 2], [11, eleven, 2, 2], [12, eleven, 2, 3], [13, eleven + ' saul', 2, 3], [14, eleven, 3, 4], [15, eleven + ' saul', 3, 4], [16, eleven, 4, 5], [17, eleven + ' saul', 4, 5], [18, eighteen, 4, 6], [19, eighteen, 4, 7], [20, eighteen + ' saul', 4, 7], [21, big, 5, 7], [22, big + ' saul', 5, 7], [23, big, 6, 8], [24, big + ' saul', 6, 8], [25, big, 7, 9], [26, big + ' saul', 7, 9], [27, big, 8, 10]];
  is(T.map(t => t[0]), Array.from({ length: MOST - LEAST + 1 }, (_, i) => LEAST + i), 'group sizes');
  for (const [n, roles, priest, believer] of T) {
    const want = { priest, believer }; for (const r of roles.split(' ')) want[r] = 1;
    const c = suggest(n), sorted = o => Object.entries(o).filter(e => e[1]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    is(sorted(c), sorted(want), `mix for ${n}`); is(total(c), n, `cards for ${n}`); is(wrong(c, n), '', `mix for ${n} may start`);
  }
});
group('which mixes may start, and Believers who come and go', () => {
  const bad = (c, n, what) => yes(wrong(c, n ?? total(c)), what), good = (c, what) => is(wrong(c, total(c)), '', what);
  good({ priest: 1, believer: 5 }, 'priest and believers'); bad({ believer: 6 }, 6, 'no priest'); bad({ priest: 9, believer: 12, samuel: 1, peter: 1 }, null, 'nine priests');
  bad({ priest: 1, believer: 13 }, null, 'thirteen believers'); bad({ priest: 1, samuel: 2, believer: 4 }, null, 'two Samuels'); bad({ priest: 1, believer: 5 }, 7, 'a card is missing'); bad({ priest: 1, believer: 6 }, 6, 'a card too many');
  bad({ priest: 1, jesus: 1, believer: 6 }, null, 'Jesus without Nicodemus'); bad({ priest: 1, nicodemus: 1, believer: 6 }, null, 'Nicodemus without Jesus'); bad({ priest: 1, judas: 1, believer: 6 }, null, 'Judas without Jesus');
  bad({ priest: 1, caiaphas: 1, believer: 6 }, null, 'Caiaphas without Samuel'); bad({ priest: 1, saul: 1, believer: 6 }, null, 'King Saul without Samuel');
  good({ priest: 2, believer: 4 }, '4 Blue, 2 Red'); bad({ priest: 3, believer: 4 }, null, '4 Blue, 3 Red'); bad({ priest: 2, samson: 1, believer: 3 }, null, 'Samson with 4 to 2'); good({ priest: 2, samson: 1, believer: 4 }, 'Samson with 5 to 2');
  bad({ priest: 2, samuel: 1, saul: 1, believer: 2 }, null, 'King Saul does not count as Blue'); good({ priest: 2, samuel: 1, saul: 1, believer: 3 }, '4 Blue, 2 Red and King Saul');
  is(adapt({ priest: 2, believer: 5 }, 9), { priest: 2, believer: 7 }, 'two more people'); is(adapt({ priest: 3, believer: 5 }, 7), { priest: 3, believer: 4 }, 'never back to the suggestion, also if it does not fit'); is(adapt(null, 12), suggest(12), 'no mix of its own');
});

/* ---------- 7.4, main part ---------- */
group('attack: most stones, a tie goes to the player who was chosen first', () => {
  const hit = (...moves) => { const g = night(); for (const [i, k] of moves) pick(g, i, k); over(g); return g.night.hit; };
  is(hit([P1, B1], [P2, B2]), B1, '1:1, B1 first'); is(hit([P1, B2], [P2, B1]), B2, '1:1, B2 first');
  is(hit([P1, B1], [P2, B2], [P1, B3], [P1, B1]), B2, 'a break starts the time again');
  is(hit([P1, B1], [P2, B2], [P3, B2], [CA, B1]), B1, '2:2, B1 was chosen first'); is(hit([P1, B2], [P2, B1], [P3, B1], [CA, B2]), B2, '2:2, B2 was chosen first');
  is(hit([P1, B1], [P2, B1], [P3, B2], [CA, B2], [P1, B3], [P1, B1]), B1, '2:2, and one stone never left B1'); is(hit([P1, B1], [P2, B2], [P1, B3], [P1, B1]), B2, '1:1 after a break of B1'); is(hit([P1, B2], [P2, B1], [P3, B1]), B1, 'more stones win');
  is(hit(), null, 'no stones'); is(hit([P1, B1], [P1, null]), null, 'the only stone taken back');
  const g = night(); pick(g, P1, B1); no(pick(g, P1, B1), 'same window again'); no(say(g, P2, 'attack'), 'lock without a stone'); yes(say(g, P1, 'attack'), 'lock'); no(pick(g, P1, B2), 'a locked stone moves'); pick(g, P2, B2); over(g); is(g.night.hit, B1, 'locked or not is the same');
});
group('attackers, and Judas alone', () => {
  let g = night(); const pack = [CA, P1, P2, P3]; is(g.night.pack, pack, 'attackers'); is(targets(g, P1, 'attack'), awake(g).filter(i => !pack.includes(i)), 'whom they may choose');
  for (const i of [J, NI, SA, JU, KS, B1]) no(pick(g, i, B2), `seat ${i} lays a stone`);
  for (const k of [P1, P2, CA]) no(pick(g, P1, k), `stone on attacker ${k}`);
  for (const k of [JU, NI, KS]) yes(pick(g, P1, k), `stone on seat ${k}`);
  g = night(2, cast(x => { x.seats[P1].role = 'medium'; x.medium = 1; x.mediumSeat = P1; down(x, P2, P3, CA); })); is(g.night.pack, [P1], 'the Medium goes on attacking'); no(pick(g, JU, B1), 'Judas while the Medium is awake');
  no(pick(g, P1, P2), 'stone on a sleeper');
  g = night(2, down(cast(), P1, P2, P3)); is(g.night.pack, [CA], 'Caiaphas alone');
  g = night(2, down(cast(), P1, P2, P3, CA)); is(g.night.pack, [JU], 'Judas alone'); is(targets(g, JU, 'attack'), awake(g).filter(i => i !== JU), 'Judas may choose anybody else');
  yes(pick(g, JU, NI), 'Judas lays a stone'); pass(g, 'news'); is(g.news.seats, [NI], 'Judas alone attacks'); no(g.seats[NI].up, 'and the target sleeps');
  g = night(2, down(cast(), P1, P2, P3, CA, JU)); is(g.night.pack, [], 'no attacker'); pass(g, 'news'); is(g.news.seats, [], 'no attack');
});
group('Peter', () => {
  let g = night(); pick(g, P1, B1); yes(go(g, PE, B1), 'guards'); no(go(g, PE, B2), 'chooses twice'); pass(g, 'news'); is(g.news.seats, [], 'guarded: nobody falls asleep'); yes(g.seats[B1].up, 'guarded player awake');
  pass(g, 'night'); is(g.round, 2, 'round'); no(go(g, PE, B1), 'the same player the next night'); no(targets(g, PE, 'peter').includes(B1), 'offered the next night'); yes(go(g, PE, B2), 'somebody else');
  pass(g, 'night'); is(g.round, 3, 'round'); yes(go(g, PE, B1), 'again after a night in between');
  g = night(); go(g, PE, B1); pass(g, 'night'); pass(g, 'night'); yes(go(g, PE, B1), 'again after guarding nobody');
  g = night(1, down(cast(), B5)); no(go(g, PE, PE), 'guards himself'); no(go(g, PE, B5), 'guards a sleeper'); pick(g, P1, B1); go(g, PE, B2); pass(g, 'news'); is(g.news.seats, [B1], 'guarding another one does not help');
});
group('Samuel: the four lines in order, accusation used up by one check', () => {
  const see = (k, change) => { const g = night(2, cast(change)); go(g, SA, k); return g.night.check && g.night.check.result; }, acc = k => g => { g.accused = [k]; };
  is(see(JU), 'blue', 'Judas'); is(see(NA), 'blue', 'Nathanael'); is(see(JU, acc(JU)), 'blue', 'Judas accused'); is(see(NA, acc(NA)), 'blue', 'Nathanael accused');
  is(see(B1, acc(B1)), 'red', 'Believer accused'); is(see(KS, acc(KS)), 'red', 'King Saul accused'); is(see(J, acc(J)), 'red', 'Jesus accused');
  for (const k of [P1, CA, NI]) is(see(k), 'red', `Red seat ${k}`); is(see(P1, g => { g.seats[P1].role = 'medium'; }), 'red', 'the Medium');
  is(see(NI, g => { g.converted = 1; }), 'blue', 'Nicodemus converted'); is(see(NI, g => { g.converted = 1; g.accused = [NI]; }), 'red', 'Nicodemus converted and accused');
  for (const k of [KS, J, PE, SM, ST, B1]) is(see(k), 'blue', `seat ${k}`);
  for (const k of [B1, JU, NA, P1]) { const g = night(2, cast(x => { x.accused = [k, B2]; })); go(g, SA, k); is(g.accused, [B2], `accusation of ${k} used up, the other one kept`); }
  let g = night(1); go(g, SA, B1); is(g.night.check.result, 'blue', 'before'); use(g, CA, B1); is(g.accused, [B1], 'accused'); pass(g, 'night'); down(g, CA); go(g, SA, B2); is(g.night.check.result, 'blue', 'somebody else'); pass(g, 'night');
  go(g, SA, B1); is(g.night.check.result, 'red', 'two nights later, Caiaphas asleep'); pass(g, 'night'); if (g.step === 'night') { go(g, SA, B1); is(g.night.check.result, 'blue', 'second check'); }
  g = night(1, down(cast(), B5)); no(go(g, SA, SA), 'himself'); no(go(g, SA, B5), 'a sleeper'); go(g, SA, B1); no(go(g, SA, B2), 'two checks'); g = night(1, down(cast(), SA)); no(go(g, SA, B1), 'asleep');
});
group('the list of Jesus on night 3', () => {
  let g = night(3); is(g.list, [NI, CA, P1, P2, P3], 'the list'); no(/Samuel|P02/.test(notes(g, J)), 'Samuel is named'); no(/P05|P09/.test(notes(g, J)), 'Judas or King Saul is named');
  g = night(3, cast(x => { x.converted = 2; x.seats[P2].role = 'medium'; down(x, P1, CA); })); is(g.list, [CA, P1, P2, P3], 'sleepers and the Medium, not a converted Nicodemus');
  g = night(3, down(cast(), J)); is(g.list, null, 'Jesus asleep'); is(notes(g, J), '', 'Jesus asleep, note'); pass(g, 'night'); is(g.list, null, 'not shown later');
  for (const r of [1, 2, 4]) is(night(r).list, null, `night ${r}`);
});
group('what the marks by day show (my-marks design, section 4)', () => {
  const day = g => pass(g, 'talk'), marks = (g, i) => view(g, i)[1].known, red = m => Object.keys(m || {}).filter(k => m[k] === 'red').map(Number);
  let g = night(3); g.accused = [B1]; const [s, d] = view(g, J); is(s, 'sees', 'the screen of night 3'); no(/amuel/.test(JSON.stringify({ ...d, counts: 0 })), 'Samuel is on the screen of Jesus'); is(d.players.map(p => p.camp || ''), g.seats.map((p, i) => (i === J ? '' : [NI, CA, P1, P2, P3].includes(i) ? 'red' : 'blue')), 'the lights of night 3');
  day(g); is(red(marks(g, J)), [NI, CA, P1, P2, P3], 'Red for Jesus by day, an accused player stays Blue'); is(Object.keys(marks(g, J)).length, g.seats.length - 1, 'everybody but himself'); is([marks(g, J)[JU], marks(g, J)[KS], marks(g, J)[NA]], ['blue', 'blue', 'blue'], 'Judas, King Saul and Nathanael');
  const was = marks(g, J); g.converted = 3; g.seats[P1].role = 'medium'; g.medium = 3; g.mediumSeat = P1; is(marks(g, J), was, 'the marks of Jesus follow the game'); pass(g, 'vote'); is(marks(g, J), was, 'in the vote');
  down(g, J); is(marks(g, J), undefined, 'Jesus asleep'); g.seats[J].up = true; is(marks(g, J), was, 'Jesus awake again');
  g = day(night(2)); is(marks(g, J), undefined, 'Jesus before night 3'); g = night(3, down(cast(), J)); day(g); g.seats[J].up = true; is(marks(g, J), undefined, 'Jesus was asleep on night 3');
  g = night(1); go(g, SA, B1); day(g); is(marks(g, SA), { [B1]: 'blue' }, 'a Believer'); g = pass(g, 'night'); go(g, SA, P1); day(g); is(marks(g, SA), { [B1]: 'blue', [P1]: 'red' }, 'two answers');
  for (const [k, c] of [[JU, 'blue'], [KS, 'blue'], [NA, 'blue'], [NI, 'red'], [CA, 'red']]) { g = night(1); go(g, SA, k); is(marks(day(g), SA), { [k]: c }, `Samuel checks seat ${k}`); }
  g = night(1); g.accused = [B1]; go(g, SA, B1); day(g); is(marks(g, SA), { [B1]: 'red' }, 'a false answer stays'); pass(g, 'night'); go(g, SA, B1); is(marks(day(g), SA), { [B1]: 'blue' }, 'the later answer counts');
  g = day(night(1)); is(marks(g, KS), undefined, 'King Saul before the Medium'); g = day(use(night(1), KS, B1)); is(marks(g, KS), undefined, 'King Saul was wrong'); g = day(use(night(1), KS, P1)); is([marks(g, KS), marks(g, P1)], [{ [P1]: 'medium' }, { [SA]: 'samuel' }], 'King Saul and the Medium');
  for (const i of [NI, SA, PE, SM, JU, ST, CA, NA, P2, P3, B1]) is(marks(g, i), undefined, `seat ${i} has marks`);
  g = night(1); delete g.looks; go(g, SA, B1); is(marks(day(g), SA), { [B1]: 'blue' }, 'a game from before the update');
});

/* ---------- 7.4, the end of the night ---------- */
group('sacrifice', () => {
  const eve = (k, round = 3, change) => { const g = night(round, cast(change)); if (k != null) pick(g, P1, k); return g; };
  let g = eve(B1); over(g); is(g.step, 'late', 'step'); no(say(g, B1, 'save'), 'somebody else'); yes(say(g, J, 'save'), 'yes'); no(say(g, J, 'sleep'), 'final'); pass(g, 'news'); is(g.news.seats, [J], 'Jesus instead'); yes(g.seats[B1].up, 'saved'); no(g.seats[J].up, 'Jesus asleep'); is(g.due, 6, 'rises');
  g = eve(B1); over(g); yes(say(g, J, 'sleep'), 'no'); no(say(g, J, 'save'), 'final'); pass(g, 'news'); is(g.news.seats, [B1], 'not saved'); g = eve(B1); pass(g, 'news'); is(g.news.seats, [B1], 'no answer');
  for (const r of [1, 2]) { g = eve(B1, r); over(g); no(say(g, J, 'save'), `night ${r}`); }
  g = eve(B1); go(g, PE, B1); over(g); no(say(g, J, 'save'), 'guarded'); g = eve(B1, 3, x => { x.shield = 3; }); over(g); no(say(g, J, 'save'), "Stephen's effect"); g = eve(J); over(g); no(say(g, J, 'save'), 'attack on Jesus');
  g = eve(null); over(g); no(say(g, J, 'save'), 'no attack'); g = eve(B1, 3, x => down(x, J)); over(g); no(say(g, J, 'save'), 'asleep');
  g = eve(SM); over(g); say(g, J, 'save'); is(steps(g, 'talk'), ['news', 'talk'], 'a saved Samson takes nobody');
});
group('attack on Jesus: no rising', () => {
  const g = night(3); pick(g, P1, J); pass(g, 'news'); is(g.news.seats, [J], 'falls asleep'); let rose = false; while (g.step !== 'end') { over(g); rose ||= g.seats[J].up; } no(rose, 'Jesus is back'); is(g.end.day, 6, 'three quiet days later');
});
group('the kiss: cross, attack, sacrifice, vote, Samson', () => {
  const kissed = (hit, save) => { const g = night(3); if (hit != null) pick(g, P1, hit); over(g); if (save) say(g, J, 'save'); return use(g, JU, J); };
  let g = kissed(); is([g.cross, g.night.ev.result], [3, 'yes'], 'hits'); pass(g, 'vote'); yes(g.seats[J].up, 'awake by day'); no(pick(g, J, B1), 'votes'); no(pick(g, J, NOBODY), 'votes for nobody'); yes(say(g, J, 'done'), 'done without a choice');
  is(steps(g, 'night'), ['result', 'news', 'night'], 'the evening'); no(g.seats[J].up, 'asleep'); is(g.due, 6, 'rises');
  g = kissed(J); pass(g, 'news'); is([g.news.seats, g.due], [[J], 6], 'kiss, then attack'); is(steps(g, 'night'), ['talk', 'vote', 'result', 'night'], 'falls asleep only once');
  g = kissed(B1, true); pass(g, 'news'); is([g.news.seats, g.due, g.seats[B1].up], [[J], 6, true], 'sacrifice, then kiss'); is(steps(g, 'night'), ['talk', 'vote', 'result', 'night'], 'falls asleep only once');
  g = kissed(); elect(g, J); is([g.tally.out, g.due], [J, 6], 'voted out'); is(steps(g, 'night'), ['night'], 'falls asleep only once');
  g = kissed(SM); pass(g, 'samson'); yes(go(g, SM, J), 'Samson takes Jesus'); over(g); is([g.news.seats, g.due], [[J], 6], 'taken at dawn');
  g = kissed(); elect(g, SM); over(g); is(g.step, 'samson', 'Samson first'); go(g, SM, J); over(g); is([g.news.seats, g.due], [[J], 6], 'taken in the evening'); is(steps(g, 'night'), ['night'], 'falls asleep only once');
  g = night(3); pick(g, P1, SM); pass(g, 'samson'); go(g, SM, J); over(g); is([g.news.seats, g.due], [[J], 0], 'taken without a kiss: no rising');
  g = night(2); over(g); no(say(g, JU, 'use'), 'before night 3'); g = use(night(3), JU, B1); is([g.night.ev.result, g.cross, g.used.judas], ['no', 0, 3], 'a kiss that misses is used up'); pass(g, 'night'); over(g); no(say(g, JU, 'use'), 'asked again');
  g = night(4, down(cast(), J)); over(g); say(g, JU, 'use'); over(g); no(go(g, JU, J), 'a sleeper is chosen');
});

/* ---------- 7.5 ---------- */
group('Jesus rises: the dawn, the companion, alone, twice', () => {
  const tomb = (before, change) => { // Jesus falls asleep for B5 in round 3; before: [seat, when]
    const g = cast(); for (const [i, at] of before) { g.seats[i].up = false; g.seats[i].at = at; } if (change) change(g); night(3, g); pick(g, P2, B5); over(g); say(g, J, 'save'); pass(g, 'night'); return g;
  };
  const third = g => { while (g.round < 6) pass(g, 'night'); return g; }, back = g => { while (g.step !== 'end' && !(g.step === 'news' && g.news.kind === 'rise') && g.step !== 'talk') over(g); return g.step === 'news' ? g.news.seats : null; };
  const some = [[B2, 2], [B1, 3], [JU, 2], [P1, 2], [KS, 2]];
  let g = tomb(some); for (const r of [4, 5]) { is(g.round, r, 'round'); no(go(g, J, B1), `chooses on night ${r}`); is(back(g), null, `dawn ${r}`); pass(g, 'night'); }
  is(targets(g, J, 'wake'), [JU, KS, B1, B2], 'not those on the list'); no(go(g, J, P1), 'somebody on the list'); no(go(g, J, B3), 'somebody awake'); yes(go(g, J, B1), 'chooses'); no(go(g, J, B2), 'final'); is(back(g), [J, B1], 'the chosen one'); is([g.round, g.len], [6, 15], 'third dawn');
  yes(g.seats[J].up && g.seats[B1].up && !g.seats[B2].up, 'both awake'); pass(g, 'vote'); yes(pick(g, J, P2) && pick(g, B1, P2), 'both vote');
  g = third(tomb(some)); is(back(g), [J, B2], 'no choice: asleep longest'); for (const k of [JU, KS]) { g = third(tomb(some)); yes(go(g, J, k), 'not Blue'); is(back(g), [J, B2], 'not Blue: asleep longest'); no(g.seats[k].up, 'stays asleep'); }
  is(back(third(tomb([[B3, 4], [B2, 2], [B1, 2]]))), [J, B1], 'level: lowest seat'); is(back(third(tomb([]))), [J], 'alone'); is(back(third(tomb([[P1, 2], [JU, 2], [KS, 3]]))), [J], 'only others asleep: alone');
  g = third(tomb([])); pick(g, P2, B1); is(back(g), [J], 'fell asleep at this very dawn: no companion'); no(g.seats[B1].up, 'stays asleep');
  g = third(tomb([[NI, 2]], x => { x.converted = 2; })); yes(go(g, J, NI), 'converted before the list'); is(back(g), [J, NI], 'Nicodemus is Blue');
  g = third(tomb([])); down(g, NI); g.converted = 4; g.night.was[NI] = true; no(go(g, J, NI), 'on the list, converted since'); is(back(g), [J, NI], 'but wakes as the one asleep longest');
  g = night(2, down(cast(), P1, B1)); elect(g, J); is([g.tally.out, g.due], [J, 5], 'voted out'); while (g.round < 5) pass(g, 'night'); is(targets(g, J, 'wake'), [P1, B1], 'without the list everybody can be chosen'); yes(go(g, J, P1), 'a Red one'); is(back(g), [J, B1], 'then the Blue one wakes');
  g = third(tomb(some)); back(g); pass(g, 'night'); pick(g, P2, B4); over(g); yes(say(g, J, 'save'), 'again'); pass(g, 'news'); is([g.news.seats, g.due], [[J], 10], 'second time'); while (g.round < 10) pass(g, 'night'); is(back(g), [J, B1], 'rises twice');
  g = night(1); elect(g, B1); is(g.seats[B1].at, 3, 'evening of day 1'); pass(g, 'night'); pick(g, P1, B2); pass(g, 'news'); is(g.seats[B2].at, 4, 'morning of day 2');
});
group('Samson: attack, vote, not when taken', () => {
  let g = night(); pick(g, P1, SM); is(steps(g, 'samson'), ['late', 'news', 'samson'], 'attacked'); is(g.len, 30, 'time'); no(go(g, SM, SM), 'himself'); no(go(g, B1, B2), 'somebody else chooses'); yes(go(g, SM, P1), 'takes'); no(go(g, SM, P2), 'takes two');
  over(g); is([g.news.kind, g.news.who, g.news.seats], ['samson', SM, [P1]], 'news'); no(g.seats[P1].up, 'taken'); is(steps(g, 'talk'), ['talk'], 'then the day');
  g = night(); pick(g, P1, SM); pass(g, 'samson'); over(g); is(g.news.seats, [], 'no answer: nobody');
  g = night(); elect(g, SM); is(steps(g, 'samson'), ['samson'], 'voted out'); go(g, SM, P1); over(g); is(g.news.seats, [P1], 'takes in the evening'); is(steps(g, 'night'), ['night'], 'then the night');
  g = night(1, cast(x => { x.seats[B1].role = 'samson'; })); pick(g, P1, SM); pass(g, 'samson'); go(g, SM, B1); over(g); is(g.news.seats, [B1], 'a taken Samson'); is(steps(g, 'talk'), ['talk'], 'takes nobody along');
  g = night(); pick(g, P1, SM); go(g, PE, B1); pass(g, 'samson'); yes(go(g, SM, B1), 'a guarded player'); over(g); no(g.seats[B1].up, 'Peter cannot prevent it');
  g = night(1, down(cast(), B5)); pick(g, P1, SM); pass(g, 'samson'); no(go(g, SM, B5), 'a sleeper');
});
group("Stephen's effect on the next night only", () => {
  let g = night(); elect(g, ST); pass(g, 'night'); pick(g, P1, B1); pass(g, 'news'); is(g.news.seats, [], 'night 2'); pass(g, 'night'); pick(g, P1, B1); pass(g, 'news'); is(g.news.seats, [B1], 'night 3');
  g = night(); pick(g, P1, ST); pass(g, 'night'); pick(g, P1, B1); pass(g, 'news'); is(g.news.seats, [B1], 'after an attack on Stephen');
  g = night(); pick(g, P1, SM); pass(g, 'samson'); go(g, SM, ST); pass(g, 'night'); pick(g, P1, B1); pass(g, 'news'); is(g.news.seats, [B1], 'after Samson took Stephen');
});

/* ---------- 7.6 ---------- */
group('the vote', () => {
  const out = (...v) => { const g = pass(night(), 'vote'); for (const [i, k] of v) pick(g, i, k); over(g); return g.tally.out; };
  is(out([B1, P1], [B2, P1], [B3, P2]), P1, 'most votes'); is(out([B1, P1], [B2, P2]), null, 'level'); is(out([B1, P1], [B2, P1], [B3, P2], [B4, P2], [B5, P3]), null, '2:2:1'); is(out([B1, P1], [B2, NOBODY]), null, 'nobody is level');
  is(out([B1, P1], [B2, P1], [B3, NOBODY]), P1, '2 against 1 nobody'); is(out([B1, P1], [B2, P2], [B3, NOBODY], [B4, NOBODY]), null, 'nobody has the most'); is(out([B1, B1]), B1, 'for oneself'); is(out(), null, 'no votes'); is(out([B1, P1], [B1, P2]), P2, 'changed');
  let g = pass(night(1, down(cast(), B5)), 'vote'); no(say(g, B1, 'done'), 'done without a choice'); no(pick(g, B5, P1), 'a sleeper votes'); no(pick(g, B1, B5), 'for a sleeper'); pick(g, B1, P1); yes(say(g, B1, 'done'), 'done'); no(pick(g, B1, P2), 'after done');
  g = pass(night(), 'vote'); for (const i of awake(g)) { is(g.step, 'vote', 'not over yet'); pick(g, i, NOBODY); say(g, i, 'done'); } is([g.step, g.tally.nobody], ['result', 18], 'all done');
  g = use(night(3), JU, J); pass(g, 'vote'); g.vote.on[J] = P1; over(g); is([g.tally.out, g.tally.stones], [null, {}], 'Jesus on the cross is not counted');
  g = use(night(3), JU, J); pass(g, 'vote'); for (const i of awake(g)) { if (i !== J) pick(g, i, NOBODY); say(g, i, 'done'); } is(g.step, 'result', 'Jesus on the cross counts as done');
  g = pass(night(), 'talk'); awake(g).slice(0, 9).forEach(i => say(g, i, 'vote')); no(g.last, 'half are ready'); no(say(g, 0, 'vote'), 'ready twice'); say(g, 9, 'vote'); yes(g.last, 'more than half are ready'); yes(say(g, awake(g).find(i => !g.ready.includes(i)), 'vote'), 'the others can still say that they are ready');
});

/* ---------- 7.7 ---------- */
group('the count at dawn and in the evening', () => {
  const at = (roles, round = 1, change) => { const g = make(roles); if (change) change(g); return night(round, g); }, hit = (g, i, k) => { pick(g, i, k); return g; }, end = g => [g.step, g.end && g.end.win];
  let g = hit(at('priest believer believer'), 0, 1); is(steps(g, 'talk'), ['news', 'end'], 'level at dawn'); is(g.end.win, 'red', 'level: Red'); is(end(pass(hit(at('priest believer believer believer'), 0, 1), 'talk')), ['talk', null], '1:2 goes on');
  is(end(pass(hit(at('priest saul samuel believer'), 0, 3), 'talk')), ['end', 'red'], 'King Saul does not count as Blue'); is(end(pass(at('priest saul samuel believer'), 'talk')), ['talk', null], 'nor as Red');
  is(end(pass(elect(at('priest believer believer'), 1), 'night')), ['end', 'red'], 'level in the evening'); is(end(pass(elect(at('priest believer believer believer'), 1), 'night')), ['night', null], '1:2 in the evening'); is(end(pass(elect(at('priest believer believer'), 0), 'night')), ['end', 'blue'], 'no Red in the evening');
  g = hit(at('priest samson'), 0, 1); pass(g, 'samson'); go(g, 1, 0); is(steps(g, 'talk'), ['news', 'end'], 'nobody left'); is(g.end.win, 'blue', 'no Red comes first');
  g = hit(at('priest priest samson believer believer'), 0, 2); pass(g, 'samson'); go(g, 2, 1); is(end(pass(g, 'talk')), ['talk', null], 'counted after Samson'); g = hit(at('priest priest samson believer believer'), 0, 2); is(end(pass(g, 'talk')), ['end', 'red'], 'Samson takes nobody');
  const rise = due => { const x = at('jesus nicodemus priest believer believer believer believer', 5, y => { down(y, 0, 3); y.due = due; }); return end(pass(hit(x, 2, 4), 'talk')); }; is(rise(5), ['talk', null], 'counted after rising'); is(rise(6), ['end', 'red'], 'a later rising does not help');
  const seven = 'priest judas nicodemus jesus believer believer believer'; is(end(pass(hit(at(seven), 0, 4), 'talk')), ['end', 'red'], 'Judas and Nicodemus are Red'); is(end(pass(hit(at(seven, 1, y => { y.converted = 1; }), 0, 4), 'talk')), ['talk', null], 'converted: Blue');
  g = at('priest believer believer believer jesus nicodemus'); g.seats[5].up = false; stop(g); is(end(g), ['end', null], 'stopped by the players');
});
group('three quiet rounds, and day 40', () => {
  let g = night(); pass(g, 'night'); pass(g, 'vote'); no(lastChance(g), 'day 2'); pass(g, 'night'); is(g.round, 3, 'goes on'); pass(g, 'vote'); yes(lastChance(g), 'day 3 may be the last'); pass(g, 'night'); is([g.step, g.end && g.end.win, g.end && g.end.day], ['end', null, 3], 'three quiet rounds');
  g = night(); pass(g, 'night'); pick(g, P1, B1); while (g.step !== 'end') over(g); is([g.end.win, g.end.day], [null, 5], 'counts again after somebody fell asleep');
  g = night(1, cast(x => { down(x, J, B1); x.due = 3; })); while (g.step !== 'end') over(g); is(g.end.day, 6, 'counts again after somebody woke');
  g = night(LAST_DAY); pick(g, P1, B1); pass(g, 'vote'); yes(lastChance(g), 'the last day'); pass(g, 'night'); is([g.step, g.end && g.end.win, g.end && g.end.day], ['end', null, 40], 'day 40'); g = night(39); pick(g, P1, B1); pass(g, 'night'); is([g.step, g.round], ['night', 40], 'day 39 goes on');
  g = night(40, down(cast(), NI, JU, CA, P2, P3)); elect(g, P1); pass(g, 'night'); is(g.end && g.end.win, 'blue', 'a winner on day 40');
});
group('who has won', () => {
  const who = (win, change) => { const g = cast(change); g.end = { win, why: '', day: 5 }; return g.seats.map((p, i) => i).filter(i => won(g, i)); }, blue = [SA, PE, SM, ST, NA, B1, B2, B3, B4, B5], red = [NI, JU, CA, P1, P2, P3], medium = g => { g.seats[P1].role = 'medium'; g.medium = 2; g.mediumSeat = P1; };
  is(who('blue'), blue, 'Blue without Jesus'); is(who('blue', g => { g.converted = 2; }), [J, NI, ...blue], 'Blue with Jesus and Nicodemus'); is(who('blue', g => down(g, ...blue)), blue, 'sleepers win with their side'); is(who('red'), red, 'Red'); is(who('red', g => { g.converted = 2; }), red.slice(1), 'Red without Nicodemus'); is(who('red', g => down(g, ...red)), red, 'sleepers of Red');
  is(who('red', medium), [NI, JU, CA, KS, P1, P2, P3], 'King Saul with the Medium'); is(who('red', g => { medium(g); down(g, P1); }), red, 'the Medium asleep'); is(who('red', g => { medium(g); down(g, KS); }), red, 'King Saul asleep'); is(who('blue', medium), blue, 'King Saul when Blue wins'); is(who(null, g => { medium(g); g.converted = 1; }), [], 'without a winner');
});

/* ---------- special events ---------- */
group('special events: order, skills kept without a choice', () => {
  let g = night(3); over(g); for (const i of [CA, JU, NI, KS]) yes(say(g, i, 'use'), `seat ${i} is asked`); const order = [], names = []; while (g.step !== 'news') { over(g); if (g.step === 'event') order.push(g.night.ev.role); names.push(g.step); }
  is(order, ['saul', 'nicodemus', 'judas', 'caiaphas'], 'order'); is(names, ['event', 'answer', 'event', 'answer', 'event', 'answer', 'event', 'answer', 'news'], 'steps'); is(g.used, {}, 'kept without a choice'); pass(g, 'night'); over(g); for (const i of [CA, JU, NI, KS]) yes(say(g, i, 'use'), `seat ${i} is asked again`);
  g = night(3); over(g); yes(say(g, NI, 'keep'), 'not tonight'); no(say(g, NI, 'use'), 'final'); is(steps(g, 'news'), ['news'], 'no event'); pass(g, 'night'); over(g); yes(say(g, NI, 'use'), 'asked the next night');
  g = night(3); over(g); no(say(g, B1, 'use'), 'a Believer'); no(say(g, SA, 'use'), 'Samuel'); say(g, CA, 'use'); over(g); no(go(g, NI, B1), 'not the one who acts'); no(go(g, CA, CA), 'himself'); yes(go(g, CA, B1), 'acts'); no(go(g, CA, B2), 'twice'); is([g.used.caiaphas, g.accused], [3, [B1]], 'used up'); pass(g, 'night'); over(g); no(say(g, CA, 'use'), 'asked again');
  g = night(3, down(cast(), CA, NI)); over(g); no(say(g, CA, 'use') || say(g, NI, 'use'), 'sleepers are not asked');
});
group('Nicodemus, King Saul and the Medium', () => {
  let g = use(night(1), NI, J); is([g.night.ev.result, g.converted, side(g, NI), notes(g, J)], ['yes', 1, 'blue', ''], 'the visit finds Jesus, who is not told'); g = use(night(1), NI, B1); is([g.night.ev.result, g.converted, side(g, NI), g.used.nicodemus], ['no', 0, 'red', 1], 'a visit that misses is used up');
  for (const k of [JU, NI, CA, B1, J]) { g = use(night(1), KS, k); is([g.night.ev.result, g.medium, g.seats[k].role], ['no', 0, CAST.split(' ')[k]], `seat ${k} is not the one`); }
  g = use(night(1), KS, P1); is([g.night.ev.result, g.medium, g.mediumSeat, g.seats[P1].role, side(g, P1)], ['yes', 1, P1, 'medium', 'red'], 'the Medium'); over(g); is(g.night.vision, P1, 'the vision'); yes(notes(g, P1).includes('P02 is Samuel'), 'Samuel is named');
  pass(g, 'night'); is(g.night.pack, [CA, P1, P2, P3], 'still an attacker'); for (let r = 2; r < 4 && g.step === 'night'; r++) { over(g); yes(say(g, KS, 'use'), `asked on night ${r}, after the Medium`); over(g); yes(go(g, KS, P2), 'points'); is([g.night.ev.result, g.seats[P2].role, g.mediumSeat], ['show', 'priest', P1], 'only for show'); pass(g, 'night'); }
});

/* ---------- the steps ---------- */
group('the length of every step', () => {
  const len = (round, roles = CAST, change) => { const g = make(roles); if (change) change(g); return night(round, g).len; }, plain = 'samuel peter samson priest believer believer believer';
  is(make(CAST).len, 60, 'cards'); is([1, 2, 3, 4].map(r => len(r)), [45, 30, 45, 30], 'nights with Jesus'); is([1, 2, 3, 4].map(r => len(r, plain)), [45, 30, 30, 30], 'nights without Jesus'); is(len(3, CAST, g => down(g, J)), 45, 'night 3, Jesus asleep');
  const g = night(3); pick(g, P1, SM); over(g); is([g.step, g.len], ['late', 30], 'end of the night'); say(g, JU, 'use'); over(g); is([g.step, g.len], ['event', 30], 'event'); over(g); is([g.step, g.len], ['answer', 10], 'answer'); over(g); is([g.step, g.len], ['news', 8], 'news'); over(g); is([g.step, g.len], ['samson', 30], 'Samson'); over(g); is([g.step, g.len], ['news', 8], 'news of Samson');
  over(g); is([g.step, g.len], ['talk', 300], 'talk'); over(g); is([g.step, g.len], ['vote', 30], 'vote'); over(g); is([g.step, g.len], ['result', 10], 'result'); for (const m of [1, 10]) is(pass(night(1, make(CAST, m)), 'talk').len, m * 60, `talk of ${m} minutes`); is(TIMES.last, 20, 'last word');
  const slow = { choose: 60, done: 5, ready: 25 }, h = make(CAST); h.pace = slow; const w = night(3, h); is(w.len, 75, 'own time: night with a passage'); pick(w, P1, SM); over(w); is([w.step, w.len], ['late', 60], 'own time: end of the night'); say(w, JU, 'use'); over(w); is([w.step, w.len], ['event', 60], 'own time: event'); pass(w, 'vote'); is(w.len, 60, 'own time: vote');
});
group('which nights have the end-of-the-night step', () => {
  const late = (roles, round, change) => { const g = make(roles); if (change) change(g); night(round, g); over(g); return g.step === 'late'; }, all = { saul: 1, nicodemus: 1, judas: 1, caiaphas: 1 }, plain = 'samuel peter samson priest believer believer believer', nine = 'jesus nicodemus samuel peter samson priest priest believer believer';
  is([1, 2, 3, 4].map(r => late(plain, r)), [false, false, false, false], 'no Jesus, no special skill'); is([1, 2, 3, 9].map(r => late(plain + ' saul believer', r)), [true, true, true, true], 'King Saul: every night'); is([1, 4].map(r => late(plain + ' saul believer', r, g => down(g, 7))), [true, true], 'King Saul asleep');
  is([2, 5].map(r => late(plain + ' caiaphas believer', r)), [true, true], 'Caiaphas'); is([2, 5].map(r => late(plain + ' caiaphas believer', r, g => down(g, 7))), [true, true], 'Caiaphas asleep, skill not used'); is([2, 5].map(r => late(plain + ' caiaphas believer', r, g => { g.used = { caiaphas: 1 }; })), [false, false], 'Caiaphas, used up');
  is([1, 2, 3, 4, 7].map(r => late(nine, r, g => { g.used = { ...all }; })), [false, false, true, true, true], 'Jesus: from night 3'); is([3, 5].map(r => late(nine, r, g => { g.used = { ...all }; down(g, 0); })), [true, true], 'Jesus asleep'); is([1, 2].map(r => late(nine, r)), [true, true], 'Nicodemus has not used the visit');
});

group('secrets in the state: the kiss is told by day, the risen come in alphabetical order', () => {
  let g = use(night(3), JU, J); no(notes(g, J).includes('kissed'), 'Jesus is told at night'); pass(g, 'talk'); yes(notes(g, J).includes('kissed'), 'Jesus is told when the talk opens');
  g = make('believer jesus nicodemus samuel peter samson priest priest believer believer believer'); down(g, 0, 1); g.due = 4; night(4, g); while (g.step !== 'talk' && g.step !== 'end' && !(g.news && g.news.kind === 'rise')) over(g); is(g.news && g.news.seats, [0, 1], 'the order says who is Jesus');
});

/* ---------- random games, next to a second writing of the design ---------- */
const lots = seed => n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const need = (x, what) => { if (!x) throw new Error(what); };
const DO = ['pick', 'attack', 'act', 'save', 'sleep', 'use', 'keep', 'vote', 'done', 'ready'];
const play = (size, rnd, careful) => {
  const mix = suggest(size), chance = p => rnd(100) < p, any = a => a[rnd(a.length)]; need(total(mix) === size && !wrong(mix, size), 'the mix does not add up');
  let g = deal(people.slice(0, size), mix, rnd, 5), turns = 0; const all = g.seats.map((p, i) => i), role = i => g.seats[i].role, J = seatOf(g, 'jesus'), same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const M = { up: all.map(() => true), at: all.map(() => 0), was: [], back: 0, kiss: -9, shield: 0, blue: false, quiet: 0, moved: false, pillar: null, falling: false, evening: false, past: [], guard: null, last: null, save: false, wake: null, list: null, uses: [], acc: [], used: {} };
  const team = i => { const r = role(i); return r === 'saul' ? 'grey' : r === 'nicodemus' ? (M.blue ? 'blue' : 'red') : ['priest', 'medium', 'caiaphas', 'judas'].includes(r) ? 'red' : 'blue'; }, up = () => all.filter(i => M.up[i]);
  const fall = (i, how) => { need(M.up[i], `seat ${i} falls asleep twice without waking`); M.up[i] = false; M.at[i] = g.round * 2 + (M.evening ? 1 : 0); M.moved = true; if (i === J) M.back = ['save', 'vote', 'cross'].includes(how) || M.kiss === g.round ? g.round + 3 : 0; if (role(i) === 'samson' && how !== 'taken') M.falling = true; if (role(i) === 'stephen' && how === 'vote') M.shield = g.round + 1; };
  const count = () => { const n = s => up().filter(i => team(i) === s).length; return !n('red') ? 'blue' : n('red') >= n('blue') ? 'red' : ''; }, rising = () => J >= 0 && !M.up[J] && M.back === g.round;
  /* Level stones: since when a window has had stones without a break. */
  const hit = () => { const P = M.past; if (!P.length) return null; const now = P[P.length - 1], top = Math.max(...now); if (!top) return null; const since = k => { let t = P.length - 1; while (t > 0 && P[t - 1][k] > 0) t--; return t; }; return all.filter(k => now[k] === top).sort((a, b) => since(a) - since(b))[0]; };
  const look = from => { // a new step has begun: is it the right one, and did the right thing happen?
    const s = g.step;
    if (s === 'night') { if (from !== 'cards') need(from === 'result' || from === 'news', `night after ${from}`); need(!M.falling && !(M.kiss === g.round - 1 && J >= 0 && M.up[J]), 'something was left out in the evening'); need(from === 'cards' || !count(), 'the game should be over'); if (from !== 'cards') { M.quiet = M.moved ? 0 : M.quiet + 1; need(M.quiet < 3 && g.round <= 40, 'the game should have ended without a winner'); }
      const pack = up().filter(i => ['priest', 'caiaphas', 'medium'].includes(role(i))), judas = up().filter(i => role(i) === 'judas'); need(same(g.night.pack, pack.length ? pack : judas), 'wrong attackers'); Object.assign(M, { evening: false, moved: false, was: M.up.map(x => !x), past: [], guard: null, save: false, wake: null, uses: [], pillar: null }); if (g.round === 3 && J >= 0 && M.up[J]) { M.list = all.filter(i => team(i) === 'red' && role(i) !== 'judas'); need(same(g.list, M.list), 'wrong list'); } }
    if (from === 'night') { M.hit = hit(); need(g.night.hit === M.hit, `attack on ${g.night.hit}, expected ${M.hit}`); M.last = M.guard; const step = (mix.jesus && g.round >= 3) || ['saul', 'nicodemus', 'judas', 'caiaphas'].some(r => mix[r] && !M.used[r]); need((s === 'late') === !!step, 'the end of the night'); }
    if (s === 'event') { const r = ['saul', 'nicodemus', 'judas', 'caiaphas'].find(x => M.uses.includes(x)); need(r && g.night.ev.role === r, 'wrong event'); M.uses.splice(M.uses.indexOf(r), 1); }
    if (s === 'news') { need(!M.uses.length, 'an event is missing'); const n = g.news, evening = M.evening;
      if (n.kind === 'fall' && !evening) { const h = M.hit != null && M.hit !== M.guard && M.shield !== g.round, who = h ? [M.save ? J : M.hit] : []; need(same(n.seats, who), `asleep at dawn: ${n.seats}, expected ${who}`); for (const i of who) fall(i, M.save ? 'save' : 'attack'); }
      else if (n.kind === 'fall') { need(M.kiss === g.round && M.up[J] && !M.falling && same(n.seats, [J]), 'wrong cross'); fall(J, 'cross'); }
      else if (n.kind === 'samson') { need(from === 'samson' && same(n.seats, M.pillar == null ? [] : [M.pillar]), 'wrong pillar'); M.falling = false; if (M.pillar != null) fall(M.pillar, 'taken'); M.pillar = null; }
      else { need(rising() && !M.falling && !evening, 'rises on the wrong day'); const can = all.filter(i => i !== J && M.was[i] && !M.up[i] && team(i) === 'blue'), c = can.includes(M.wake) ? M.wake : can.sort((a, b) => M.at[a] - M.at[b] || a - b)[0], who = c == null ? [J] : [J, c]; need(same(n.seats, who), `awake again: ${n.seats}, expected ${who}`); for (const i of who) M.up[i] = true; M.back = 0; M.moved = true; } }
    if (s === 'samson') need(M.falling, 'Samson chooses without falling asleep');
    if (s === 'talk') need(!M.falling && !rising() && !count() && !M.evening, 'the day begins too early');
    if (s === 'result') { M.evening = true; const n = {}; let none = 0; for (const i of up()) { const k = M.votes[i]; if (k === NOBODY) none++; else if (k != null) n[k] = (n[k] || 0) + 1; } const top = Math.max(0, ...Object.values(n)), first = Object.keys(n).filter(k => n[k] === top), out = first.length === 1 && top > none ? +first[0] : null; need(g.tally.out === out, `voted out: ${g.tally.out}, expected ${out}`); if (out != null) fall(out, 'vote'); }
    if (s === 'vote') M.votes = {};
    if (s === 'end') { need(!M.falling && !(M.evening ? M.kiss === g.round && J >= 0 && M.up[J] : rising()), 'something was left out before the end'); const w = count(); if (w) need(g.end.win === w, 'wrong winner'); else need(g.end.win === null && M.evening && ((!M.moved && M.quiet === 2) || g.round === 40), 'ends too early'); }
    need(all.every(i => g.seats[i].up === M.up[i]), 'somebody else is asleep or awake');
    const n = {}; for (const i of all) { const r = role(i) === 'medium' ? 'priest' : role(i); n[r] = (n[r] || 0) + 1; } need(DECK.every(r => (n[r] || 0) === (mix[r] || 0)), 'the cards have changed');
  };
  const doing = (i, a) => { const n = g.n, from = g.step, ok = act(g, i, a); if (ok && from === 'vote' && a.do === 'pick') M.votes[i] = a.seat; if (g.n !== n) look(from); return ok; };
  while (g.step !== 'end') {
    need(++turns < 1500, 'the game does not end'); const n = g.n, s = g.step, N = g.night;
    if (careful) g = JSON.parse(JSON.stringify(g)); // as after a restart of the server
    for (const i of all) if (!M.up[i]) { // sleepers try to act
      const a = { do: any(DO), seat: chance(10) ? NOBODY : rnd(size) }, may = a.do === 'act' && ((s === 'night' && i === J && M.back === g.round) || (s === 'samson' && role(i) === 'samson')); if (may) continue;
      const before = careful && JSON.stringify(g), ok = act(g, i, a); need(!ok, `seat ${i} (${role(i)}) is asleep and does ${a.do} in ${s}`); if (careful) need(JSON.stringify(g) === before, 'a refused action changed something');
    }
    if (s === 'cards') { for (const i of all) if (g.n === n && chance(97)) doing(i, { do: 'ready' }); }
    else if (s === 'night') {
      for (let t = rnd(3) + (chance(95) ? 1 : 0); t > 0; t--) for (const i of g.night.pack) if (chance(70)) { const k = chance(5) ? null : any(targets(g, i, 'attack')); if (doing(i, { do: 'pick', seat: k })) { const row = all.map(() => 0); for (const x of Object.values(g.night.stones)) row[x]++; if (!M.past.length) M.past.push(all.map(() => 0)); const old = M.past[M.past.length - 1]; for (const x of [all.find(y => row[y] < old[y]), all.find(y => row[y] > old[y])]) if (x != null) { const m = [...M.past[M.past.length - 1]]; m[x] = row[x]; M.past.push(m); } } if (chance(30)) doing(i, { do: 'attack' }); }
      const P = seatOf(g, 'peter'), S = seatOf(g, 'samuel');
      if (P >= 0 && M.up[P] && chance(85)) { const can = up().filter(k => k !== P && k !== M.last); need(same(targets(g, P, 'peter'), can), 'whom Peter may guard'); if (can.length) { M.guard = any(can); need(doing(P, { do: 'act', seat: M.guard }), 'Peter may guard'); } }
      if (S >= 0 && M.up[S] && chance(90)) { const k = any(up().filter(x => x !== S)); if (k != null) { const r = role(k), want = r === 'judas' || r === 'nathanael' ? 'blue' : M.acc.includes(k) || team(k) === 'red' ? 'red' : 'blue'; need(doing(S, { do: 'act', seat: k }) && g.night.check.result === want, 'what Samuel sees'); M.acc = M.acc.filter(x => x !== k); } }
      if (J >= 0 && !M.up[J] && M.back === g.round && chance(75)) { const can = all.filter(k => k !== J && M.was[k] && !(M.list || []).includes(k)); need(same(targets(g, J, 'wake'), can), 'whom Jesus may wake'); if (can.length) { M.wake = any(can); need(doing(J, { do: 'act', seat: M.wake }), 'Jesus may choose'); } }
    } else if (s === 'late') {
      if (J >= 0 && M.up[J]) { const may = g.round >= 3 && M.hit != null && M.hit !== J && M.hit !== M.guard && M.shield !== g.round; if (chance(45)) { const ok = doing(J, { do: 'save' }); need(ok === may, 'whether Jesus is asked'); M.save = ok; } }
      for (const r of ['caiaphas', 'judas', 'nicodemus', 'saul']) { const i = seatOf(g, r); if (i < 0 || !M.up[i]) continue; if (chance(60)) { const ok = doing(i, { do: 'use' }); need(ok === (!M.used[r] && (r !== 'judas' || g.round >= 3)), `whether ${r} is asked`); if (ok) M.uses.push(r); } else if (chance(50)) doing(i, { do: 'keep' }); }
    } else if (s === 'event') {
      const e = g.night.ev, k = any(up().filter(x => x !== e.who));
      if (k != null && chance(85)) { const r = role(k), came = !!g.medium; need(doing(e.who, { do: 'act', seat: k }), `${e.role} may choose`); if (e.role === 'saul') need(role(k) === (r === 'priest' && !came ? 'medium' : r), 'the Medium'); else M.used[e.role] = true; if (e.role === 'nicodemus' && k === J) M.blue = true; if (e.role === 'judas' && k === J) M.kiss = g.round; if (e.role === 'caiaphas') M.acc.push(k); }
    } else if (s === 'samson') { const can = up(); if (can.length && chance(80)) { M.pillar = any(can); need(doing(seatOf(g, 'samson'), { do: 'act', seat: M.pillar }), 'Samson may choose'); } }
    else if (s === 'talk') { for (const i of up()) if (chance(50)) doing(i, { do: 'vote' }); }
    else if (s === 'vote') {
      const often = chance(60) ? any(up()) : null; // people often agree
      for (const i of up()) { if (g.n !== n) break; const cross = i === J && M.kiss === g.round, k = often != null && chance(50) ? often : chance(15) ? NOBODY : any(up()); if (chance(92)) need(doing(i, { do: 'pick', seat: k }) === !cross, 'a vote'); if (chance(95)) { const ok = doing(i, { do: 'done' }); need(ok === (cross || M.votes[i] != null), 'done only after a choice'); } }
    }
    if (g.n === n) { over(g); need(g.n === n + 1, 'the next step'); look(s); }
  }
  return g;
};
group('20,000 random games over all suggested mixes', () => {
  const ends = { blue: 0, red: 0, null: 0 }, sizes = MOST - LEAST + 1; let longest = 0, wrongOnes = 0; const start = Date.now();
  for (let k = 0; k < 20000; k++) {
    const size = LEAST + (k % sizes); checks++;
    try { const g = play(size, lots(k * 7919 + 1), k % 20 === 0); ends[g.end.win]++; longest = Math.max(longest, g.round); } catch (e) { if (++wrongOnes <= 8) fails.push(`game ${k} with ${size} players: ${String(e.message).split('\n')[0]}`); }
  }
  if (wrongOnes) fails.push(`${wrongOnes} games went wrong`);
  console.log(`      Blue ${ends.blue}, Red ${ends.red}, nobody ${ends.null}, longest ${longest} days, ${((Date.now() - start) / 1000).toFixed(1)} s`);
});

console.log(broken ? `${broken} groups are WRONG` : `all right, ${checks} checks`);
process.exit(broken ? 1 : 0);
