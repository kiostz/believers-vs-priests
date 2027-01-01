/* Believers vs Priests: turns art.js drawings into page elements.
 * Any <canvas data-art="..."> that is hydrated comes alive; the mockup and the real game make the same calls. */
(function (root) {
'use strict';
const A = root.Art, UI = {};
const T = (k, v) => esc(root.WORDS.text(k, v));
const calm = root.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

/* ---------- frames, walls and icons become CSS ---------- */
const url = b => 'url(' + b.canvas().toDataURL() + ')';
UI.init = () => {
  const s = document.documentElement.style;
  for (const k of ['panel', 'scroll', 'gold', 'stone', 'red', 'blue', 'off', 'field', 'card-blue', 'card-red', 'card-grey', 'card-split']) s.setProperty('--f-' + k, url(A.frame(k)));
  for (const k of ['day', 'dusk', 'night', 'late', 'dawn']) s.setProperty('--w-' + k, url(A.wallTile(k)));
  s.setProperty('--pick', url(A.brackets())); s.setProperty('--pick-s', url(A.brackets(32, 32, 7)));
  const css = document.createElement('style');
  css.textContent = Object.keys(A.ICON).map(k => `.i-${k}{background-image:${url(A.icon(k))}}`).join('');
  document.head.append(css);
};

/* screens are laid out for 360 px or more; on anything narrower the whole element shrinks to fit */
UI.fit = (el, least = 360) => { const go = () => { el.style.zoom = Math.min(1, document.documentElement.clientWidth / least); }; go(); addEventListener('resize', go); };

/* ---------- drawing by name: n frames, a cache key, and how to draw frame f ---------- */
const lookOf = d => d.role ? { ...A.LOOK[d.role], ...(A.WINDOW_POSE[d.role] || {}) } : A.FOLK[+d.look] || A.FOLK[0];
const windowOf = d => ({ look: lookOf(d), state: d.state || 'awake', time: d.time || 'day', camp: d.camp, speaking: !!d.speaking });
const keyOf = d => [d.role || d.look, d.state, d.time, d.camp, d.speaking].join();
const DRAW = {
  scene: d => ({ n: 8, k: 'scene' + d.role, f: i => A.scene(d.role, i) }),
  window: d => ({ n: 4, k: 'w' + keyOf(d), f: i => A.playerWindow({ ...windowOf(d), f: i }) }),
  face: d => ({ n: 4, k: 'f' + keyOf(d), f: i => A.face({ ...windowOf(d), f: i }) }),
  head: d => ({ n: 1, k: 'h' + (d.role || d.look), f: () => A.headIcon({ look: lookOf(d) }) }),
  back: () => ({ n: 4, k: 'back', f: i => A.cardBack(i) }),
  timer: d => { const p = Math.ceil(Math.max(0, +d.p) * 16) / 16; return { n: 4, k: 't' + p, f: i => A.timerLamp(p, i) }; }, // 16 flame sizes, so a running clock does not fill the cache
  town: d => ({ n: 4, k: ['town', d.w, d.h, d.time, d.horizon, d.temple, d.moon, d.moony].join(), f: i => A.town(+d.w, +d.h, { time: d.time, f: i, horizon: +d.horizon || .7, templeX: +d.temple || .74, moonX: +d.moon || .22, moonY: +d.moony || .3 }).buf }),
  title: d => ({ n: 4, k: ['title', d.w, d.h].join(), f: i => A.titleScene(+d.w, +d.h, i) }),
};

/* ---------- painting: only what is on screen, first frames first ---------- */
const blank = new A.Buf(1, 1), cache = new Map(), live = new WeakMap(), seen = new Set(), wait = new Set();
const frameOf = (spec, i, force) => { const k = spec.k + '#' + i; let c = cache.get(k); if (!c && force) { try { c = spec.f(i); } catch (e) { console.error('Cannot draw ' + k, e); c = blank; } cache.set(k, c); } return c; }; // one bad picture must not stop the others
const show = (cv, spec, i, force) => { const c = frameOf(spec, i, force); if (c && c.w > 0 && c.h > 0) c.canvas(cv); return !!c; }; // kept as pixels, because a phone may wipe finished canvases while the page is in the background
let pumping = false;
const pump = () => { const t0 = performance.now(); for (const cv of wait) { wait.delete(cv); const s = live.get(cv); if (s && cv.isConnected) show(cv, s, 0, true); if (performance.now() - t0 > 20) { requestAnimationFrame(pump); return; } } pumping = false; };
const soon = cv => { const s = live.get(cv); if (!s || show(cv, s, 0, false)) return; wait.add(cv); if (!pumping) { pumping = true; requestAnimationFrame(pump); } };
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.add(e.target); soon(e.target); } else seen.delete(e.target); }), { rootMargin: '240px' });
UI.paint = cv => { const make = DRAW[cv.dataset.art]; if (!make) return; const s = make(cv.dataset), old = live.get(cv); if (old && old.k === s.k) return; live.set(cv, s); if (seen.has(cv)) soon(cv); else { show(cv, s, 0, false); io.observe(cv); } };
UI.hydrate = (el = document) => { for (const cv of el.querySelectorAll('canvas[data-art]')) UI.paint(cv); };
let tick = 0;
setInterval(() => {
  if (document.hidden) return; tick++;
  const still = calm.matches, again = tick % 14 === 0; if (still && !again) return; // every 2 seconds the still pictures too, in case the phone has wiped them
  const t0 = performance.now(); let i = 0;
  for (const cv of seen) {
    if (!cv.isConnected) { seen.delete(cv); live.delete(cv); io.unobserve(cv); continue; }
    const s = live.get(cv); if (!s) continue; if (still || s.n === 1) { if (again) show(cv, s, 0, false); continue; } i++;
    const shift = cv.dataset.art === 'window' || cv.dataset.art === 'face' ? +cv.dataset.look || i : 0;
    show(cv, s, (tick + shift) % s.n, performance.now() - t0 < 14);
  }
}, 140);

/* ---------- pieces ---------- */
const esc = s => String(s ?? '').replace(/[\u202a-\u202e\u2066-\u2069]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const attrs = o => Object.entries(o).filter(([, v]) => v != null && v !== false && v !== '').map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
UI.esc = esc;
UI.art = (kind, d = {}, css = '') => `<canvas data-art="${kind}" ${attrs(d)}${css ? ` style="${css}"` : ''} aria-hidden="true"></canvas>`;
UI.icon = (n, x = '') => `<i class="ico i-${n} ${x}" aria-hidden="true"></i>`;
/* notes: what this player has learned so far, one line each */
UI.card = (id, notes) => { const r = root.WORDS.role(id); return `<article class="card ${r.camp} ${notes && notes.length ? 'noted' : ''}" aria-label="${esc(r.name)}"><div class="card-camp">${esc(root.WORDS.camp(r.camp))}</div>${UI.art('scene', { role: id })}<div class="card-body"><h3>${esc(r.name)}</h3><p class="card-kind">${T('card.kind', r)}</p>${notes && notes.length ? `<div class="notes"><b>${T('card.notes')}</b>${notes.map(n => `<p>${esc(root.WORDS.say(n))}</p>`).join('')}</div>` : ''}<dl>${r.text.map(([h, t]) => `<dt>${esc(h)}</dt><dd>${esc(t)}</dd>`).join('')}</dl><p class="card-wins"><b>${T('card.wins')}</b>${esc(r.wins)}</p></div></article>`; };
UI.logo = () => `<span class="b">${T('logo.1')}</span><span class="a">${T('logo.2')}</span><span class="p">${T('logo.3')}</span>`;
UI.cardBack = () => `<article class="card back" aria-label="${T('card.back')}">${UI.art('back')}<div class="logo">${UI.logo()}</div></article>`;
UI.stones = (n, drop) => !n ? '' : `<span class="stones"><span class="sr">${n === true ? T('wall.yourvote') : T('wall.votes', { n })}</span>${UI.icon('stone', drop ? 'drop' : '')}${n === true ? '' : `<b aria-hidden="true">${n}</b>`}</span>`; // n: a number, or true for your own vote before the count
UI.TAG = ['hood', 'key', 'eye', 'down', 'up', 'moon']; // small marks on a window, in words for screen readers
/* The wall. players: [{ name, look, role, showRole, out, empty, tag, stones, camp, speaking, picked, sub, subClass, locked, open, fixed, guess }]
 * locked: awake, but not a possible choice. fixed: cannot be tapped, and looks as always. guess: red or blue, what this player has marked. open: asleep, and still a possible choice (Jesus wakes someone).
 * o: { time, pick, picked, mode } with mode full | three | dense | strip | big; by default full up to 16 players, dense above that.
 * Names that do not fit end in an ellipsis; the whole name is still there for screen readers. */
UI.wall = (players, o = {}) => {
  const mode = o.mode || (players.length > 16 ? 'dense' : 'full'), small = mode === 'dense' || mode === 'strip', many = players.length > (mode === 'big' ? 12 : 25), tag = o.pick ? 'button' : 'div';
  return `<div class="wall ${mode} ${many ? 'many' : ''}"${mode === 'strip' ? ` style="--half:${Math.max(6, Math.ceil(players.length / 2))}"` : ''}>${players.map((p, i) => {
    const state = p.empty ? 'empty' : p.out ? 'asleep' : 'awake', d = { [p.showRole ? 'role' : 'look']: p.showRole ? p.role : p.look, state, time: o.time || 'day', camp: p.camp, speaking: !!p.speaking };
    return `<${tag} class="win ${p.out ? 'out' : ''} ${p.locked ? 'locked' : ''} ${p.fixed ? 'fixed' : ''} ${o.picked === i ? 'picked' : ''} ${p.speaking ? 'speaking' : ''}" data-i="${i}" ${o.pick ? `type="button" aria-pressed="${o.picked === i}" ${(p.out && !p.open) || p.locked || p.fixed ? 'disabled' : ''}` : ''}>${UI.art(small ? 'face' : 'window', d)}${p.tag ? `<span class="tag">${UI.icon(p.tag)}</span>` : ''}${p.guess ? `<span class="guess ${p.guess}"><span aria-hidden="true">?</span><span class="sr">${T('wall.guess', { side: p.guess })}</span></span>` : ''}${p.lost ? `<span class="tag lost">${UI.icon('lampout')}<span class="sr">${T('wall.lost')}</span></span>` : ''}${p.bot ? `<span class="bot">${T('wall.bot')}</span>` : ''}${UI.stones(p.stones, o.drop)}<span class="win-name">${p.empty ? '' : esc(p.name)}${p.out || UI.TAG.includes(p.tag) ? `<span class="sr">${p.out ? T('wall.asleep') : ''}${UI.TAG.includes(p.tag) ? T('wall.tag', { what: { k: 'tag.' + p.tag } }) : ''}</span>` : ''}</span>${p.sub ? `<span class="win-name ${p.subClass || 'soft'}">${esc(p.sub)}</span>` : ''}</${tag}>`;
  }).join('')}</div>`;
};
UI.msg = (p, text, me) => `<div class="msg ${me ? 'me' : ''}">${UI.art('face', { look: p.look, state: p.out ? 'asleep' : 'awake', time: 'day' })}<div><b>${me ? T('name.you') : esc(p.name)}</b>${text}</div></div>`;
/* top of every screen: burning lamp (p from 1 to 0), title, small line, right side, and a button for your own card */
UI.bar = (p, title, small, right, card) => `<header class="bar">${p == null ? '' : UI.art('timer', { p })}<div class="t">${title}${small ? `<small>${small}</small>` : ''}</div>${right ? `<div class="count">${right}</div>` : ''}${card ? `<button type="button" class="btn square" data-do="card" aria-label="${T('card.show')}">${UI.icon('scroll')}</button>` : ''}</header>`;
UI.wave = (n, cls = '') => `<span class="wave ${cls}" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`;
/* Put a screen into an element. Only what changed is touched, so typed text, keyboard focus, scroll positions
 * and running animations survive when the next chat message or vote arrives. */
const morph = (a, b) => {
  const old = [...a.childNodes], now = [...b.childNodes];
  now.forEach((n, i) => {
    const o = old[i];
    if (!o) a.append(n);
    else if (o.nodeName !== n.nodeName || (o.dataset && o.dataset.art !== n.dataset.art)) o.replaceWith(n);
    else if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; }
    else if (o.nodeType === 1) {
      const canvas = o.nodeName === 'CANVAS';
      for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && !(canvas && (name === 'width' || name === 'height'))) o.removeAttribute(name);
      for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
      if (!canvas) morph(o, n);
    }
  });
  old.slice(now.length).forEach(n => n.remove());
};
const heard = new WeakMap(); // who was speaking when a sliding wall was last centred
/* A chat follows new messages until the person scrolls up to read, and again once they send something; also when its height changes (letters load, a phone keyboard opens). */
const away = new WeakSet(), last = new WeakMap(), keep = x => last.set(x, [x.scrollTop, x.scrollHeight, x.clientHeight]), follow = x => { if (away.has(x)) return; x.scrollTop = x.scrollHeight; keep(x); }, sizes = new ResizeObserver(es => es.forEach(e => follow(e.target)));
document.addEventListener('scroll', e => {
  const x = e.target; if (!x.classList || !x.classList.contains('chat')) return;
  const [top, all, high] = last.get(x) || [0, 0, 0]; if (all !== x.scrollHeight || high !== x.clientHeight) follow(x); // the text or the window changed its size, nobody scrolled
  if (x.scrollHeight - x.scrollTop - x.clientHeight < 40) away.delete(x); else if (x.scrollTop < top) away.add(x); // moved up, and not by us
  keep(x);
}, true);
const back = new WeakMap(); // where the focus was before something opened on top
UI.reading = el => [...el.querySelectorAll('.chat')].some(x => away.has(x)); // scrolled up to older messages
UI.render = (el, html) => {
  const had = document.activeElement; if (!el.querySelector('.peek')) back.set(el, el.contains(had) ? had : null);
  const next = document.createElement('div'), card = !!el.querySelector('.peek'), sent = () => el.querySelectorAll('.chat .me').length, mine = sent(), chats = new Set(el.querySelectorAll('.chat'));
  next.innerHTML = html; morph(el, next); UI.hydrate(el);
  el.querySelectorAll('.chat').forEach(x => { if (!chats.has(x) || sent() > mine) away.delete(x); follow(x); sizes.observe(x); });
  el.querySelectorAll('.strip').forEach(x => { const w = x.querySelector('.speaking'), who = w && w.dataset.i; if (!w || heard.get(x) === who) return; heard.set(x, who); x.scrollLeft = w.offsetLeft - (x.clientWidth - w.offsetWidth) / 2; });
  const open = !!el.querySelector('.peek'), was = back.get(el), to = open === card ? null : open ? el.querySelector('.peek .btn') : was && was.isConnected ? was : el.querySelector('.bar [data-do="card"]'); if (to) to.focus({ preventScroll: true });
};
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const top = (document.activeElement && document.activeElement.closest('.peek')) || document.querySelector('.peek'), b = top && top.querySelector('.btn[data-do="card"], .btn[data-do="type"]'); if (b) b.click(); });
/* Enter in the name or the seat code does what the gold button does */
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing || !e.target.matches('.field') || e.target.form) return; const s = e.target.closest('.stack'), b = s && s.querySelector('.btn.gold'); if (b) b.click(); });
/* pixel letters, plain ones, or plain and large */
UI.LETTERS = ['pixel', 'plain', 'large'];
UI.letters = k => { const c = document.body.classList; c.toggle('plain', k !== 'pixel'); c.toggle('large', k === 'large'); };
root.UI = UI;
})(window);
