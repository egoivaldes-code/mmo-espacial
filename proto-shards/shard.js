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
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");
const { System, WORLD } = require("./sim");

const PORT = +process.env.PORT || 3001;
const SHARD_ID = +process.env.SHARD_ID || 0;
const SHARDS = (process.env.SHARDS || `http://localhost:${PORT}`)
  .split(",").map(s => s.trim().replace(/\/$/, "")).filter(Boolean);
const ALLOW_BOTS = process.env.ALLOW_BOTS !== "0";
const HANDOFF_SECRET = process.env.HANDOFF_SECRET || "solo-para-pruebas-locales";
if (!process.env.HANDOFF_SECRET) console.warn("AVISO: sin HANDOFF_SECRET, se usa uno de pruebas");

// --- Token de salto -------------------------------------------------------
// El estado de la nave viaja con el cliente, firmado con un secreto que
// solo conocen los shards. El shard de destino comprueba la firma, que el
// token es para ESE sistema, que no ha caducado y que no se ha usado ya.
// Así no hace falta Redis ni base de datos en el salto; el guardado
// duradero (Supabase, 7.1) sigue siendo aparte y periódico.
const TOKEN_TTL_MS = 30000;
const usedTokens = new Map(); // jti -> caducidad
setInterval(() => { const now = Date.now(); for (const [j, e] of usedTokens) if (e < now) usedTokens.delete(j); }, 10000);

function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = crypto.createHmac("sha256", HANDOFF_SECRET).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function verifyToken(token, system) {
  if (typeof token !== "string" || token.length > 2048) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = crypto.createHmac("sha256", HANDOFF_SECRET).update(body).digest();
  let given;
  try { given = Buffer.from(mac, "base64url"); } catch { return null; }
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  let p;
  try { p = JSON.parse(Buffer.from(body, "base64url").toString()); } catch { return null; }
  if (p.sys !== system || typeof p.exp !== "number" || p.exp < Date.now()) return null;
  if (usedTokens.has(p.jti)) return null;
  usedTokens.set(p.jti, p.exp);
  const num = (v, lo, hi) => (typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo);
  return {
    from: Number.isInteger(p.from) ? p.from : -1,
    name: String(p.name || "Piloto").slice(0, 24),
    structure: num(p.structure, 0, 100000),
    shield: num(p.shield, 0, 100000),
    cargo: num(p.cargo, 0, 1e9),
    jumps: num(p.jumps, 0, 1e9) | 0,
    vx: num(p.vx, -300, 300),
    vy: num(p.vy, -300, 300),
  };
}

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

  // Si trae token de salto válido, la nave conserva su estado.
  const state = url.searchParams.has("t") ? verifyToken(url.searchParams.get("t"), sysId) : null;
  const sys = getSystem(sysId);
  const c = sys.join(ws, state ? state.from : from, state);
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
    pilot: c.ship.pilot,
    handoff: state ? "ok" : (url.searchParams.has("t") ? "rechazado" : "nuevo"),
  }));

  ws.on("message", (data, isBinary) => {
    if (isBinary) {
      if (data.length === 7 && data[0] === 1) sys.input(c, data.readUInt16LE(1), data.readUInt16LE(3), data.readUInt16LE(5));
      return;
    }
    let m;
    try { m = JSON.parse(data.toString()); } catch { return; }
    if (m.t === "ping") {
      ws.send(JSON.stringify({ t: "pong", c: m.c }));
    } else if (m.t === "jump") {
      const to = +m.system;
      if (!universe.neighbors(sysId).includes(to)) return;
      const token = signToken({
        ...sys.handoffState(c), sys: to, from: sysId,
        exp: Date.now() + TOKEN_TTL_MS, jti: crypto.randomUUID(),
      });
      ws.send(JSON.stringify({ t: "jump", system: to, from: sysId, url: universe.url(to), token }));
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
