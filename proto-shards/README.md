# Prototipo de shards (v0.3.0)

Servidor de prueba para ver cómo escala SpaceMMO cuando el universo se
reparte entre varios procesos. **No toca el juego**: vive aparte en
`proto-shards/` y no lo despliega ningún workflow de GitHub. En Render hay
dos servicios (`spacemmo-shard-0` y `spacemmo-shard-1`) que se despliegan
solos desde la rama `proto-shards`.

## Qué hace

- **Un proceso por shard.** El sistema N pertenece al shard
  `N % número_de_shards`. Todos los shards conocen la misma lista de URLs
  (`SHARDS`), así que cualquiera responde dónde vive un sistema
  (`/route?system=N`) sin Redis ni base de datos.
- **Salto entre sistemas con estado.** El cliente pide saltar y el shard le
  devuelve la URL del shard dueño del destino y un **token firmado** con el
  estado de la nave (nombre, estructura, escudo, carga, saltos y velocidad).
  El shard de destino comprueba la firma (HMAC con un secreto que solo
  tienen los shards), que el token es para ese sistema, que no tiene más de
  30 s y que no se ha usado antes. La nave aparece junto a la puerta del
  sistema del que viene y conserva la inercia.
- **Un sistema = una sala**, como el `ChunkRoom` del juego, con lo que ya
  estaba decidido en el documento de diseño:
  - simulación fija a 20 Hz separada del envío de red (5.4, paso 1);
  - ritmo de envío según ocupación, con anillo lejano más lento, y radio de
    replicación siempre de 3000 u (tabla de 5.4 y 8.4.7);
  - sala vacía = sala dormida, y se destruye a los 3 minutos (5.3);
  - física con inercia del crucero Warden.
- **Envío por celdas (v0.2).** El mapa se divide en celdas de 500 u. En
  cada envío, cada celda se codifica **una sola vez** y el snapshot de cada
  cliente copia los bloques de las celdas que ve. Solo las celdas que cortan
  el borde de su radio (o del anillo lejano) se filtran nave a nave.
- **Deltas (v0.2).** Solo viajan las naves que han cambiado desde el envío
  anterior, más cada nave una vez por segundo aunque esté quieta
  (fotograma clave). Las naves que se van o saltan llegan en una lista de
  bajas.
- **Velocidad en el snapshot y estima por rumbo (v0.3).** Cada nave viaja
  con su velocidad y el cliente la mueve solo con ella. El servidor solo la
  reenvía cuando la nave real se aparta de esa estima más de 3 u, cambia de
  velocidad más de 4 u/s o gira más de 2 pasos (unos 3°), más el
  fotograma clave de cada segundo. Cuando llega un estado nuevo, el salto
  entre lo que se veía y lo nuevo se reparte en ~120 ms.
- **Mitad de ritmo de envío (v0.3).** Gracias a lo anterior, la tabla de
  5.4 va a la mitad: 8/8, 6/3, 5/2 y 4/2 Hz (cercano/lejano) según
  ocupación. Ajustable con `RATE_SCALE`.
- **8 bytes por nave** (9 en el fotograma clave, que lleva tipo y facción):
  id, posición relativa a la celda en 12+12 bits, rumbo y velocidad en
  pasos de 2 u/s. Formato en `public/protocol.js`.
- **Predicción local de tu nave** (5.8 del diseño): el visor simula tu
  nave con la misma física y el mismo paso que el servidor. Cada snapshot
  trae el estado exacto de tu nave y la última orden procesada; la
  predicción se corrige hacia ese estado (adelantado medio ping) poco a
  poco, repartido entre fotogramas. Las demás naves se interpolan con un
  retraso estable de dos intervalos medios entre muestras.
- **Visor en Pixi.js** servido por el propio shard: tocar el espacio para
  volar, botón *Saltar*, zoom, y botones para añadir o quitar bots. Arriba
  muestra fps, ping, KB/s recibidos, el piloto (nombre, saltos, estructura y
  escudo), naves a la vista, tick del servidor y ritmo de envío.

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
Con `PARKED=0.6` delante, el 60 % de los bots se queda quieto.

## Variables de entorno de un shard

| Variable | Qué es |
|---|---|
| `PORT` | Puerto (Render lo pone solo) |
| `SHARD_ID` | Índice de este shard en `SHARDS` (0, 1, …) |
| `SHARDS` | URLs públicas de todos los shards, separadas por comas, en el mismo orden en todos |
| `HANDOFF_SECRET` | Secreto para firmar los tokens de salto. **El mismo en todos los shards.** Sin él se usa uno de pruebas |
| `SEED_BOTS` | Bots al arrancar, p. ej. `0:500,1:300` |
| `PARKED` | Fracción de bots que se quedan quietos (0 a 1) |
| `RATE_SCALE` | Multiplica la tabla de ritmos de envío (0,1 a 1) |
| `DR_POS`, `DR_VEL`, `DR_ROT` | Umbrales de la estima por rumbo (3 u, 4 u/s, 2 pasos) |
| `ALLOW_BOTS` | `0` para que los clientes no puedan añadir bots |

En Render, cada shard es un servicio web aparte (`node shard.js` dentro de
`proto-shards`) con su propia URL. Así el cliente se conecta directo al
shard de su sistema y el balanceador de Render, que reparte al azar, no
puede mandarlo a otro.

## Medidas (8-dic-2026)

Máquina de pruebas con 2 núcleos, con los dos shards **y** el generador de
carga en la misma máquina. Render no tiene la misma CPU: son cifras para
comparar versiones, no un techo definitivo. El presupuesto de un tick a
20 Hz es 50 ms.

| Escenario | v0.1 tick (máx) | v0.2 tick (máx) | v0.1 por jugador | v0.2 por jugador |
|---|---|---|---|---|
| 500 jugadores en una batalla, todos moviéndose | 6,5 ms (20) | 2,5 ms (7) | 18,5 KB/s | 15,5 KB/s |
| 1000 jugadores en una batalla, todos moviéndose | 17 ms (52) | **6 ms (22)** | 36 KB/s | 30 KB/s |
| 300 jugadores + 3000 bots, 60 % quietos | 2,4–3,2 ms (11) | 1,1 ms (4) | 21 KB/s | **12,5 KB/s** |
| 2000 jugadores en 8 sistemas, con saltos | 1,5–2 ms | — | 6–8 KB/s | 6 KB/s |

### v0.3: velocidad y mitad de ritmo

| Escenario | v0.2 por jugador | v0.3 a ritmo completo | v0.3 a mitad de ritmo (por defecto) |
|---|---|---|---|
| 1000 jugadores en una batalla | 30 KB/s | 35 KB/s | **22 KB/s** (tick 4–5 ms) |
| 300 jugadores + 3000 bots, 60 % quietos | 12,5 KB/s | 12,6 KB/s | **10 KB/s** |
| 2000 jugadores en 8 sistemas, con saltos | 6 KB/s | 6,8 KB/s | **4,5 KB/s** |

Suavidad de las demás naves en el visor, con 150 jugadores en el sistema
(cambio de velocidad en pantalla entre fotogramas; menos es más suave):

| Versión | Ritmo | Tirón medio | Tirón p95 | Recibido |
|---|---|---|---|---|
| v0.2 | 8/3 Hz | 15,5 u/s | 96 u/s | 11,6 KB/s |
| v0.3 | 4/2 Hz | **7,2 u/s** | **33 u/s** | 8,6 KB/s |

- A ritmo completo, enviar la velocidad **no ahorra**: los clientes de la
  prueba cambian de rumbo cada 2 s y cada nave pesa 8 bytes en vez de 6.
  Las naves que vuelan rectas sí dejan de enviarse, pero en la prueba casi
  ninguna vuela recta mucho rato.
- Lo que gana es **poder bajar el ritmo a la mitad sin que se note**: la
  estima por rumbo cubre el hueco entre envíos y el resultado se ve más
  suave que antes con el doble de envíos.
- Con la nueva tabla, 5000 jugadores repartidos serían unos 22 MB/s,
  alrededor de 57 TB al mes (antes, unos 78).

Saltos con estado: 286 de 286 conservaron el estado en la prueba de 2000
jugadores. Un token reutilizado, manipulado o presentado en otro sistema se
rechaza y el jugador entra con una nave nueva.

Lo que dicen:

- **Las batallas grandes caben.** Con 1000 jugadores a la vista unos de
  otros, el tick medio baja a un tercio y los picos se quedan en 22 ms, por
  debajo de los 50 ms. Lo que queda es sobre todo el coste de enviar un
  mensaje por cliente, que no se puede compartir.
- **Los deltas ayudan donde hay naves quietas, no en plena batalla.** En
  una batalla todo se mueve, así que solo se ahorran los bytes por nave
  (-18 %). Con un 60 % de naves paradas, el ancho de banda baja un 40 %.
- **El ancho de banda sigue siendo el mayor coste.** A 6 KB/s por jugador,
  5000 jugadores son unos 30 MB/s, alrededor de 78 TB al mes. La siguiente
  palanca grande es bajar el ritmo de envío con velocidad incluida para que
  el cliente extrapole, o comprimir.

## Siguiente paso, por orden de impacto

1. **Excepción de 5.4**: quien te tiene fijado o te ha disparado va siempre
   a ritmo completo.
2. **Guardado duradero** en Supabase (7.1): el token solo cubre el salto,
   no un reinicio del servidor.
