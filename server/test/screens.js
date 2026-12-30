/* Draws every small window once, and the room as the key holder and as a guest see it. No browser: pictures are left out.
 *   node server/test/screens.js */
import fs from 'node:fs';
import vm from 'node:vm';

const none = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : none), apply: () => '' }); // stands in for texts and pictures
let players = null; const window = { UI: { icon: () => '', art: () => '', esc: String, bar: () => '', msg: () => '', wall: p => { players = p; return ''; } }, ROLES: none, SCRIPT: none };
vm.runInNewContext(fs.readFileSync(new URL('../../assets/screens.js', import.meta.url), 'utf8'), { window });
const S = window.SCREENS, wrong = []; let n = 0; const ok = (yes, what) => { n++; if (!yes) wrong.push(what); };
const acts = html => [...html.matchAll(/data-do="(\w+)"/g)].map(m => m[1]).join();

for (const k of Object.keys(S.BOX)) try { ok(S.box(k, { name: 'Ben', names: 'Ben', code: 'ABC', day: 4 }).includes('alertdialog'), `the window "${k}" is empty`); } catch (e) { ok(false, `the window "${k}": ${e.message}`); }
ok(acts(S.box('guest', { name: 'Ben' })) === 'cards,give,kick,type', 'somebody who is there: card, key, out, cancel'); ok(acts(S.box('guest', { name: 'Bot', bot: true })) === 'cards,kick,type', 'a bot: card, out, cancel');
ok(acts(S.box('own', { name: 'Ann' })) === 'watch,cards,door,type', 'the own window of the key holder'); ok(acts(S.box('own', { name: 'Ann', watch: true })) === 'join,cards,door,type', 'the own window of a spectator');
{ const html = S.box('cards', { name: 'Ben', set: 'priest', counts: { samuel: 1, priest: 2, believer: 3 }, has: { samuel: ['Cleo'], priest: ['Dan'] } }), row = r => html.match(new RegExp(`<button[^>]*data-role="${r}"[^>]*>`))[0]; ok(row('samuel').includes('disabled') && html.includes('Cleo'), 'a used up role can be tapped, or does not say who has it'); ok(!row('priest').includes('disabled') && row('priest').includes('aria-pressed="true"') && html.includes('3 left'), 'the chosen role, and how many are left'); ok(!html.includes('data-role="peter"'), 'a role that is not in the mix'); }
ok(acts(S.box('guest', { name: 'Ben', out: true })) === 'cards,kick,type', 'somebody away cannot get the key');
const room = me => { S.room({ players: [{ name: 'Ann' }, { name: 'Ben', out: true }, { name: 'Cleo' }], me, host: 0, counts: {}, wrong: '' }); return players[1].open; };
ok(room(0) === true, 'the key holder can tap somebody who is away'); ok(!room(2), 'a guest cannot');

{ const v = { players: [{ name: 'Ann', watch: true }, ...Array.from({ length: 6 }, (_, k) => ({ name: 'B' + k, bot: true }))], plays: 6, me: 0, host: 0, counts: {}, wrong: '' }; ok(/At least one person must play/.test(S.room(v)), 'nothing but bots'); v.players[1].bot = false; ok(acts(S.room(v)).endsWith('start'), 'one person and 5 bots'); v.plays = 5; ok(/1 more to start/.test(S.room(v)), 'the spectator does not count'); ok(/Without Ben/.test(S.room({ ...v, note: 'Without Ben' })), 'the line for the key holder'); }
const times = guest => S.roles({ counts: {}, n: 8, minutes: 5, pace: { choose: 35, done: 3, ready: 10 }, guest }); let html = ''; try { html = times(''); } catch (e) { ok(false, e.message); }
ok(['choose', 'done', 'ready'].every(k => html.includes(`data-do="slower" data-pace="${k}"`) && html.includes(`data-do="faster" data-pace="${k}"`)) && html.includes('35'), 'the key holder has a minus and a plus for each time'); html = times('Ann'); ok(html.includes('35') && !/slower|faster/.test(html), 'a guest only reads the times');
for (const still of [true, false]) for (const [name, d] of [['morning', { fallen: [{ name: 'Ben', look: 1 }] }], ['rise', { risen: [{ name: 'Ben', look: 1 }] }]]) try { html = S[name]({ ...d, still, day: 1, awake: 7, ends: 1 }); ok(html.includes('class="win') && !/<button[^>]*class="win|data-do="again"/.test(html), `the window on "${name}" can be tapped`); } catch (e) { ok(false, `"${name}": ${e.message}`); }
console.log(wrong.length ? `FAILED${wrong.map(w => '\n  - ' + w).join('')}` : `ok     the small windows and the room (${n})`); process.exitCode = wrong.length ? 1 : 0;
