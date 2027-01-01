/* Believers vs Priests: the page of a player.
 * It connects to the referee, shows what the referee sends (screens.js draws it), and sends what the player does. It knows no rules and no secrets. */
(function (root) {
'use strict';
const { UI, SCREENS, WORDS, Art, SETTINGS } = root, VERSION = 2, el = document.getElementById('game');
const HERE = /^(localhost$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname), /* this computer, or one in the same Wi-Fi */ SEAT = HERE ? new URLSearchParams(location.search).get('seat') || '' : ''; // ?seat=2: several players on one computer, only for testing
const BASE = HERE ? location.origin : (SETTINGS.server || '').replace(/\/$/, '');
const memory = {}, store = { // some browsers refuse to keep anything; the game works all the same
  get: k => { try { return localStorage.getItem('believers-vs-priests ' + SEAT + ' ' + k); } catch { return memory[k] ?? null; } },
  set: (k, x) => { memory[k] = x; try { localStorage.setItem('believers-vs-priests ' + SEAT + ' ' + k, x); } catch { /* kept in memory */ } },
};

let token = store.get('token') || ''; // each page keeps its own seat, also if the link is open twice
let V = null;           // the last view from the referee: { s: screen, d: data, n: step, ends, len }
let L = {};             // what this phone keeps to itself during one step: chosen but not sent, card open, passage closed
let P = {};             // which page is open in the room: { roles, door }
let talk = [], whisper = [], skew = 0, sent = '';
const D = { name: store.get('name') || '', look: +(store.get('look') ?? Math.floor(Math.random() * Art.FOLK.length)) || 0, problem: '' };

/* ---------- the connection ---------- */
let ws = null, open = false, tries = 0, again = 0, heard = 0, away = false, inside = false, trouble = '', since = Date.now(), old = false;
const send = o => { if (!ws || ws.readyState !== 1) return false; ws.send(JSON.stringify(o)); return true; };
const reach = async () => { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 5000), r = await fetch(BASE + '/ok', { cache: 'no-store', signal: c.signal }); clearTimeout(t); return r.ok; } catch { return false; } };
const connect = async () => {
  clearTimeout(again); if (ws || away || old) return;
  if (!BASE) { trouble = { k: 'door.closed' }; draw(); return; }
  const mark = ws = {}, fine = tries ? await reach() : null; if (ws !== mark) return; // first an ordinary request, then the connection, never both at once
  let s; try { s = new WebSocket(BASE.replace(/^http/, 'ws') + '/ws'); } catch { ws = null; later(); return; } ws = s;
  const hang = setTimeout(() => { if (s.readyState === 1) return; lost(s); if (fine) fresh(); }, 6000); // the network is fine, but the browser cannot connect any more: load the page again
  s.onopen = () => { clearTimeout(hang); heard = Date.now(); send({ t: 'hello', v: VERSION, token: token || undefined }); };
  s.onmessage = e => { heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (ws === s && ON[m.t]) ON[m.t](m); };
  s.onclose = s.onerror = () => { clearTimeout(hang); lost(s); };
};
const lost = s => { if (ws !== s) return; ws = null; open = false; try { s.close(); } catch { /* closed */ } if (!V && Date.now() - since > 20000) trouble = { k: 'door.network' }; draw(); later(); };
const later = () => { clearTimeout(again); if (away || old) return; tries++; again = setTimeout(connect, document.hidden ? 15000 : Math.min(8000, 300 * 2 ** Math.min(tries, 5)) * (.7 + Math.random() * .6)); };
const fresh = () => { let t = 0; try { t = +sessionStorage.getItem('fresh') || 0; } catch { return; } if (Date.now() - t < 60000) return; try { sessionStorage.setItem('fresh', Date.now()); } catch { return; } location.reload(); };
const alive = () => { if (!ws || ws.readyState !== 1) { if (!ws) { tries = 0; connect(); } return; } const s = ws, at = Date.now(); send({ t: 'alive' }); setTimeout(() => { if (ws === s && heard < at) lost(s); }, 5000); }; // some phones never report a lost connection
setInterval(() => { if (!document.hidden) alive(); }, 25000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { alive(); stay(); } }); addEventListener('online', alive); addEventListener('pageshow', e => { if (e.persisted) alive(); });

/* ---------- what the referee says ---------- */
const add = (have, m) => { const all = new Map((m.all ? [] : have).map(l => [l.i, l])); for (const l of m.lines) all.set(l.i, l); return [...all.values()].sort((a, b) => a.i - b.i); };
const ON = {
  alive: () => {},
  view: m => {
    const first = !open, was = V; open = true; tries = 0; trouble = ''; skew = first ? m.now - Date.now() : Math.max(skew, m.now - Date.now()); // a view that comes late must not give more time
    if (!was || was.n !== m.n || was.s === 'end' !== (m.s === 'end')) { clearTimeout(L.t); L = {}; if (was && was.s === 'priests') { const f = el.querySelector('.compose input'); if (f) f.value = ''; sent = ''; } /* a half-typed whisper must never stand in the open talk */ if (m.s === 'morning' || m.s === 'rise') flicker(); }
    V = m; if (m.s !== 'room') P = {}; if (m.s !== 'priests' && !(m.s === 'watch' && m.d.whispers)) whisper = []; // never into another night, or into another game
    if (was && was.s === 'enter' && m.s === 'enter' && !was.d.playing !== !m.d.playing) D.problem = ''; // it belongs to the game that is over
    if (m.s === 'room' || m.n) { inside = true; D.problem = ''; if (m.s === 'room' && !store.get('how')) { store.set('how', '1'); L.box = 'how'; } }
    if (first && m.s === 'enter' && !m.d.member && inside && !m.d.playing) { inside = false; enter(); } // this phone was off the list for a while: it walks in again by itself
    draw();
  },
  chat: m => { talk = add(talk, m); if (sent && m.lines.some(l => l.text === sent && V && l.who === V.d.me)) taken(); draw(); },
  whisper: m => { whisper = add(whisper, m); if (sent && m.lines.some(l => l.text === sent)) taken(); draw(); },
  you: m => { token = m.token; store.set('token', token); D.problem = ''; P = {}; },
  no: m => { if (m.why === 'fast') { L.said = 0; L.slow = true; clearTimeout(L.t2); L.t2 = setTimeout(() => { L.slow = false; draw(); }, 4000); } else if (m.why === 'asked') L.box = 'soon'; else { if (m.why === 'sent') { inside = false; L = {}; } /* it must not walk in again by itself */ D.problem = m.why; if (m.why !== 'code' && m.why !== 'many' && V && V.s === 'room') P = { door: true }; } draw(); },
  moved: () => { away = true; V = null; talk = []; whisper = []; draw(); },
  old: () => { old = true; draw(); setTimeout(() => location.reload(), 60000); },
};
const plain = s => s.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim(); // the same as clean() in room.js
const taken = () => { const f = el.querySelector('.compose input'); if (f && plain(f.value) === sent) f.value = ''; sent = ''; };

/* ---------- drawing ---------- */
const flicker = () => { L.still = true; L.t = setTimeout(() => { L.still = false; draw(); }, 1300); };
const left = () => (V && V.ends ? Math.max(0, V.ends - Date.now() - skew) : 0), clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const chatApp = /MicroMessenger|WhatsApp|Line\/|FBAN|FBAV|FB_IAB|Instagram|Telegram|KAKAOTALK/i.test(navigator.userAgent);
const draw = () => {
  let s = V ? V.s : 'enter', v = V ? { ...V.d } : {};
  if (V && V.n) { v.lamp = V.len ? left() / V.len : 0; v.left = V.ends ? clock(left()) : ''; }
  if (s === 'room' && P.door) { s = 'enter'; v = { member: true, inside: v.players.length, box: v.box, boxData: v.boxData }; }
  if (s === 'enter') Object.assign(v, { name: D.name, look: D.look, problem: D.problem, trouble, hint: chatApp ? { k: 'door.browser' } : '' });
  if (s === 'room' && P.roles) { const guest = v.me === v.host ? '' : v.players[v.host].name; s = 'roles'; v = { ...v, n: Math.max(SCREENS.LEAST, v.plays), guest, counts: P.counts || v.counts }; }
  if (s === 'room') v.copied = P.copied;
  if (s === 'role') { v.back = !L.face; v.seen = L.seen || v.ready; }
  if (s === 'pick' && !v.result) v.picked = L.picked;
  if (s === 'talk' || (s === 'vote' && !v.result)) { v.marking = !!L.marks; v.guess = guesses(v.code); }
  if (v.passage && (L.opened || v.result)) v.passage = '';
  if (s === 'morning' || s === 'rise') v.still = L.still;
  if (s === 'watch') v.chat = v.whispers ? whisper : talk; else if (s === 'priests') v.chat = [{ note: v.intro, icon: 'hood' }, ...whisper]; else if (s === 'talk' || s === 'asleep') v.chat = talk;
  if (v.chat && L.slow) v.chat = [...v.chat, { note: { k: 'say.fast' }, icon: 'lamp' }];
  if (s === 'room' && CARDS.includes(L.box)) { const d = v.me === v.host && about(L.data.name); if (d) L.data = d; else L.box = ''; } // the list, the cards or the key may have moved
  if (L.box === 'unfit') { if (s === 'room' && v.me === v.host && v.wrong) L.data = { wrong: v.wrong }; else L.box = ''; } // the roles may fit by now
  v.peek = L.peek; if (v.box && L.closed === v.box) v.box = ''; if (L.box && !v.box) { v.box = L.box; v.boxData = L.data; } // a question of the referee comes first
  if (old) v.box = 'old'; else if (away) v.box = 'moved'; else if (V && !open) v.box = 'lost';
  const wide = s === 'talk' && innerWidth >= 1000; if (wide) s = 'desk'; el.classList.toggle('wide', wide);
  SCREENS.show(el, s, v);
};
let shown = '';
setInterval(() => { // the clock, and the end of a step that nobody has announced
  if (!V || !V.ends || document.hidden) return; const ms = left(), k = clock(ms) + Math.ceil((V.len ? ms / V.len : 0) * 16); if (k !== shown) { shown = k; draw(); }
  if (ms <= 0 && open && Date.now() + skew - V.ends > 2000 && Date.now() - (L.asked || 0) > 2000) { L.asked = Date.now(); send({ t: 'late' }); }
}, 250);
const fit = () => { // at least 360 pixels wide, and never behind the keyboard
  const z = Math.min(1, document.documentElement.clientWidth / 360), vv = root.visualViewport, high = vv && vv.scale === 1 ? vv.height : innerHeight;
  el.style.zoom = z; el.style.height = high / z + 'px'; if (vv && vv.offsetTop) scrollTo(0, 0); draw();
};

/* ---------- what the player does ---------- */
const deed = (act, more) => send({ t: 'do', do: act, n: V.n, ...more });
const enter = () => { const f = el.querySelector('input[name=name]'); if (f) D.name = f.value; store.set('name', D.name); store.set('look', D.look); if (!D.name.trim()) { D.problem = 'empty'; draw(); return; } if (V && V.s === 'room') P = {}; if (!send({ t: 'enter', name: D.name, look: D.look })) inside = true; /* not connected yet: it walks in by itself */ };
const mix = f => { const c = { ...(P.counts || V.d.counts) }; f(c); P.counts = c; send({ t: 'mix', counts: c }); clearTimeout(P.t); P.t = setTimeout(() => { P.counts = null; draw(); }, 1500); };
const pace = (what, way) => send({ t: 'pace', what, seconds: V.d.pace[what] + way * (what === 'done' ? 1 : 5) });
const guesses = code => { let g = null; try { g = JSON.parse(store.get('guesses')); } catch { /* none */ } return g && g.code === code && g.on ? g.on : {}; }; // what this player has marked, only on this phone; the seat code is new for every game
const mark = i => { const code = V.d.code, on = { ...guesses(code) }, g = SCREENS.nextGuess(on[i]); if (g) on[i] = g; else delete on[i]; store.set('guesses', JSON.stringify({ code, on })); };
const CARDS = ['guest', 'own', 'cards'];
const about = name => { const p = V.d.players.find(x => x.name === name); if (!p) return null; const has = {}; for (const x of V.d.players) if (x.set && x !== p) (has[x.set] = has[x.set] || []).push(x.name); return { ...p, me: V.d.players[V.d.me] === p, counts: V.d.counts, has }; }; // what the small windows of the key holder say about one player
const guest = () => ({ seat: V.d.players.findIndex(p => p.name === L.data.name), name: L.data.name }); // the list may have moved since the window was tapped
const door = i => { L.box = ''; P = { door: true }; D.problem = ''; D.name = V.d.players[i].name; D.look = V.d.players[i].look; };
const tongue = l => { WORDS.lang = l; document.documentElement.lang = l === 'zh' ? 'zh-Hans' : 'en'; document.title = WORDS.text('title'); document.body.classList.toggle('zh', l === 'zh'); }; // only this phone knows it
const DO = {
  lang: () => { const l = WORDS.lang === 'zh' ? 'en' : 'zh'; store.set('lang', l); tongue(l); },
  letters: () => { const k = UI.LETTERS[(UI.LETTERS.indexOf(store.get('letters') || 'pixel') + 1) % 3]; store.set('letters', k); UI.letters(k); },
  look: () => { const f = el.querySelector('input[name=name]'); if (f) D.name = f.value; D.look = (D.look + 1) % Art.FOLK.length; },
  enter, back: () => { const f = el.querySelector('input[name=code]'); if (f && f.value.trim()) send({ t: 'back', code: f.value }); },
  how: () => { L.box = 'how'; }, type: () => { if (L.box) L.box = ''; else L.closed = V.d.box; },
  invite: async () => { const link = location.origin + location.pathname; try { await navigator.clipboard.writeText(link); } catch { try { await navigator.share({ url: link }); } catch { return; } } P.copied = true; draw(); setTimeout(() => { P.copied = false; draw(); }, 1600); },
  roles: () => { L.box = ''; P = { roles: true }; }, unfit: () => { L.box = 'unfit'; }, suggest: () => { P.counts = null; send({ t: 'suggest' }); },
  flip: r => mix(c => { c[r] = c[r] ? 0 : 1; }), more: r => mix(c => { c[r] = Math.min(SCREENS.MAX[r], (c[r] || 0) + 1); }), less: r => mix(c => { c[r] = Math.max(r === 'priest' ? 1 : 0, (c[r] || 0) - 1); }),
  longer: () => send({ t: 'minutes', minutes: V.d.minutes + 1 }), shorter: () => send({ t: 'minutes', minutes: V.d.minutes - 1 }),
  faster: k => pace(k, 1), slower: k => pace(k, -1),
  read: r => { L.peek = V.d.role && r === V.d.role ? true : r; }, card: () => { L.peek = !L.peek; },
  turn: () => { L.face = !L.face; L.seen = true; }, open: () => { L.opened = true; },
  nobody: () => { V.d.picked = -1; send({ t: 'pick', n: V.n, seat: -1 }); },
  act: () => { if (L.picked != null) deed('act', { seat: L.picked }); },
  code: () => { L.peek = false; L.box = 'code'; L.data = { code: V.d.code }; }, askstop: () => { L.peek = false; L.box = 'askstop'; }, stop: () => { L.box = ''; L.peek = false; deed('stop'); },
  give: () => { L.box = ''; deed('give', guest()); }, kick: () => { L.box = ''; deed('kick', guest()); },
  marks: () => { L.marks = !L.marks; }, cards: () => { L.box = 'cards'; }, choose: r => { L.box = ''; deed('set', { ...guest(), role: r }); }, bychance: () => { L.box = ''; deed('set', { ...guest(), role: '' }); },
  watch: () => { L.box = ''; deed('watch', { on: true }); }, join: () => { L.box = ''; deed('watch', { on: false }); }, door: () => door(V.d.me),
  done: () => { if (P.roles) P = {}; else deed('done'); },
  replay: () => { deed('replay'); }, playhere: () => { away = false; since = Date.now(); connect(); },
};
el.addEventListener('click', e => {
  stay(); const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.matches('.win[data-i]')) {
    const i = +b.dataset.i; if (V.s === 'room') { const key = V.d.me === V.d.host; if (key) { L.box = i === V.d.me ? 'own' : 'guest'; L.data = about(V.d.players[i].name); } else if (i === V.d.me) door(i); }
    else if (V.s === 'talk') { if (L.marks) mark(i); } else if (V.s === 'pick') L.picked = i; else if (V.s === 'priests' || V.s === 'vote') { V.d.picked = i; send({ t: 'pick', n: V.n, seat: i }); }
  } else { const act = b.dataset.do; if (!act || act === 'say') return; if (DO[act]) DO[act](b.dataset.role || b.dataset.pace); else deed(act); }
  draw();
});
el.addEventListener('submit', e => { e.preventDefault(); const f = e.target.querySelector('input'), text = plain(f.value); if (!text || !V || (text === sent && L.via === ws && Date.now() - L.said < 5000)) return; /* it is on its way */ if (send({ t: 'say', n: V.n, text })) { sent = text; L.said = Date.now(); L.via = ws; } });
let lock = null; const stay = async () => { if (lock || !navigator.wakeLock || document.hidden) return; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { lock = null; } }; // keep the screen on

/* ---------- start ---------- */
UI.init(); tongue(store.get('lang') || (/^zh\b/i.test(navigator.language || '') ? 'zh' : 'en')); UI.letters(store.get('letters') || 'pixel'); SCREENS.LEAST = 6;
fit(); addEventListener('resize', fit); if (root.visualViewport) root.visualViewport.addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(draw);
connect();
})(window);
