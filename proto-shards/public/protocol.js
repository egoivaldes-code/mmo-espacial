// Protocolo binario compartido entre servidor (Node) y cliente (navegador).
// Mensajes raros (bienvenida, salto, estadísticas) van en JSON de texto;
// lo que viaja muchas veces por segundo va en binario, little-endian.
//
// Cliente -> servidor
//   INPUT (5 bytes): u8 tipo=1 | u16 destinoX | u16 destinoY
//
// Servidor -> cliente — SNAPSHOT v2 (tipo 21)
//   u8 tipo=21 | u32 tick | u16 nBajas | nBajas × u16 id
//   u16 nCeldas | por celda: u16 índiceCelda | u16 n | n × entidad
//
//   entidad (6 bytes, 7 si lleva flags):
//     u16 id         bit 15 = 1 si detrás va el byte de flags
//     u24 posición   x e y relativas a la esquina de la celda, 12 bits cada
//                    una (x en los 12 bits bajos), en pasos de CELL/4096
//     u8  rumbo      0..255 = 0..2π
//     [u8 flags]     bits 0-1 tipo (0 jugador, 1 bot) | bits 2-4 facción
//
//   Solo viajan las naves que han cambiado desde el envío anterior, más
//   cada nave una vez por segundo aunque esté quieta (fotograma clave, con
//   flags). Las bajas (naves que se van o saltan) llegan en su lista.
(function (root) {
  const P = {
    INPUT: 1,
    SNAP: 21,
    WORLD: 30000,
    TICK_HZ: 20,
    CELL: 500,
    QSTEP: 500 / 4096,
    FLAG_BIT: 0x8000,

    get GRID() { return Math.ceil(P.WORLD / P.CELL); },

    encodeInput(tx, ty) {
      const b = new ArrayBuffer(5);
      const v = new DataView(b);
      v.setUint8(0, P.INPUT);
      v.setUint16(1, Math.max(0, Math.min(P.WORLD - 1, tx | 0)), true);
      v.setUint16(3, Math.max(0, Math.min(P.WORLD - 1, ty | 0)), true);
      return b;
    },

    // fn(id, x, y, rumboRad, flags|-1) por cada nave; gone(id) por cada baja.
    // Devuelve el tick, o -1 si no es un snapshot.
    decodeSnapshot(data, fn, gone) {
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
          o += 6;
          let flags = -1;
          if (raw & P.FLAG_BIT) { flags = v.getUint8(o); o += 1; }
          fn(raw & 0x7fff, ox + (xy & 4095) * P.QSTEP, oy + (xy >>> 12) * P.QSTEP, rot, flags);
        }
      }
      return tick;
    },
  };
  if (typeof module !== "undefined" && module.exports) module.exports = P;
  else root.Proto = P;
})(this);
