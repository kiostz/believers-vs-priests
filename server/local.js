/* The whole game on your own computer, without installing anything: it serves the page and is the referee.
 *   node server/local.js          then open http://localhost:8787
 *   node server/local.js bots=8   with 8 simple computer players, so that you can try it alone
 *   node server/local.js wifi     also for phones in the same Wi-Fi; Windows asks whether to allow it
 *   node server/local.js fast     the clock runs ten times as fast, for testing
 * For several players on one computer open http://localhost:8787/?seat=1, ?seat=2 and so on, each in its own tab.
 * It listens only on this computer and keeps nothing: the game is gone when it stops. */
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Room } from './src/room.js';
import { fill } from './bots.js';

const HOME = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
/* Text frames of the WebSocket protocol (RFC 6455), as much of it as a browser needs. */
const frame = (text, op = 1) => { const b = Buffer.from(text), n = b.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([128 | op, 127]), (() => { const l = Buffer.alloc(8); l.writeBigUInt64BE(BigInt(n)); return l; })()]); return Buffer.concat([h, b]); };
const reader = (socket, on) => {
  let buf = Buffer.alloc(0), parts = [];
  socket.on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return; let n = buf[1] & 127, at = 2; const op = buf[0] & 15, last = buf[0] & 128;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) { socket.destroy(); return; }
      if (buf.length < at + 4 + n) return; const mask = buf.subarray(at, at + 4), data = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) data[i] ^= mask[i & 3];
      buf = buf.subarray(at + 4 + n);
      if (op === 8) { socket.end(frame('', 8)); return; } if (op === 9) { socket.write(frame(data, 10)); continue; } if (op === 10) continue;
      parts.push(data); if (last) { const text = Buffer.concat(parts).toString(); parts = []; on(text); }
    }
  });
};

/* speed: how many seconds of the game pass in one real second. Returns { port, room, close }. */
export const serve = ({ port = 8787, host = '127.0.0.1', speed = 1, saved = null, quiet = false } = {}) => new Promise(done => {
  const conns = new Set(), kept = new Map(); let timer = null, state = saved; const t0 = Date.now(), now = () => t0 + (Date.now() - t0) * speed;
  const io = {
    now, rnd: n => crypto.randomInt(n), token: () => crypto.randomBytes(24).toString('hex'), conns: () => [...conns], seen: c => now() - (Date.now() - c.at), // signs of life come in real seconds, also when the clock runs fast
   
    send: (c, text) => { if (!c.socket.destroyed) c.socket.write(frame(text)); }, drop: c => { conns.delete(c); c.socket.end(frame('', 8)); },
    save: text => { state = text; }, line: (id, text) => kept.set(id, text), lines: () => [...kept.keys()].sort().map(k => kept.get(k)), clear: () => kept.clear(), wipe: () => kept.clear(),
    wake: ms => { clearTimeout(timer); if (ms) timer = setTimeout(() => room.tick(), Math.max(0, (ms - now()) / speed)); },
  };
  const room = new Room(io, typeof state === 'string' ? JSON.parse(state) : state);
  const server = http.createServer((req, res) => {
    let url, file; try { url = new URL(req.url, 'http://localhost'); file = path.normalize(path.join(HOME, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname))); } catch { res.writeHead(400); res.end(); return; }
    if (url.pathname === '/ok') { res.end('ok'); return; }
    const open = file === path.join(HOME, 'index.html') || file === path.join(HOME, 'mockup.html') || file.startsWith(path.join(HOME, 'assets') + path.sep); // nothing else from this folder
    if (!open || !fs.existsSync(file)) { res.writeHead(404); res.end('Not here'); return; }
    res.writeHead(200, { 'Content-Type': (TYPE[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' }); fs.createReadStream(file).pipe(res);
  });
  server.on('upgrade', (req, socket) => {
    const from = req.headers.origin; if (!req.url.startsWith('/ws') || !req.headers['sec-websocket-key'] || (from && (from !== 'http://' + req.headers.host || !/^http:\/\/(localhost|(\d+\.){3}\d+)(:\d+)?$/.test(from)))) { socket.destroy(); return; }
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    const c = { socket, me: null, ok: false, ip: socket.remoteAddress, at: Date.now(), keep() {} }; conns.add(c); socket.setNoDelay(true);
    reader(socket, text => { c.at = Date.now(); if (text === '{"t":"alive"}') { io.send(c, text); return; } if (conns.has(c)) room.message(c, text); });
    const bye = () => { if (!conns.delete(c)) return; room.closed(c); }; socket.on('close', bye); socket.on('error', bye);
  });
  let at = port; server.on('error', e => { if (e.code !== 'EADDRINUSE' || !at || at >= port + 20) throw e; server.listen(++at, host); }); // another game is open there: take the next number
  server.listen(port, host, () => { const p = server.address().port; if (!quiet) console.log(`The game is open at http://localhost:${p}  (stop it with Ctrl+C)`); if (!quiet && host === '0.0.0.0') for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`For phones in the same Wi-Fi: http://${a.address}:${p}`); done({ port: p, room, saved: () => state, close: () => { clearTimeout(timer); for (const c of conns) c.socket.destroy(); server.close(); } }); });
});
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const speed = process.argv.includes('fast') ? 10 : 1, bots = +(process.argv.find(a => a.startsWith('bots=')) || '').slice(5) || 0;
  const wifi = process.argv.includes('wifi');
  serve({ port: +process.env.PORT || (wifi ? 8800 : 8787), host: wifi ? '0.0.0.0' : undefined, speed }).then(({ port }) => { if (bots) fill(port, Math.min(26, bots), { pace: speed }); });
}
