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
//
// Envío (v0.2):
//  - Cada celda de 500 u se codifica UNA vez por envío, y el snapshot de
//    cada cliente copia bloques de celda ya hechos. Solo las celdas que
//    cortan el borde de su radio (o del anillo lejano) se filtran nave a
//    nave. Antes cada cliente recodificaba todas las naves que veía.
//  - Solo viajan las naves que han cambiado, más un fotograma clave por
//    nave cada segundo.
//
// Envío (v0.3) — estima por rumbo ("dead reckoning"):
//  - Cada nave lleva su velocidad (8 bytes, 9 en fotograma clave). El
//    cliente la mueve sola con esa velocidad; el servidor solo la reenvía
//    cuando la nave real se aparta de esa estima más de DR_POS unidades,
//    cambia de velocidad más de DR_VEL u/s o gira más de DR_ROT pasos.
//    Una nave que vuela recta deja de enviarse casi del todo.

const P = require("./public/protocol");

const WORLD = P.WORLD;
const TICK_HZ = P.TICK_HZ;
const TICK_MS = 1000 / TICK_HZ;
const CELL = P.CELL;
const GRID = P.GRID;
const CELLS = GRID * GRID;
const REPL_RADIUS = 3000;
const REPL_R2 = REPL_RADIUS * REPL_RADIUS;
const CELL_SPAN = Math.ceil(REPL_RADIUS / CELL);
const MAX_ID = 0x7fff;          // el bit 15 del id marca "lleva flags"
const ID_QUARANTINE_MS = 5000;  // un id liberado no se reutiliza enseguida

// Física del Warden (client/src/main.js): giro y empuje por masa.
const MAX_SPEED = 242;
const ACCEL = (650 * 250) / 698;
const TURN = (650 * (85 * Math.PI / 180)) / 698;
const DRAG = 0.6;
const WARDEN = { structure: 698, shield: 420 };

const BOTS_MAX = 3000;
// Fracción de bots aparcados (mineros, naves en espera...). En el juego
// real mucha gente está quieta; sirve para medir el efecto de los deltas.
const PARKED = Math.max(0, Math.min(1, +(process.env.PARKED || 0)));
const IDLE_DESTROY_MS = 3 * 60 * 1000; // histéresis de 5.3
const SLOW_CLIENT_BYTES = 256 * 1024;   // si el socket va atascado, se salta un envío
const MAX_GONE_PER_SEND = 2000;
// Umbrales de la estima por rumbo (ver cabecera).
const DR_POS = +(process.env.DR_POS || 3);
const DR_VEL = +(process.env.DR_VEL || 4);
const DR_ROT = +(process.env.DR_ROT || 2);
// Multiplica la tabla de ritmos (1 = tal cual, 0.5 = la mitad).
const RATE_SCALE = Math.max(0.1, Math.min(1, +(process.env.RATE_SCALE || 1)));

// Tabla de envío: ritmo cercano, anillo lejano y desde qué distancia.
// Es la tabla de 5.4 a la MITAD de ritmo (v0.3): con la velocidad en el
// snapshot y la estima por rumbo, a este ritmo las naves se ven más suaves
// que con la tabla original sin velocidad, y gastan un 25 % menos. Los
// valores originales eran 15/15, 12/6, 10/4 y 8/3; para volver a ellos hay
// que cambiar esta tabla.
function baseRate(players) {
  if (players <= 20) return { near: 8, far: 8, farFrom: Infinity };
  if (players <= 50) return { near: 6, far: 3, farFrom: 1200 };
  if (players <= 100) return { near: 5, far: 2, farFrom: 1200 };
  return { near: 4, far: 2, farFrom: 900 };
}
function rateFor(players) {
  const r = baseRate(players);
  if (RATE_SCALE === 1) return r;
  const near = Math.max(2, Math.round(r.near * RATE_SCALE));
  const far = r.farFrom === Infinity ? near : Math.max(1, Math.min(near, Math.round(r.far * RATE_SCALE)));
  return { near, far, farFrom: r.farFrom };
}

const NAMES = ["Vega", "Orion", "Kessel", "Nyx", "Altair", "Rigel", "Sable", "Draco", "Lyra", "Corvus"];
function newPilot() {
  return {
    name: `${NAMES[(Math.random() * NAMES.length) | 0]}-${(1000 + Math.random() * 9000) | 0}`,
    structure: WARDEN.structure,
    shield: WARDEN.shield,
    cargo: 0,
    jumps: 0,
  };
}

function rotByte(r) {
  r %= Math.PI * 2;
  if (r < 0) r += Math.PI * 2;
  return ((r / (Math.PI * 2)) * 256) & 255;
}

class System {
  constructor(id, universe, opts = {}) {
    this.id = id;
    this.universe = universe;
    this.onDestroy = opts.onDestroy || (() => {});
    this.ships = [];
    this.byId = new Map();
    this.quarantine = [];
    this.nextId = 1;
    this.gone = [];
    this.clients = new Set();
    this.bots = 0;
    this.tick = 0;
    this.timer = null;
    this.idleSince = Date.now();
    this.netAcc = 0;
    this.sendCount = 0;
    this.farCount = 0;

    this.grid = Array.from({ length: CELLS }, () => []);
    this.nonEmpty = [];
    // Bloques codificados por celda: cercano y lejano.
    this.nearArena = Buffer.allocUnsafe(MAX_ID * 9);
    this.farArena = Buffer.allocUnsafe(MAX_ID * 9);
    this.nOff = new Int32Array(CELLS); this.nLen = new Int32Array(CELLS); this.nCnt = new Int32Array(CELLS);
    this.fOff = new Int32Array(CELLS); this.fLen = new Int32Array(CELLS); this.fCnt = new Int32Array(CELLS);
    this.scratch = Buffer.allocUnsafe(MAX_ID * 9 + CELLS * 4 + MAX_GONE_PER_SEND * 2 + 64);

    // Puntos de batalla: los bots se concentran ahí para tener zonas densas.
    this.battlePoints = [
      [WORLD / 2, WORLD / 2],
      [WORLD / 2 + 4000, WORLD / 2 - 3000],
      [WORLD / 2 - 5000, WORLD / 2 + 2500],
    ];
    this.stats = { tickMs: 0, tickMax: 0, bytes: 0, sends: 0, skipped: 0, ticks: 0, encMs: 0 };
    this.lastStats = { tickMs: 0, tickMax: 0, encodeMsPerSec: 0, bytesPerSec: 0, sendsPerSec: 0, skipped: 0 };
    this.statsTimer = setInterval(() => this.rollStats(), 1000);
  }

  // --- Entidades ---------------------------------------------------------
  allocId() {
    const q = this.quarantine;
    if (q.length && Date.now() - q[0].t > ID_QUARANTINE_MS) return q.shift().id;
    if (this.nextId <= MAX_ID) return this.nextId++;
    if (q.length) return q.shift().id; // sin ids nuevos: se acorta la cuarentena
    throw new Error("sin ids libres");
  }

  addShip(kind, x, y, faction) {
    const s = {
      id: this.allocId(), kind, faction,
      x, y, vx: 0, vy: 0, rot: Math.random() * Math.PI * 2,
      tx: x, ty: y, retarget: 0, battle: 0, parked: false,
      cell: 0, selN: false, keyN: false, selF: false, keyF: false, xy: 0, rb: 0, qvx: 0, qvy: 0,
      // Último estado enviado en cada flujo: lo que el cliente está extrapolando.
      nT: -1, nX: 0, nY: 0, nVX: 0, nVY: 0, nRB: 0,
      fT: -1, fX: 0, fY: 0, fVX: 0, fVY: 0, fRB: 0,
    };
    this.ships.push(s);
    this.byId.set(s.id, s);
    return s;
  }

  removeShip(s) {
    const i = this.ships.indexOf(s);
    if (i < 0) return;
    this.ships[i] = this.ships[this.ships.length - 1];
    this.ships.pop();
    this.byId.delete(s.id);
    this.quarantine.push({ id: s.id, t: Date.now() });
    this.gone.push(s.id);
  }

  setBots(n) {
    n = Math.max(0, Math.min(BOTS_MAX, n | 0));
    while (this.bots < n) {
      const b = (Math.random() * this.battlePoints.length) | 0;
      const [cx, cy] = this.battlePoints[b];
      const s = this.addShip(1, cx + (Math.random() - 0.5) * 3000, cy + (Math.random() - 0.5) * 3000, 1 + (b % 3));
      s.battle = b;
      s.parked = Math.random() < PARKED;
      this.bots++;
    }
    if (this.bots > n) {
      for (let i = this.ships.length - 1; i >= 0 && this.bots > n; i--) {
        if (this.ships[i].kind === 1) { this.removeShip(this.ships[i]); this.bots--; }
      }
    }
  }

  // --- Clientes ----------------------------------------------------------
  // `from`: sistema del que viene (aparece junto a su puerta).
  // `state`: estado que trae del shard anterior (token de salto verificado).
  join(ws, from, state) {
    let x = WORLD / 2 + (Math.random() - 0.5) * 2000;
    let y = WORLD / 2 + (Math.random() - 0.5) * 2000;
    const gate = this.universe.gates(this.id).find(g => g.to === from);
    if (gate) { x = gate.x + (Math.random() - 0.5) * 400; y = gate.y + (Math.random() - 0.5) * 400; }
    const ship = this.addShip(0, x, y, 0);
    ship.pilot = newPilot();
    if (state) {
      ship.pilot = {
        name: state.name, structure: state.structure, shield: state.shield,
        cargo: state.cargo, jumps: state.jumps,
      };
      // Sale de la puerta con la inercia que llevaba.
      ship.vx = state.vx; ship.vy = state.vy;
      if (Math.hypot(ship.vx, ship.vy) > 1) ship.rot = Math.atan2(ship.vy, ship.vx);
      ship.tx = Math.max(0, Math.min(WORLD - 1, x + ship.vx * 4));
      ship.ty = Math.max(0, Math.min(WORLD - 1, y + ship.vy * 4));
    }
    const c = { ws, ship, inputs: 0, inputWindow: Date.now(), ack: 0 };
    this.clients.add(c);
    this.wake();
    return c;
  }

  leave(c) {
    if (!this.clients.delete(c)) return;
    this.removeShip(c.ship);
    if (this.clients.size === 0) this.sleep();
  }

  input(c, tx, ty, seq) {
    // Válvula de seguridad como en ChunkRoom: máx. 30 órdenes/s.
    const now = Date.now();
    if (now - c.inputWindow > 1000) { c.inputWindow = now; c.inputs = 0; }
    if (++c.inputs > 30) return;
    c.ship.tx = tx;
    c.ship.ty = ty;
    c.ack = seq;
  }

  // Estado que viaja con la nave al saltar (lo firma shard.js).
  handoffState(c) {
    const s = c.ship, p = s.pilot;
    return {
      name: p.name, structure: p.structure, shield: p.shield, cargo: p.cargo,
      jumps: p.jumps + 1, vx: +s.vx.toFixed(1), vy: +s.vy.toFixed(1),
    };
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
    this.gone.length = 0;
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
      this.send(rate);
    }

    const ms = performance.now() - t0;
    this.stats.tickMs += ms;
    this.stats.ticks++;
    if (ms > this.stats.tickMax) this.stats.tickMax = ms;
  }

  simulate(dt) {
    const now = this.tick;
    const drag = Math.max(0, 1 - DRAG * dt);
    for (const s of this.ships) {
      if (s.kind === 1 && !s.parked && now >= s.retarget) {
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
      // Parada limpia: sin esto una nave "quieta" se arrastra eternamente
      // décimas de unidad y nunca deja de mandarse.
      if (d <= 80 && Math.abs(s.vx) < 2 && Math.abs(s.vy) < 2) { s.vx = 0; s.vy = 0; }
      const sp = Math.hypot(s.vx, s.vy);
      if (sp > MAX_SPEED) { s.vx *= MAX_SPEED / sp; s.vy *= MAX_SPEED / sp; }
      s.x = Math.max(0, Math.min(WORLD - 1, s.x + s.vx * dt));
      s.y = Math.max(0, Math.min(WORLD - 1, s.y + s.vy * dt));
    }
  }

  buildGrid() {
    const g = this.grid;
    for (const ci of this.nonEmpty) g[ci].length = 0;
    this.nonEmpty.length = 0;
    for (const s of this.ships) {
      const ci = ((s.y / CELL) | 0) * GRID + ((s.x / CELL) | 0);
      s.cell = ci;
      if (g[ci].length === 0) this.nonEmpty.push(ci);
      g[ci].push(s);
    }
  }

  // --- Red ---------------------------------------------------------------
  send(rate) {
    const t0 = performance.now();
    this.sendCount++;
    const k = Math.max(1, Math.round(rate.near / rate.far));
    // Con pocos jugadores no hay anillo lejano: no hace falta codificarlo.
    const farRound = rate.farFrom !== Infinity && this.sendCount % k === 0;
    if (farRound) this.farCount++;
    this.encodeCells(rate.near, farRound, rate.far);
    this.stats.encMs += performance.now() - t0;
    this.sendSnapshots(rate, farRound);
  }

  // Paso compartido: decide qué naves viajan y codifica cada celda una vez.
  // Fotograma clave: cada nave una vez por segundo en cada flujo.
  encodeCells(nearKeyEvery, farRound, farKeyEvery) {
    const round = this.sendCount, farRoundN = this.farCount;
    const QS = P.QSTEP, VS = P.VSTEP;
    const t = this.tick / TICK_HZ;
    for (const s of this.ships) {
      const ci = s.cell;
      const ox = (ci % GRID) * CELL, oy = ((ci / GRID) | 0) * CELL;
      const qx = Math.min(4095, ((s.x - ox) / QS) | 0);
      const qy = Math.min(4095, ((s.y - oy) / QS) | 0);
      s.xy = qx | (qy << 12);
      s.rb = rotByte(s.rot);
      s.qvx = Math.max(-127, Math.min(127, Math.round(s.vx / VS)));
      s.qvy = Math.max(-127, Math.min(127, Math.round(s.vy / VS)));
      // Lo que recibirá el cliente, ya cuantizado: contra esto se compara.
      const X = ox + qx * QS, Y = oy + qy * QS, VX = s.qvx * VS, VY = s.qvy * VS;

      s.keyN = (round + s.id) % nearKeyEvery === 0;
      s.selN = s.keyN || drifted(s.nT, s.nX, s.nY, s.nVX, s.nVY, s.nRB, t, X, Y, VX, VY, s.rb);
      if (s.selN) { s.nT = t; s.nX = X; s.nY = Y; s.nVX = VX; s.nVY = VY; s.nRB = s.rb; }
      if (farRound) {
        s.keyF = (farRoundN + s.id) % farKeyEvery === 0;
        s.selF = s.keyF || drifted(s.fT, s.fX, s.fY, s.fVX, s.fVY, s.fRB, t, X, Y, VX, VY, s.rb);
        if (s.selF) { s.fT = t; s.fX = X; s.fY = Y; s.fVX = VX; s.fVY = VY; s.fRB = s.rb; }
      }
    }
    let no = 0, fo = 0;
    const na = this.nearArena, fa = this.farArena;
    for (const ci of this.nonEmpty) {
      const cell = this.grid[ci];
      this.nOff[ci] = no; let nc = 0;
      for (let i = 0; i < cell.length; i++) {
        const s = cell[i];
        if (s.selN) { no = writeEnt(na, no, s, s.keyN); nc++; }
      }
      this.nLen[ci] = no - this.nOff[ci]; this.nCnt[ci] = nc;
      if (farRound) {
        this.fOff[ci] = fo; let fc = 0;
        for (let i = 0; i < cell.length; i++) {
          const s = cell[i];
          if (s.selF) { fo = writeEnt(fa, fo, s, s.keyF); fc++; }
        }
        this.fLen[ci] = fo - this.fOff[ci]; this.fCnt[ci] = fc;
      }
    }
  }

  sendSnapshots(rate, farRound) {
    const farR2 = rate.farFrom === Infinity ? Infinity : rate.farFrom * rate.farFrom;
    const buf = this.scratch, g = this.grid;
    const na = this.nearArena, fa = this.farArena;
    const gone = this.gone.splice(0, MAX_GONE_PER_SEND);

    // Cabecera común (tipo, tick, bajas): se escribe una vez.
    buf[0] = P.SNAP;
    buf.writeUInt32LE(this.tick >>> 0, 1);
    let ho = 5;
    buf.writeUInt16LE(gone.length, ho); ho += 2;
    for (const id of gone) { buf.writeUInt16LE(id, ho); ho += 2; }
    const headLen = ho;

    for (const c of this.clients) {
      const ws = c.ws;
      if (ws.readyState !== 1) continue;
      if (ws.bufferedAmount > SLOW_CLIENT_BYTES) { this.stats.skipped++; continue; }
      const me = c.ship, mx = me.x, my = me.y;
      const mcx = (mx / CELL) | 0, mcy = (my / CELL) | 0;
      let o = headLen;
      const nCellsAt = o; o += 2;
      let nCells = 0;
      for (let gy = Math.max(0, mcy - CELL_SPAN); gy <= Math.min(GRID - 1, mcy + CELL_SPAN); gy++) {
        const y0 = gy * CELL, y1 = y0 + CELL;
        const dyMin = y0 > my ? y0 - my : (my > y1 ? my - y1 : 0);
        const dyMax = Math.max(Math.abs(my - y0), Math.abs(my - y1));
        for (let gx = Math.max(0, mcx - CELL_SPAN); gx <= Math.min(GRID - 1, mcx + CELL_SPAN); gx++) {
          const ci = gy * GRID + gx;
          const cell = g[ci];
          if (cell.length === 0) continue;
          const x0 = gx * CELL, x1 = x0 + CELL;
          const dxMin = x0 > mx ? x0 - mx : (mx > x1 ? mx - x1 : 0);
          const min2 = dxMin * dxMin + dyMin * dyMin;
          if (min2 > REPL_R2) continue;
          const dxMax = Math.max(Math.abs(mx - x0), Math.abs(mx - x1));
          const max2 = dxMax * dxMax + dyMax * dyMax;

          if (max2 <= farR2 && max2 <= REPL_R2) {
            // Celda entera en la zona cercana: copia el bloque ya hecho.
            const n = this.nCnt[ci];
            if (!n) continue;
            buf.writeUInt16LE(ci, o); buf.writeUInt16LE(n, o + 2); o += 4;
            o += na.copy(buf, o, this.nOff[ci], this.nOff[ci] + this.nLen[ci]);
            nCells++;
          } else if (min2 > farR2 && max2 <= REPL_R2) {
            // Celda entera en el anillo lejano.
            if (!farRound) continue;
            const n = this.fCnt[ci];
            if (!n) continue;
            buf.writeUInt16LE(ci, o); buf.writeUInt16LE(n, o + 2); o += 4;
            o += fa.copy(buf, o, this.fOff[ci], this.fOff[ci] + this.fLen[ci]);
            nCells++;
          } else {
            // Celda que corta un borde: filtrar nave a nave.
            const hdr = o; o += 4;
            let n = 0;
            for (let i = 0; i < cell.length; i++) {
              const s = cell[i];
              const dx = s.x - mx, dy = s.y - my;
              const d2 = dx * dx + dy * dy;
              if (d2 > REPL_R2) continue;
              if (d2 <= farR2) { if (s.selN) { o = writeEnt(buf, o, s, s.keyN); n++; } }
              else if (farRound && s.selF) { o = writeEnt(buf, o, s, s.keyF); n++; }
            }
            if (n) { buf.writeUInt16LE(ci, hdr); buf.writeUInt16LE(n, hdr + 2); nCells++; }
            else o = hdr;
          }
        }
      }
      buf.writeUInt16LE(nCells, nCellsAt);
      // Estado exacto de su propia nave, para la predicción local.
      let r = me.rot % (Math.PI * 2);
      if (r < 0) r += Math.PI * 2;
      me.rot = r;
      buf.writeUInt16LE(c.ack & 0xffff, o);
      buf.writeFloatLE(mx, o + 2); buf.writeFloatLE(my, o + 6);
      buf.writeFloatLE(me.vx, o + 10); buf.writeFloatLE(me.vy, o + 14);
      buf.writeFloatLE(r, o + 18);
      buf.writeUInt16LE(Math.round(me.tx), o + 22); buf.writeUInt16LE(Math.round(me.ty), o + 24);
      o += P.OWN_BYTES;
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
      encodeMsPerSec: s.encMs,
      bytesPerSec: s.bytes,
      sendsPerSec: s.sends,
      skipped: s.skipped,
    };
    this.stats = { tickMs: 0, tickMax: 0, bytes: 0, sends: 0, skipped: 0, ticks: 0, encMs: 0 };
    if (this.clients.size) {
      const rate = rateFor(this.clients.size);
      const base = {
        t: "stats",
        system: this.id,
        players: this.clients.size,
        ships: this.ships.length,
        bots: this.bots,
        tickMs: +this.lastStats.tickMs.toFixed(2),
        tickMax: +this.lastStats.tickMax.toFixed(2),
        near: rate.near,
        far: rate.far,
      };
      for (const c of this.clients) {
        if (c.ws.readyState !== 1) continue;
        c.ws.send(JSON.stringify({ ...base, pilot: c.ship.pilot }));
      }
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
      encodeMsPerSec: +this.lastStats.encodeMsPerSec.toFixed(3),
    };
  }
}

// ¿Se ha apartado la nave de lo que el cliente está extrapolando?
function drifted(rt, rx, ry, rvx, rvy, rrb, t, X, Y, VX, VY, rb) {
  if (rt < 0) return true;
  const dt = t - rt;
  const ex = X - (rx + rvx * dt), ey = Y - (ry + rvy * dt);
  if (ex * ex + ey * ey > DR_POS * DR_POS) return true;
  if (Math.abs(VX - rvx) > DR_VEL || Math.abs(VY - rvy) > DR_VEL) return true;
  const dr = Math.abs(rb - rrb);
  return Math.min(dr, 256 - dr) >= DR_ROT;
}

// 8 bytes por nave, 9 si es fotograma clave (lleva flags).
function writeEnt(buf, o, s, key) {
  const id = s.id, xy = s.xy;
  buf[o] = id & 255;
  buf[o + 1] = (id >> 8) | (key ? 0x80 : 0);
  buf[o + 2] = xy & 255;
  buf[o + 3] = (xy >> 8) & 255;
  buf[o + 4] = (xy >> 16) & 255;
  buf[o + 5] = s.rb;
  buf[o + 6] = s.qvx & 255;
  buf[o + 7] = s.qvy & 255;
  if (key) { buf[o + 8] = (s.kind & 3) | ((s.faction & 7) << 2); return o + 9; }
  return o + 8;
}

module.exports = { System, rateFor, WORLD, BOTS_MAX };
