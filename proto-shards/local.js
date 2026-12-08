"use strict";
// Arranca varios shards en local, cada uno en su propio proceso.
// Uso: node local.js [número_de_shards=2] [SEED_BOTS="0:500"]
const { spawn } = require("child_process");
const path = require("path");

const n = Math.max(1, +process.argv[2] || 2);
const seed = process.argv[3] || "";
const base = 3001;
const shards = Array.from({ length: n }, (_, i) => `http://localhost:${base + i}`).join(",");

const children = [];
for (let i = 0; i < n; i++) {
  const child = spawn(process.execPath, [path.join(__dirname, "shard.js")], {
    env: { ...process.env, PORT: String(base + i), SHARD_ID: String(i), SHARDS: shards, SEED_BOTS: seed },
    stdio: "inherit",
  });
  children.push(child);
}
const stop = () => { for (const c of children) c.kill(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
