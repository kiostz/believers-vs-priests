/* The entrance on Cloudflare: one Worker, and one Durable Object that holds the only room.
 * All rules are in rules.js, everything about the room is in room.js. This file only connects them to Cloudflare. */
import { DurableObject } from 'cloudflare:workers';
import { Room } from './room.js';

const PING = '{"t":"alive"}';
const socketsOnly = (env, req) => { const from = req.headers.get('Origin') || ''; return (env.PAGES || '').split(' ').includes(from); }; // keeps other websites out

export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('Origin') || '', headers = { 'Access-Control-Allow-Origin': socketsOnly(env, req) ? from : 'null', 'Cache-Control': 'no-store' };
    if (url.pathname === '/ok') return new Response('ok', { headers }); // the page asks this first, to see whether the network lets the game through
    if (url.pathname !== '/ws' || req.headers.get('Upgrade') !== 'websocket') return new Response('Believers vs Priests', { status: 404, headers });
    if (!socketsOnly(env, req)) return new Response('Not from here', { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName('the one room')).fetch(req);
  },
};

export class TheRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const sql = ctx.storage.sql, open = new Map();
    sql.exec('CREATE TABLE IF NOT EXISTS kept (id TEXT PRIMARY KEY, text TEXT) WITHOUT ROWID');
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PING)); // signs of life are answered without waking this object
    const conn = ws => { let c = open.get(ws); if (!c) { const a = ws.deserializeAttachment() || {}; c = { ws, me: a.me || null, ok: !!a.ok, ip: a.ip || '', at: a.at || 0, last: a.last, keep: () => { try { ws.serializeAttachment({ me: c.me, ok: c.ok, ip: c.ip, at: c.at, last: c.last }); } catch { /* it is closed */ } } }; open.set(ws, c); } return c; };
    this.conn = conn; this.open = open;
    const io = {
      now: () => Date.now(),
      rnd: n => { const a = new Uint32Array(1), most = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= most); return a[0] % n; },
      token: () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join(''),
      conns: () => ctx.getWebSockets().filter(ws => ws.readyState === 1).map(conn),
      send: (c, text) => { try { c.ws.send(text); } catch { /* it is closing */ } },
      drop: c => { try { c.ws.close(1000, 'bye'); } catch { /* closed already */ } },
      seen: c => { const t = ctx.getWebSocketAutoResponseTimestamp(c.ws); return Math.max(c.at, t ? t.getTime() : 0); },
      save: text => { if (text !== this.saved) { this.saved = text; sql.exec('INSERT OR REPLACE INTO kept VALUES (?, ?)', 'room', text); } },
      line: (id, text) => sql.exec('INSERT OR REPLACE INTO kept VALUES (?, ?)', 'line ' + id, text),
      lines: () => sql.exec("SELECT text FROM kept WHERE id >= 'line ' AND id < 'line~' ORDER BY id").toArray().map(r => r.text),
      clear: () => sql.exec("DELETE FROM kept WHERE id >= 'line ' AND id < 'line~'"),
      wipe: () => { sql.exec('DELETE FROM kept'); this.saved = ''; },
      wake: ms => { if (ms === this.alarmAt || (ms && this.alarmAt > Date.now() && this.alarmAt < ms)) return; /* an early alarm does no harm, and every new one costs a write */ this.alarmAt = ms; if (ms) ctx.storage.setAlarm(ms); else ctx.storage.deleteAlarm(); },
    };
    const old = sql.exec("SELECT text FROM kept WHERE id = 'room'").toArray()[0]; this.saved = old ? old.text : '';
    let state = null; try { state = old && JSON.parse(old.text); } catch { state = null; }
    this.room = new Room(io, state);
  }
  async fetch(req) {
    if (this.ctx.getWebSockets().filter(ws => ws.readyState === 1 && !(ws.deserializeAttachment() || {}).me).length >= 40) return new Response('Too many at the door', { status: 503 });
    const { 0: phone, 1: ws } = new WebSocketPair(); this.ctx.acceptWebSocket(ws);
    const c = this.conn(ws); c.ip = req.headers.get('CF-Connecting-IP') || ''; c.at = Date.now(); c.keep();
    return new Response(null, { status: 101, webSocket: phone });
  }
  webSocketMessage(ws, text) { const c = this.conn(ws); c.at = Date.now(); try { this.room.message(c, text); } catch (e) { console.error(e.message); } }
  webSocketClose(ws) { this.bye(ws); }
  webSocketError(ws) { this.bye(ws); }
  bye(ws) { const c = this.conn(ws); try { ws.close(); } catch { /* closed already */ } this.room.closed(c); this.open.delete(ws); }
  async alarm() { this.alarmAt = null; try { this.room.tick(); this.bad = 0; } catch (e) { console.error(e.message); this.bad = (this.bad || 0) + 1; this.ctx.storage.setAlarm(Date.now() + Math.min(60, 2 ** this.bad) * 1000); } }
}
