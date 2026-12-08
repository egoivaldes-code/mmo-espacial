"use strict";
// Prueba de carga con clientes WebSocket reales.
//
// Uso:
//   node loadtest.js --url http://localhost:3001 --clients 300 --systems 0,1
//                    --seconds 30 --jumps 0.02 --spread 2500
//
//   --systems  sistemas donde aparecen los clientes, repartidos en rueda
//   --jumps    probabilidad por cliente y segundo de saltar a un vecino
//   --spread   radio alrededor del centro al que vuelan (menos = batalla más densa)

const WebSocket = require("ws");
const P = require("./public/protocol");

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith("--")) acc.push([a.slice(2), arr[i + 1]]);
    return acc;
  }, [])
);
const BASE = (args.url || "http://localhost:3001").replace(/\/$/, "");
const CLIENTS = +args.clients || 100;
const SYSTEMS = (args.systems || "0").split(",").map(Number);
const SECONDS = +args.seconds || 30;
const JUMPS = +args.jumps || 0;
const SPREAD = +args.spread || 2500;
const C = P.WORLD / 2;

const wsUrl = http => http.replace(/^http/, "ws");
const stats = { bytes: 0, snaps: 0, entities: 0, pings: [], jumps: 0, redirects: 0, errors: 0, open: 0, handoffOk: 0, handoffBad: 0 };
const bots = [];

async function route(sys) {
  const r = await fetch(`${BASE}/route?system=${sys}`);
  return (await r.json()).url;
}

function startClient(i, sys, url, from = -1, token = null) {
  const q = `system=${sys}${from >= 0 ? `&from=${from}` : ""}${token ? `&t=${encodeURIComponent(token)}` : ""}`;
  const ws = new WebSocket(`${wsUrl(url)}/ws?${q}`);
  const bot = bots[i] || (bots[i] = {});
  Object.assign(bot, { ws, sys, gates: [], leaving: false });
  ws.on("open", () => { stats.open++; });
  ws.on("message", (data, isBinary) => {
    stats.bytes += data.length;
    if (isBinary) {
      let n = 0;
      P.decodeSnapshot(data, () => { n++; });
      stats.snaps++;
      stats.entities += n;
      return;
    }
    const m = JSON.parse(data.toString());
    if (m.t === "welcome") {
      bot.gates = m.gates;
      if (m.handoff === "ok") stats.handoffOk++;
      else if (m.handoff === "rechazado") stats.handoffBad++;
    }
    else if (m.t === "pong") stats.pings.push(Date.now() - m.c);
    else if (m.t === "redirect") { stats.redirects++; bot.leaving = true; startClient(i, m.system, m.url); }
    else if (m.t === "jump") { stats.jumps++; bot.leaving = true; startClient(i, m.system, m.url, m.from, m.token); }
  });
  ws.on("close", () => { stats.open--; });
  ws.on("error", () => { stats.errors++; });
}

function act() {
  for (const b of bots) {
    if (!b || !b.ws || b.ws.readyState !== 1 || b.leaving) continue;
    if (Math.random() < 0.5) {
      b.ws.send(P.encodeInput(C + (Math.random() - 0.5) * 2 * SPREAD, C + (Math.random() - 0.5) * 2 * SPREAD));
    }
    if (Math.random() < 0.5) b.ws.send(JSON.stringify({ t: "ping", c: Date.now() }));
    if (JUMPS && b.gates.length && Math.random() < JUMPS) {
      const g = b.gates[(Math.random() * b.gates.length) | 0];
      b.ws.send(JSON.stringify({ t: "jump", system: g.to }));
    }
  }
}

function pct(arr, p) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * p))];
}

async function shardStats() {
  const u = await (await fetch(`${BASE}/universe`)).json();
  const out = [];
  for (const s of u.shards) {
    try { out.push(await (await fetch(`${s}/stats`)).json()); } catch { out.push({ url: s, error: true }); }
  }
  return out;
}

(async () => {
  const urls = {};
  for (const s of SYSTEMS) urls[s] = await route(s);
  for (let i = 0; i < CLIENTS; i++) {
    const sys = SYSTEMS[i % SYSTEMS.length];
    startClient(i, sys, urls[sys]);
    if (i % 50 === 49) await new Promise(r => setTimeout(r, 100)); // no abrir todo de golpe
  }
  const actTimer = setInterval(act, 1000);

  let last = Date.now();
  const report = setInterval(() => {
    const now = Date.now(), dt = (now - last) / 1000;
    last = now;
    const kbClient = stats.open ? stats.bytes / dt / stats.open / 1024 : 0;
    console.log(
      `conectados ${stats.open} | ${kbClient.toFixed(1)} KB/s por cliente | ` +
      `${(stats.bytes / dt / 1048576).toFixed(2)} MB/s total | ` +
      `${stats.snaps ? (stats.entities / stats.snaps).toFixed(0) : 0} naves/snapshot | ` +
      `${(stats.snaps / dt / Math.max(1, stats.open)).toFixed(1)} snapshots/s | ` +
      `ping p50 ${pct(stats.pings, 0.5)} p95 ${pct(stats.pings, 0.95)} ms | saltos ${stats.jumps} ` +
      `(estado conservado ${stats.handoffOk}, rechazado ${stats.handoffBad})`
    );
    stats.bytes = 0; stats.snaps = 0; stats.entities = 0; stats.pings = [];
  }, 5000);

  setTimeout(async () => {
    clearInterval(actTimer);
    clearInterval(report);
    console.log("\nEstado de los shards:");
    for (const s of await shardStats()) {
      if (s.error) { console.log(`  ${s.url}: sin respuesta`); continue; }
      console.log(`  shard ${s.shard}: RSS ${s.rssMB} MB, lag ${s.eventLoopLagMs} ms`);
      for (const y of s.systems.filter(x => x.players || x.bots)) {
        console.log(
          `    sistema ${y.system}: ${y.players} jugadores, ${y.bots} bots | tick ${y.tickMs} ms (máx ${y.tickMax}) | ` +
          `codificar ${y.encodeMsPerSec} ms/s | ${(y.bytesPerSec / 1048576).toFixed(2)} MB/s salida | ` +
          `envío ${y.rate.near}/${y.rate.far} Hz | saltados ${y.skipped}`
        );
      }
    }
    for (const b of bots) b && b.ws && b.ws.close();
    setTimeout(() => process.exit(0), 300);
  }, SECONDS * 1000);
})();
