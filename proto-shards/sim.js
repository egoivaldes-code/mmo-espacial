"use strict";
// Simulación de un sistema estelar (= un chunk del diseño, sección 5).
//
// Lo aprendido en SpaceMMO que se aplica aquí:
//  - Simulación fija a 20 Hz DESACOPLADA del envío de red (5.4, paso 1).
//  - El ritmo de envío baja con la ocupación según la tabla de 5.4;
//    lo lejano se refresca más despacio pero NUNCA desaparece: el radio
//    de replicación es siempre 3000 u (8.4.7).
//  - Sala vacía = sala dormida: el bucle se para del todo (5.3).
//  - Física con inercia, mismos números que el crucero Warden del juego.

const P = require("./public/protocol");

const WORLD = P.WORLD;
const TICK_HZ = P.TICK_HZ;
const TICK_MS = 1000 / TICK_HZ;
const CELL = 1000;
const GRID = Math.ceil(WORLD / CELL);
const REPL_RADIUS = 3000;
const REPL_R2 = REPL_RADIUS * REPL_RADIUS;
const CELL_SPAN = Math.ceil(REPL_RADIUS / CELL);

// Física del Warden (client/src/main.js): giro y empuje por masa.
const MAX_SPEED = 242;
const ACCEL = (650 * 250) / 698;
const TURN = (650 * (85 * Math.PI / 180)) / 698;
const DRAG = 0.6;

const BOTS_MAX = 3000;
const IDLE_DESTROY_MS = 3 * 60 * 1000; // histéresis de 5.3
const SLOW_CLIENT_BYTES = 256 * 1024;   // si el socket va atascado, se salta un envío

// Tabla de 5.4: envío cercano, anillo lejano y desde qué distancia.
function rateFor(players) {
  if (players <= 20) return { near: 15, far: 15, farFrom: Infinity };
  if (players <= 50) return { near: 12, far: 6, farFrom: 1200 };
  if (players <= 100) return { near: 10, far: 4, farFrom: 1200 };
  return { near: 8, far: 3, farFrom: 900 };
}

class System {
  constructor(id, universe, opts = {}) {
    this.id = id;
    this.universe = universe;
    this.onDestroy = opts.onDestroy || (() => {});
    this.ships = [];
    this.byId = new Map();
    this.freeIds = [];
    this.nextId = 1;
    this.clients = new Set();
    this.bots = 0;
    this.tick = 0;
    this.timer = null;
    this.idleSince = Date.now();
    this.netAcc = 0;
    this.sendCount = 0;
    this.scratch = Buffer.allocUnsafe(P.HEADER_BYTES + 65535 * P.ENTITY_BYTES);
    this.grid = Array.from({ length: GRID * GRID }, () => []);
    // Puntos de batalla: los bots se concentran ahí para tener zonas densas.
    this.battlePoints = [
      [WORLD / 2, WORLD / 2],
      [WORLD / 2 + 4000, WORLD / 2 - 3000],
      [WORLD / 2 - 5000, WORLD / 2 + 2500],
    ];
    this.stats = { tickMs: 0, tickMax: 0, bytes: 0, sends: 0, skipped: 0 };
    this.lastStats = { tickMs: 0, tickMax: 0, bytesPerSec: 0, sendsPerSec: 0, skipped: 0 };
    this.statsTimer = setInterval(() => this.rollStats(), 1000);
  }

  // --- Entidades ---------------------------------------------------------
  allocId() {
    if (this.freeIds.length) return this.freeIds.pop();
    if (this.nextId > 65535) throw new Error("sin ids libres");
    return this.nextId++;
  }

  addShip(kind, x, y, faction) {
    const s = {
      id: this.allocId(), kind, faction,
      x, y, vx: 0, vy: 0, rot: Math.random() * Math.PI * 2,
      tx: x, ty: y, retarget: 0, battle: 0,
    };
    this.ships.push(s);
    this.byId.set(s.id, s);
    return s;
  }

  removeShip(s) {
    const i = this.ships.indexOf(s);
    if (i >= 0) {
      this.ships[i] = this.ships[this.ships.length - 1];
      this.ships.pop();
    }
    this.byId.delete(s.id);
    this.freeIds.push(s.id);
  }

  setBots(n) {
    n = Math.max(0, Math.min(BOTS_MAX, n | 0));
    while (this.bots < n) {
      const b = (Math.random() * this.battlePoints.length) | 0;
      const [cx, cy] = this.battlePoints[b];
      const s = this.addShip(1, cx + (Math.random() - 0.5) * 3000, cy + (Math.random() - 0.5) * 3000, 1 + (b % 3));
      s.battle = b;
      this.bots++;
    }
    if (this.bots > n) {
      for (let i = this.ships.length - 1; i >= 0 && this.bots > n; i--) {
        if (this.ships[i].kind === 1) { this.removeShip(this.ships[i]); this.bots--; }
      }
    }
  }

  // --- Clientes ----------------------------------------------------------
  // `from`: sistema del que viene (para aparecer junto a su puerta).
  join(ws, from) {
    let x = WORLD / 2 + (Math.random() - 0.5) * 2000;
    let y = WORLD / 2 + (Math.random() - 0.5) * 2000;
    const gate = this.universe.gates(this.id).find(g => g.to === from);
    if (gate) { x = gate.x + (Math.random() - 0.5) * 400; y = gate.y + (Math.random() - 0.5) * 400; }
    const ship = this.addShip(0, x, y, 0);
    const c = { ws, ship, farPhase: (Math.random() * 1000) | 0, inputs: 0, inputWindow: Date.now() };
    this.clients.add(c);
    this.wake();
    return c;
  }

  leave(c) {
    if (!this.clients.delete(c)) return;
    this.removeShip(c.ship);
    if (this.clients.size === 0) this.sleep();
  }

  input(c, tx, ty) {
    // Válvula de seguridad como en ChunkRoom: máx. 30 órdenes/s.
    const now = Date.now();
    if (now - c.inputWindow > 1000) { c.inputWindow = now; c.inputs = 0; }
    if (++c.inputs > 30) return;
    c.ship.tx = tx;
    c.ship.ty = ty;
  }

  // --- Ciclo de vida (5.3) -----------------------------------------------
  wake() {
    if (this.timer) return;
    let last = performance.now();
    this.timer = setInterval(() => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now;
      this.step(dt);
    }, TICK_MS);
  }

  sleep() {
    clearInterval(this.timer);
    this.timer = null;
    this.idleSince = Date.now();
  }

  maybeDestroy() {
    if (!this.timer && this.clients.size === 0 && Date.now() - this.idleSince > IDLE_DESTROY_MS) {
      clearInterval(this.statsTimer);
      this.onDestroy(this);
      return true;
    }
    return false;
  }

  // --- Bucle -------------------------------------------------------------
  step(dt) {
    const t0 = performance.now();
    this.tick++;
    this.simulate(dt);
    this.buildGrid();

    const rate = rateFor(this.clients.size);
    this.netAcc += dt * 1000;
    const interval = 1000 / rate.near;
    if (this.netAcc >= interval) {
      this.netAcc -= interval;
      if (this.netAcc > interval) this.netAcc = 0; // no acumular envíos atrasados
      this.sendSnapshots(rate);
    }

    const ms = performance.now() - t0;
    this.stats.tickMs += ms;
    this.stats.ticks = (this.stats.ticks || 0) + 1;
    if (ms > this.stats.tickMax) this.stats.tickMax = ms;
  }

  simulate(dt) {
    const now = this.tick;
    const drag = Math.max(0, 1 - DRAG * dt);
    for (const s of this.ships) {
      if (s.kind === 1 && now >= s.retarget) {
        const [cx, cy] = this.battlePoints[s.battle];
        s.tx = cx + (Math.random() - 0.5) * 3000;
        s.ty = cy + (Math.random() - 0.5) * 3000;
        s.retarget = now + TICK_HZ * (4 + Math.random() * 6);
      }
      const dx = s.tx - s.x, dy = s.ty - s.y;
      const d = Math.hypot(dx, dy);
      if (d > 80) {
        const want = Math.atan2(dy, dx);
        let diff = want - s.rot;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const turn = TURN * dt;
        s.rot += Math.abs(diff) <= turn ? diff : Math.sign(diff) * turn;
        // Empuja más cuanto mejor alineado y más lejos esté el destino.
        const align = Math.max(0, Math.cos(diff));
        const thrust = align * Math.min(1, d / 600);
        s.vx += Math.cos(s.rot) * ACCEL * thrust * dt;
        s.vy += Math.sin(s.rot) * ACCEL * thrust * dt;
      }
      s.vx *= drag;
      s.vy *= drag;
      const sp = Math.hypot(s.vx, s.vy);
      if (sp > MAX_SPEED) { s.vx *= MAX_SPEED / sp; s.vy *= MAX_SPEED / sp; }
      s.x = Math.max(0, Math.min(WORLD - 1, s.x + s.vx * dt));
      s.y = Math.max(0, Math.min(WORLD - 1, s.y + s.vy * dt));
    }
  }

  buildGrid() {
    const g = this.grid;
    for (let i = 0; i < g.length; i++) g[i].length = 0;
    for (const s of this.ships) {
      const cx = (s.x / CELL) | 0, cy = (s.y / CELL) | 0;
      g[cy * GRID + cx].push(s);
    }
  }

  // Un snapshot por cliente con lo que tiene a menos de 3000 u.
  // Lo cercano va en cada envío; lo lejano, cada k envíos (anillo de 5.4).
  sendSnapshots(rate) {
    this.sendCount++;
    const k = Math.max(1, Math.round(rate.near / rate.far));
    const farR2 = rate.farFrom === Infinity ? Infinity : rate.farFrom * rate.farFrom;
    const buf = this.scratch;
    const g = this.grid;
    for (const c of this.clients) {
      const ws = c.ws;
      if (ws.readyState !== 1) continue;
      if (ws.bufferedAmount > SLOW_CLIENT_BYTES) { this.stats.skipped++; continue; }
      const includeFar = (this.sendCount + c.farPhase) % k === 0;
      const me = c.ship;
      const mcx = (me.x / CELL) | 0, mcy = (me.y / CELL) | 0;
      let n = 0;
      let o = P.HEADER_BYTES;
      for (let gy = Math.max(0, mcy - CELL_SPAN); gy <= Math.min(GRID - 1, mcy + CELL_SPAN); gy++) {
        for (let gx = Math.max(0, mcx - CELL_SPAN); gx <= Math.min(GRID - 1, mcx + CELL_SPAN); gx++) {
          const cell = g[gy * GRID + gx];
          for (let i = 0; i < cell.length; i++) {
            const s = cell[i];
            const dx = s.x - me.x, dy = s.y - me.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > REPL_R2) continue;
            if (d2 > farR2 && !includeFar) continue;
            buf.writeUInt16LE(s.id, o);
            buf.writeUInt16LE(s.x | 0, o + 2);
            buf.writeUInt16LE(s.y | 0, o + 4);
            let r = s.rot % (Math.PI * 2);
            if (r < 0) r += Math.PI * 2;
            buf.writeUInt8(((r / (Math.PI * 2)) * 256) & 255, o + 6);
            buf.writeUInt8((s.kind & 3) | ((s.faction & 7) << 2), o + 7);
            o += P.ENTITY_BYTES;
            n++;
          }
        }
      }
      buf.writeUInt8(P.SNAP, 0);
      buf.writeUInt32LE(this.tick, 1);
      buf.writeUInt16LE(n, 5);
      // Copia: ws puede encolar el buffer, y el scratch se reutiliza.
      ws.send(Buffer.from(buf.subarray(0, o)), { binary: true });
      this.stats.bytes += o;
      this.stats.sends++;
    }
  }

  rollStats() {
    const s = this.stats;
    const ticks = s.ticks || 0;
    this.lastStats = {
      tickMs: ticks ? s.tickMs / ticks : 0,
      tickMax: s.tickMax,
      bytesPerSec: s.bytes,
      sendsPerSec: s.sends,
      skipped: s.skipped,
    };
    this.stats = { tickMs: 0, tickMax: 0, bytes: 0, sends: 0, skipped: 0, ticks: 0 };
    if (this.clients.size) {
      const rate = rateFor(this.clients.size);
      const msg = JSON.stringify({
        t: "stats",
        system: this.id,
        players: this.clients.size,
        ships: this.ships.length,
        bots: this.bots,
        tickMs: +this.lastStats.tickMs.toFixed(2),
        tickMax: +this.lastStats.tickMax.toFixed(2),
        near: rate.near,
        far: rate.far,
      });
      for (const c of this.clients) if (c.ws.readyState === 1) c.ws.send(msg);
    }
  }

  summary() {
    return {
      system: this.id,
      awake: !!this.timer,
      players: this.clients.size,
      bots: this.bots,
      ships: this.ships.length,
      rate: rateFor(this.clients.size),
      ...this.lastStats,
      tickMs: +this.lastStats.tickMs.toFixed(3),
      tickMax: +this.lastStats.tickMax.toFixed(3),
    };
  }
}

module.exports = { System, rateFor, WORLD, BOTS_MAX };
