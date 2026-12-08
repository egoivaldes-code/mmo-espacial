// Protocolo binario compartido entre servidor (Node) y cliente (navegador).
// Mensajes raros (bienvenida, salto, estadísticas) van en JSON de texto;
// lo que viaja muchas veces por segundo va en binario, little-endian.
//
// Cliente -> servidor
//   INPUT (5 bytes): u8 tipo=1 | u16 destinoX | u16 destinoY
//
// Servidor -> cliente
//   SNAPSHOT: u8 tipo=20 | u32 tick | u16 n | n × entidad (8 bytes)
//   entidad:  u16 id | u16 x | u16 y | u8 rumbo (0..255 = 0..2π) | u8 flags
//   flags:    bits 0-1 tipo (0 jugador, 1 bot) | bits 2-4 facción
(function (root) {
  const P = {
    INPUT: 1,
    SNAP: 20,
    WORLD: 30000,
    TICK_HZ: 20,
    ENTITY_BYTES: 8,
    HEADER_BYTES: 7,

    encodeInput(tx, ty) {
      const b = new ArrayBuffer(5);
      const v = new DataView(b);
      v.setUint8(0, P.INPUT);
      v.setUint16(1, Math.max(0, Math.min(P.WORLD - 1, tx | 0)), true);
      v.setUint16(3, Math.max(0, Math.min(P.WORLD - 1, ty | 0)), true);
      return b;
    },

    // Llama a fn(id, x, y, rumboRad, flags) por cada entidad. Devuelve el tick.
    decodeSnapshot(data, fn) {
      const v = data instanceof ArrayBuffer
        ? new DataView(data)
        : new DataView(data.buffer, data.byteOffset, data.byteLength);
      if (v.getUint8(0) !== P.SNAP) return -1;
      const tick = v.getUint32(1, true);
      const n = v.getUint16(5, true);
      let o = P.HEADER_BYTES;
      for (let i = 0; i < n; i++, o += P.ENTITY_BYTES) {
        fn(
          v.getUint16(o, true),
          v.getUint16(o + 2, true),
          v.getUint16(o + 4, true),
          v.getUint8(o + 6) / 256 * Math.PI * 2,
          v.getUint8(o + 7)
        );
      }
      return tick;
    },
  };
  if (typeof module !== "undefined" && module.exports) module.exports = P;
  else root.Proto = P;
})(this);
