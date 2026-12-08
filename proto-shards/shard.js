"use strict";
// Proceso de un shard. Cada shard simula los sistemas que le tocan.
//
// Reparto: el sistema N pertenece al shard N % número_de_shards. Todos los
// shards conocen la misma lista (variable SHARDS), así que cualquiera puede
// decir dónde vive un sistema sin base de datos ni Redis. En Render, cada
// shard es un servicio web aparte con su propia URL: así el cliente se
// conecta directamente al que tiene su sistema y el balanceador aleatorio
// de Render no puede mandarlo a otro.
//
// Variables de entorno:
//   PORT        puerto (Render lo pone solo)
//   SHARD_ID    índice de este shard dentro de SHARDS (0, 1, ...)
//   SHARDS      URLs públicas de todos los shards, separadas por comas
//   SEED_BOTS   bots iniciales, p. ej. "0:500,1:300" (sistema:bots)
//   ALLOW_BOTS  "0" para que los clientes no puedan añadir bots

const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");
const { System, WORLD } = require("./sim");

const PORT = +process.env.PORT || 3001;
const SHARD_ID = +process.env.SHARD_ID || 0;
const SHARDS = (process.env.SHARDS || `http://localhost:${PORT}`)
  .split(",").map(s => s.trim().replace(/\/$/, "")).filter(Boolean);
const ALLOW_BOTS = process.env.ALLOW_BOTS !== "0";

// --- Universo: rejilla de 8×8 sistemas, puertas a los 4 vecinos ----------
const SIDE = 8;
const universe = {
  side: SIDE,
  count: SIDE * SIDE,
  owner: sys => sys % SHARDS.length,
  url: sys => SHARDS[sys % SHARDS.length],
  neighbors(sys) {
    const x = sys % SIDE, y = (sys / SIDE) | 0, out = [];
    if (x > 0) out.push(sys - 1);
    if (x < SIDE - 1) out.push(sys + 1);
    if (y > 0) out.push(sys - SIDE);
    if (y < SIDE - 1) out.push(sys + SIDE);
    return out;
  },
  // La puerta hacia cada vecino está a 12.000 u del centro, en su dirección.
  gates(sys) {
    const x = sys % SIDE, y = (sys / SIDE) | 0;
    return this.neighbors(sys).map(to => {
      const dx = (to % SIDE) - x, dy = ((to / SIDE) | 0) - y;
      return { to, x: WORLD / 2 + dx * 12000, y: WORLD / 2 + dy * 12000, shard: this.owner(to) };
    });
  },
};

const systems = new Map();
function getSystem(id) {
  let s = systems.get(id);
  if (!s) {
    s = new System(id, universe, { onDestroy: sys => systems.delete(sys.id) });
    systems.set(id, s);
  }
  return s;
}
setInterval(() => { for (const s of systems.values()) s.maybeDestroy(); }, 10000);

// Bots sembrados al arrancar (para pruebas de carga).
for (const part of (process.env.SEED_BOTS || "").split(",")) {
  const [sys, n] = part.split(":").map(Number);
  if (Number.isInteger(sys) && n > 0 && universe.owner(sys) === SHARD_ID) getSystem(sys).setBots(n);
}

// --- HTTP ---------------------------------------------------------------
const pub = path.join(__dirname, "public");
const files = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/protocol.js": ["protocol.js", "text/javascript; charset=utf-8"],
};

function json(res, code, body) {
  res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": "*" });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (files[url.pathname]) {
    const [f, type] = files[url.pathname];
    res.writeHead(200, { "content-type": type, "cache-control": "no-cache" });
    fs.createReadStream(path.join(pub, f)).pipe(res);
    return;
  }
  if (url.pathname === "/route") {
    const sys = +url.searchParams.get("system");
    if (!Number.isInteger(sys) || sys < 0 || sys >= universe.count) return json(res, 400, { error: "sistema no válido" });
    return json(res, 200, { system: sys, shard: universe.owner(sys), url: universe.url(sys) });
  }
  if (url.pathname === "/universe") {
    return json(res, 200, { side: SIDE, count: universe.count, shards: SHARDS, world: WORLD });
  }
  if (url.pathname === "/stats") {
    const mem = process.memoryUsage();
    return json(res, 200, {
      shard: SHARD_ID,
      shards: SHARDS.length,
      uptimeS: Math.round(process.uptime()),
      rssMB: +(mem.rss / 1048576).toFixed(1),
      eventLoopLagMs: +lag.toFixed(2),
      systems: [...systems.values()].map(s => s.summary()),
    });
  }
  if (url.pathname === "/health") return json(res, 200, { ok: true });
  res.writeHead(404);
  res.end("no encontrado");
});

// Retraso del bucle de eventos: si sube, el proceso va saturado.
let lag = 0;
{
  let expected = performance.now() + 500;
  setInterval(() => {
    const now = performance.now();
    lag = lag * 0.8 + Math.max(0, now - expected) * 0.2;
    expected = now + 500;
  }, 500);
}

// --- WebSocket ----------------------------------------------------------
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 4096, perMessageDeflate: false });

wss.on("connection", (ws, req) => {
  const url = new URL(req.url, "http://x");
  const sysId = +url.searchParams.get("system");
  const from = url.searchParams.has("from") ? +url.searchParams.get("from") : -1;
  if (!Number.isInteger(sysId) || sysId < 0 || sysId >= universe.count) {
    ws.close(4000, "sistema no válido");
    return;
  }
  // Si el sistema no es de este shard, se le dice al cliente adónde ir.
  if (universe.owner(sysId) !== SHARD_ID) {
    ws.send(JSON.stringify({ t: "redirect", system: sysId, url: universe.url(sysId) }));
    ws.close(4001, "otro shard");
    return;
  }

  const sys = getSystem(sysId);
  const c = sys.join(ws, from);
  ws.send(JSON.stringify({
    t: "welcome",
    id: c.ship.id,
    system: sysId,
    shard: SHARD_ID,
    shards: SHARDS.length,
    world: WORLD,
    side: SIDE,
    gates: universe.gates(sysId),
    allowBots: ALLOW_BOTS,
  }));

  ws.on("message", (data, isBinary) => {
    if (isBinary) {
      if (data.length === 5 && data[0] === 1) sys.input(c, data.readUInt16LE(1), data.readUInt16LE(3));
      return;
    }
    let m;
    try { m = JSON.parse(data.toString()); } catch { return; }
    if (m.t === "ping") {
      ws.send(JSON.stringify({ t: "pong", c: m.c }));
    } else if (m.t === "jump") {
      const to = +m.system;
      if (!universe.neighbors(sysId).includes(to)) return;
      // Prototipo: el estado de la nave no viaja. En el juego real se
      // guardaría en Supabase/Redis antes de soltar al cliente.
      ws.send(JSON.stringify({ t: "jump", system: to, from: sysId, url: universe.url(to) }));
      sys.leave(c);
      setTimeout(() => ws.close(1000, "salto"), 50);
    } else if (m.t === "bots" && ALLOW_BOTS) {
      sys.setBots(sys.bots + (m.n | 0));
    }
  });
  ws.on("close", () => sys.leave(c));
  ws.on("error", () => sys.leave(c));
});

server.listen(PORT, () => {
  console.log(`shard ${SHARD_ID}/${SHARDS.length} en :${PORT} — sistemas ${SHARD_ID} + k×${SHARDS.length}`);
});
