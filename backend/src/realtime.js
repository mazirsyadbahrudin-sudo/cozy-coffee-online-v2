'use strict';
const { WebSocketServer } = require('ws');
const jwt = require('jsonwebtoken');

let wss = null;

function attachRealtime(httpServer) {
  wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws, req) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const token = url.searchParams.get('token');
      if (!token) {
        ws.close(4001, 'Token wajib');
        return;
      }
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      ws.user = payload;
      ws.isAlive = true;

      ws.on('pong', () => { ws.isAlive = true; });
      ws.send(JSON.stringify({ type: 'connected', ts: new Date().toISOString(), role: payload.role }));
    } catch (err) {
      ws.close(4003, 'Token tidak valid');
    }
  });

  // Heartbeat keep-alive (mencegah koneksi terputus di Render/Railway proxy)
  const interval = setInterval(() => {
    if (!wss) return;
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) return ws.terminate();
      ws.isAlive = false;
      ws.ping();
    });
  }, 25000);

  wss.on('close', () => clearInterval(interval));
  return wss;
}

function broadcast(event) {
  if (!wss) return;
  const payload = JSON.stringify({
    type: 'data:changed',
    ...event,
    ts: new Date().toISOString()
  });
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(payload);
    }
  });
}

module.exports = { attachRealtime, broadcast };
