# Prototipo de shards (v0.1.0)

Servidor de prueba para ver cómo escala SpaceMMO cuando el universo se
reparte entre varios procesos. **No toca el juego**: vive aparte en
`proto-shards/` y no lo despliega ningún workflow.

## Qué hace

- **Un proceso por shard.** El sistema N pertenece al shard
  `N % número_de_shards`. Todos los shards conocen la misma lista de URLs
  (`SHARDS`), así que cualquiera responde dónde vive un sistema
  (`/route?system=N`) sin Redis ni base de datos.
- **Salto entre sistemas.** El cliente pide saltar, el shard le devuelve la
  URL del shard dueño del destino y el cliente se reconecta allí. Aparece
  junto a la puerta del sistema del que viene.
- **Un sistema = una sala**, como el `ChunkRoom` del juego, con lo que ya
  estaba decidido en el documento de diseño:
  - simulación fija a 20 Hz separada del envío de red (5.4, paso 1);
  - ritmo de envío según ocupación, con anillo lejano más lento, y radio de
    replicación siempre de 3000 u (tabla de 5.4 y 8.4.7);
  - sala vacía = sala dormida, y se destruye a los 3 minutos (5.3);
  - física con inercia del crucero Warden.
- **Área de interés con rejilla** de 1000 u: cada cliente solo recibe lo que
  tiene a menos de 3000 u.
- **Snapshots binarios**: 8 bytes por nave (id, x, y, rumbo, flags), en vez
  del estado de Colyseus. Formato en `public/protocol.js`.
- **Visor en Pixi.js** servido por el propio shard: tocar el espacio para
  volar, botón *Saltar*, zoom, y botones para añadir o quitar bots. Arriba
  muestra fps, ping, KB/s recibidos, naves a la vista, tick del servidor y
  ritmo de envío.

Se usa `ws` directamente y no Colyseus: así cada byte y cada milisegundo
son nuestros y se pueden medir. Si más adelante se quiere Colyseus para
salas y reconexión, el mismo snapshot binario se manda con `sendBytes`.

## Probarlo en local

```bash
cd proto-shards
npm install
node local.js 2            # dos shards: http://localhost:3001 y :3002
# abrir http://localhost:3001/?system=0 en el navegador
node loadtest.js --clients 500 --systems 0 --seconds 20 --spread 2000
```

`local.js` acepta bots iniciales: `node local.js 2 "0:800,1:600"`.

## Variables de entorno de un shard

| Variable | Qué es |
|---|---|
| `PORT` | Puerto (Render lo pone solo) |
| `SHARD_ID` | Índice de este shard en `SHARDS` (0, 1, …) |
| `SHARDS` | URLs públicas de todos los shards, separadas por comas, en el mismo orden en todos |
| `SEED_BOTS` | Bots al arrancar, p. ej. `0:500,1:300` |
| `ALLOW_BOTS` | `0` para que los clientes no puedan añadir bots |

En Render, cada shard es un servicio web aparte (`node shard.js`, raíz
`proto-shards`) con su propia URL. Así el cliente se conecta directo al
shard de su sistema y el balanceador de Render, que reparte al azar, no
puede mandarlo a otro.

## Medidas (8-dic-2026)

Máquina de pruebas con 2 núcleos, con los dos shards **y** el generador de
carga en la misma máquina. Render no tiene la misma CPU: son cifras para
comparar escenarios, no un techo definitivo.

| Escenario | Tick medio (máx) | Por cliente | Salida total |
|---|---|---|---|
| 500 jugadores en una sola batalla (~290 naves a la vista) | 6,5 ms (20 ms) | 18,5 KB/s | 9 MB/s |
| 1000 jugadores en una sola batalla (~580 a la vista) | 23,5 ms (**70 ms**) | 37 KB/s | 36 MB/s |
| 2000 jugadores en 8 sistemas y 2 shards, con saltos | 1,5–2 ms por sistema | 6–8 KB/s | 12–15 MB/s |

El presupuesto de un tick a 20 Hz es 50 ms.

Lo que dicen:

- **Repartir funciona.** 2000 jugadores en 8 sistemas van sobrados, y los
  saltos entre shards (cientos en la prueba) no dieron errores.
- **El límite es la batalla concentrada, no el número total de jugadores.**
  Con 1000 jugadores a menos de 3000 u entre sí, el tick pasa de 50 ms en
  los picos. El coste crece con jugadores × naves a la vista, porque cada
  cliente recibe su propio snapshot.
- **El ancho de banda será el mayor coste.** A 7 KB/s por jugador, 5000
  jugadores son unos 35 MB/s, alrededor de 90 TB al mes. Hay que reducirlo
  antes de pensar en producción.

## Siguiente paso, por orden de impacto

1. **Codificar cada celda de la rejilla una sola vez por envío** y que los
   snapshots de los clientes copien bloques ya hechos. Es la mejora más
   grande para batallas concentradas.
2. **Deltas**: no reenviar las naves que no han cambiado, y posiciones
   relativas en menos bytes.
3. **Excepción de 5.4**: quien te tiene fijado o te ha disparado va siempre
   a ritmo completo.
4. **Estado de la nave en el salto** (Supabase o Redis): ahora no viaja
   nada entre shards.
5. Predicción local de la propia nave en el visor, como en el juego.
