/* Simple computer players, only for trying the game on your own computer:  node server/local.js bots=8
 * They come in after the first person, choose by chance and say a few words. They see only what a phone sees. */
const NAMES = ['Grace', 'Ben', 'Mei', 'Tom', 'Priya', 'Aaron', 'Marco', 'Leo', 'Amara', 'Jun', 'Sofia', 'Omar', 'Hana', 'Theo', 'Ada', 'Lin', 'Ravi', 'Ida', 'Kofi', 'Noor', 'Hugo', 'Samir', 'Victor', 'Daniel', 'Kelly', 'Max'];
const any = a => a[Math.floor(Math.random() * a.length)];
const SAY = [n => `I don't trust ${n}.`, n => `${n} is very quiet today.`, () => 'I am only a believer.', n => `Why did you vote like that, ${n}?`, () => 'Who has something to say?', n => `I would vote for ${n}.`, () => 'Let us not hurry.'];
/* pace: how fast they are; 1 is like a person. first: do not wait until somebody is inside. */
export const bot = (port, k, { pace = 1, first = false, name = NAMES[k % NAMES.length] } = {}) => {
  let ws, view = null, done = '', timer = null, token = ''; const it = { get view() { return view; }, send: o => ws.readyState === 1 && ws.send(JSON.stringify(o)), stop: () => { clearTimeout(timer); it.off = true; ws.close(); } };
  const soon = (key, from, to, fn) => { if (done === key) return; done = key; clearTimeout(timer); timer = setTimeout(fn, (from + Math.random() * (to - from)) * 1000 / pace); };
  const deed = (act, seat) => it.send({ t: 'do', do: act, n: view.n, seat }), choose = () => { const p = view.d.players.map((x, i) => i).filter(i => { const x = view.d.players[i]; return !x.locked && (!x.out || x.open); }); return any(p); };
  const play = () => {
    const { s, d, n } = view, at = (x = '') => `${s} ${n} ${x}`;
    if (d.box === 'here') return soon(at('here'), .5, 2, () => deed('here')); if (d.box === 'asked') return soon(at('asked'), 1, 2, () => deed('gone'));
    if (s === 'enter' && !d.member && !d.playing && (first || d.inside)) return soon('enter' + d.inside, .5, 4, () => it.send({ t: 'enter', name, look: (k * 5 + 3) % 28 }));
    if (s === 'role' && !d.ready) return soon(at(), 2, 6, () => deed('ready'));
    if (s === 'priests' && !d.waiting && !d.done) return soon(at(), 4, 15, () => { it.send({ t: 'pick', n, seat: choose() }); setTimeout(() => deed('attack'), 3000 / pace); });
    if (s === 'pick' && !d.result) return soon(at(), 4, 15, () => deed('act', choose()));
    if (s === 'save') return soon(at(), 4, 12, () => deed(any(['save', 'sleep'])));
    if (s === 'late' && d.skill) return soon(at(), 4, 12, () => deed(any(['use', 'keep'])));
    if (s === 'talk') { if (d.ready[0] && !d.mine) return soon(at('ready'), 2, 8, () => deed('vote')); return soon(at(), 5, 60, () => { const p = any(d.players.filter((x, i) => !x.out && i !== d.me)); if (Math.random() < .7) it.send({ t: 'say', n, text: any(SAY)(p ? p.name : 'you') }); }); }
    if (s === 'vote' && !d.asleep && !d.result && !d.waiting) return soon(at(), 4, 20, () => { if (!d.cross) it.send({ t: 'pick', n, seat: Math.random() < .15 ? -1 : choose() }); setTimeout(() => deed('done'), 1500 / pace); });
    if (s === 'end') return soon('end', 15, 30, () => deed('replay'));
  };
  const open = () => { ws = new WebSocket(`ws://localhost:${port}/ws`); ws.onopen = () => it.send({ t: 'hello', v: 2, token: token || undefined }); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'you') token = m.token; if (m.t === 'view') { view = m; play(); } if (it.hear) it.hear(m); }; ws.onclose = () => { if (!it.off) setTimeout(open, 500); }; };
  open(); const alive = setInterval(() => (it.off ? clearInterval(alive) : it.send({ t: 'alive' })), 20000 / pace); return it;
};
export const fill = (port, n, o) => Array.from({ length: n }, (_, k) => bot(port, k, o));
