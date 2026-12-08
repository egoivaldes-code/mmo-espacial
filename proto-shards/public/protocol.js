// Protocolo binario compartido entre servidor (Node) y cliente (navegador).
// Mensajes raros (bienvenida, salto, estadísticas) van en JSON de texto;
// lo que viaja muchas veces por segundo va en binario, little-endian.
//
// Cliente -> servidor
//   INPUT (7 bytes): u8 tipo=1 | u16 destinoX | u16 destinoY | u16 nº de orden
//
// Servidor -> cliente — SNAPSHOT v3 (tipo 22)
//   u8 tipo=22 | u32 tick | u16 nBajas | nBajas × u16 id
//   u16 nCeldas | por celda: u16 índiceCelda | u16 n | n × entidad
//
//   entidad (8 bytes, 9 si lleva flags):
//     u16 id         bit 15 = 1 si detrás va el byte de flags
//     u24 posición   x e y relativas a la esquina de la celda, 12 bits cada
//                    una (x en los 12 bits bajos), en pasos de CELL/4096
//     u8  rumbo      0..255 = 0..2π
//     i8  vx, i8 vy  velocidad en pasos de 2 u/s
//     [u8 flags]     bits 0-1 tipo (0 jugador, 1 bot) | bits 2-4 facción
//
//   Estima por rumbo ("dead reckoning"): el cliente mueve cada nave con su
//   última velocidad conocida, y el servidor solo la reenvía cuando se
//   aparta de esa estima (posición, velocidad o rumbo), más una vez por
//   segundo aunque vaya recta o esté quieta (fotograma clave, con
//   flags). Las bajas (naves que se van o saltan) llegan en su lista.
//
//   Al final, solo para quien lo recibe, el estado exacto de SU nave
//   (26 bytes), para la predicción local (5.8 del diseño):
//     u16 última orden procesada | f32 x | f32 y | f32 vx | f32 vy |
//     f32 rumbo | u16 destinoX | u16 destinoY
(function (root) {
  const P = {
    INPUT: 1,
    SNAP: 22,
    VSTEP: 2,
    WORLD: 30000,
    TICK_HZ: 20,
    CELL: 500,
    QSTEP: 500 / 4096,
    FLAG_BIT: 0x8000,
    OWN_BYTES: 26,

    get GRID() { return Math.ceil(P.WORLD / P.CELL); },

    encodeInput(tx, ty, seq = 0) {
      const b = new ArrayBuffer(7);
      const v = new DataView(b);
      v.setUint8(0, P.INPUT);
      v.setUint16(1, Math.max(0, Math.min(P.WORLD - 1, tx | 0)), true);
      v.setUint16(3, Math.max(0, Math.min(P.WORLD - 1, ty | 0)), true);
      v.setUint16(5, seq & 0xffff, true);
      return b;
    },

    // fn(id, x, y, rumboRad, flags|-1, vx, vy) por cada nave; gone(id) por cada baja;
    // own({ack, x, y, vx, vy, rot, tx, ty}) con el estado exacto de tu nave.
    // Devuelve el tick, o -1 si no es un snapshot.
    decodeSnapshot(data, fn, gone, own) {
      const v = data instanceof ArrayBuffer
        ? new DataView(data)
        : new DataView(data.buffer, data.byteOffset, data.byteLength);
      if (v.getUint8(0) !== P.SNAP) return -1;
      const tick = v.getUint32(1, true);
      let o = 5;
      const nGone = v.getUint16(o, true); o += 2;
      for (let i = 0; i < nGone; i++, o += 2) if (gone) gone(v.getUint16(o, true));
      const nCells = v.getUint16(o, true); o += 2;
      const grid = P.GRID;
      for (let c = 0; c < nCells; c++) {
        const cell = v.getUint16(o, true);
        const n = v.getUint16(o + 2, true);
        o += 4;
        const ox = (cell % grid) * P.CELL, oy = ((cell / grid) | 0) * P.CELL;
        for (let i = 0; i < n; i++) {
          const raw = v.getUint16(o, true);
          const xy = v.getUint8(o + 2) | (v.getUint8(o + 3) << 8) | (v.getUint8(o + 4) << 16);
          const rot = v.getUint8(o + 5) / 256 * Math.PI * 2;
          const vx = v.getInt8(o + 6) * P.VSTEP, vy = v.getInt8(o + 7) * P.VSTEP;
          o += 8;
          let flags = -1;
          if (raw & P.FLAG_BIT) { flags = v.getUint8(o); o += 1; }
          fn(raw & 0x7fff, ox + (xy & 4095) * P.QSTEP, oy + (xy >>> 12) * P.QSTEP, rot, flags, vx, vy);
        }
      }
      if (own && v.byteLength - o >= P.OWN_BYTES) {
        own({
          ack: v.getUint16(o, true),
          x: v.getFloat32(o + 2, true), y: v.getFloat32(o + 6, true),
          vx: v.getFloat32(o + 10, true), vy: v.getFloat32(o + 14, true),
          rot: v.getFloat32(o + 18, true),
          tx: v.getUint16(o + 22, true), ty: v.getUint16(o + 24, true),
        });
      }
      return tick;
    },
  };
  if (typeof module !== "undefined" && module.exports) module.exports = P;
  else root.Proto = P;
})(this);
