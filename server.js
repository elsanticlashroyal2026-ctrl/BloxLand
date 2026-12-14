// Servidor de BloxLand: sirve la página y retransmite la posición de los jugadores por WebSocket.
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000, MAX_ROOM = 40, MAX_PER_IP = 8;
const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'));

const srv = http.createServer((q, r) => {
  if (q.url === '/healthz') { r.end('ok'); return; }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
  r.end(html);
});
const wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 2048 });
const rooms = new Map();   // sala -> Map(id -> {ws, p: presencia})
const dirty = new Set();
const ips = new Map();

function leave(id, r, ws) {
  const R = rooms.get(r); if (!R) return;
  R.delete(id); ws.rs.delete(r);
  if (!R.size) rooms.delete(r); else dirty.add(r);
}
const okVal = v => typeof v === 'number' ? Number.isFinite(v)
  : typeof v === 'string' ? v.length <= 80
  : v && typeof v === 'object' && JSON.stringify(v).length <= 200;

wss.on('connection', (ws, req) => {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();
  if ((ips.get(ip) || 0) >= MAX_PER_IP) { ws.close(); return; }
  ips.set(ip, (ips.get(ip) || 0) + 1);
  const id = Math.random().toString(36).slice(2, 10);
  ws.rs = new Set(); ws.tok = 30; ws.isAlive = true;
  ws.send(JSON.stringify({ t: 'hi', id }));
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', buf => {
    if (--ws.tok < 0) return;
    let m; try { m = JSON.parse(buf); } catch { return; }
    const r = m && m.r;
    if (typeof r !== 'string' || !/^[a-z0-9_-]{1,48}$/.test(r)) return;
    if (m.t === 'join') {
      if (!ws.rs.has(r) && ws.rs.size >= 4) return;
      let R = rooms.get(r); if (!R) { R = new Map(); rooms.set(r, R); }
      if (!R.has(id)) {
        if (R.size >= MAX_ROOM) { ws.send(JSON.stringify({ t: 'full', r })); return; }
        R.set(id, { ws, p: {} });
      }
      ws.rs.add(r); dirty.add(r);
    } else if (m.t === 'pres') {
      const e = rooms.get(r)?.get(id);
      if (!e || !m.p || typeof m.p !== 'object') return;
      for (const k of Object.keys(m.p).slice(0, 16)) {
        if (!/^[a-z]{1,8}$/.test(k)) continue;
        const v = m.p[k];
        if (v === null) delete e.p[k]; else if (okVal(v)) e.p[k] = v;
      }
      dirty.add(r);
    } else if (m.t === 'leave') leave(id, r, ws);
  });
  ws.on('close', () => {
    for (const r of [...ws.rs]) leave(id, r, ws);
    const n = (ips.get(ip) || 1) - 1; if (n > 0) ips.set(ip, n); else ips.delete(ip);
  });
});

// Reparte el estado de las salas que cambiaron (~14 veces por segundo)
setInterval(() => {
  for (const r of dirty) {
    const R = rooms.get(r); if (!R) continue;
    const msg = JSON.stringify({ t: 'peers', r, p: [...R].map(([i, e]) => [i, e.p]) });
    for (const e of R.values()) if (e.ws.readyState === 1) e.ws.send(msg);
  }
  dirty.clear();
}, 70);
setInterval(() => wss.clients.forEach(c => { c.tok = 30; }), 1000);
setInterval(() => wss.clients.forEach(c => { if (!c.isAlive) return c.terminate(); c.isAlive = false; c.ping(); }), 30000);

srv.listen(PORT, () => console.log('BloxLand en http://localhost:' + PORT));
