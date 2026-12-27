import { DatabaseSync } from "node:sqlite";
import { spawn } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  copyFileSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const root = mkdtempSync("src-tauri/target/release-qa-"),
  url = "http://127.0.0.1:14782",
  admin = "http://127.0.0.1:14783";
let server,
  dbName = "test.sqlite";
async function restart() {
  if (server) {
    const end = once(server, "exit");
    server.kill();
    await end;
  }
  server = spawn(
    process.execPath,
    [resolve(process.argv[2] || "faction-server.mjs"), "127.0.0.1"],
    {
      cwd: root,
      env: { ...process.env, DARKNET_TEST: "1", FACTION_DB: dbName },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Server failed");
    }),
  ]);
}
const players = Array.from({ length: 100 }, (_, i) => ({
  login: i < 2 ? "same" : "qa" + i,
  token: randomUUID(),
  team: i < 3 ? 0 : i % 3,
  stats: Array.from({ length: 17 }, (_, j) => ({
    wins: j ? 0 : 6,
    score: 0,
    best: j ? 0 : 10,
  })),
}));
async function send(i, action, brief = false, allow = false) {
  const r = await fetch(url + "/factions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...players[i], action, brief }),
    signal: AbortSignal.timeout(5000),
  });
  const d = await r.json();
  if (!allow) assert.ok(r.ok && !d.error, d.error);
  return d;
}
const life = (revision, op, extra) => ({
  type: "life",
  revision,
  op,
  ...extra,
});
const sql = (s) => {
  const db = new DatabaseSync(resolve(root, dbName));
  try {
    db.exec(s);
  } finally {
    db.close();
  }
};
try {
  writeFileSync(root + "/DARKNET-2.9.9.exe", "MZ QA only");
  await restart();
  const p = await send(0),
    b = await send(1),
    c = await send(2);
  assert.notEqual(p.me, b.me);
  const buys = await Promise.all(
    [0, 1, 2].map((i) =>
      send(i, { type: "buy", index: 0, rank: 0 }, false, true),
    ),
  );
  assert.equal(buys.filter((d) => !d.error).length, 1);
  assert.equal((await send(0)).teams[0].fund, 130);
  const id = p.home.items[0].id;
  await send(0, life(0, "place", { id, pos: null }));
  await send(0, life(1, "sell", { id, price: 20 }));
  const sales = await Promise.all(
    [1, 2].map((i) => send(i, life(0, "take", { id, price: 20 }), false, true)),
  );
  assert.equal(sales.filter((d) => !d.error).length, 1);
  const other = p.home.items[1].id;
  await send(0, life(2, "place", { id: other, pos: null }));
  await send(0, life(3, "sell", { id: other, price: 40, auction: true }));
  const revision = (await send(1)).home.revision;
  await send(1, life(revision, "take", { id: other, price: 40 }));
  const match = await send(1, {
    type: "arena",
    op: "invite",
    id: c.me,
    bet: 10,
    mode: "duel",
  });
  await send(2, { type: "arena", op: "accept", id: match.rooms[0].id });
  const adminPage = await (await fetch(admin)).text();
  const token = adminPage.match(/[a-f0-9]{8}-[a-f0-9-]{27}/)?.[0];
  assert.ok(token);
  const snap = await fetch(admin + "/api", {
    method: "POST",
    headers: { "X-Admin": token },
    body: JSON.stringify({ backup: true }),
  });
  assert.ok(snap.ok);
  const hash = (await snap.json()).release.hash;
  assert.equal(hash.length, 64);
  assert.equal(await (await fetch(url + "/release")).text(), "MZ QA only");
  await restart();
  const check = await send(0);
  assert.equal(check.home.coins, 260);
  assert.equal(check.market[0].bidder, b.me);
  assert.equal(check.rooms[0].id, match.rooms[0].id);
  assert.equal((await send(1)).members[1].chips, 90);
  sql(
    "CREATE TRIGGER refused BEFORE INSERT ON world BEGIN SELECT RAISE(ABORT,'test write refused'); END",
  );
  assert.ok((await send(0, life(4, "buy", { kind: 0 }), false, true)).error);
  sql("DROP TRIGGER refused");
  assert.equal((await send(0)).home.coins, 260);
  await send(0, life(4, "buy", { kind: 0 }));
  assert.ok((await send(0, life(4, "buy", { kind: 0 }), false, true)).error);
  assert.equal((await send(0)).home.coins, 210);
  const snapshot = readdirSync(root + "/backups")[0];
  copyFileSync(root + "/backups/" + snapshot, root + "/restored.sqlite");
  dbName = "restored.sqlite";
  await restart();
  assert.equal((await send(0)).home.coins, 260);
  console.log(
    "Restart, duplicate logins, simultaneous purchases, stake, auction, failed write rollback, backup restore, update OK",
  );
  for (const n of [2, 5, 10, 25, 50, 100]) {
    const active = Array.from({ length: n }, (_, i) => i);
    await Promise.all(active.map((i) => send(i, null, true)));
    const times = [];
    for (let j = 0; j < 3; j++)
      await Promise.all(
        active.map(async (i) => {
          const start = performance.now();
          const d = await send(
            i,
            j === 1 ? { type: "send", text: "hello", channel: "global" } : null,
            j === 0,
          );
          assert.ok(d.me);
          times.push(performance.now() - start);
        }),
      );
    times.sort((a, b) => a - b);
    console.log(
      n,
      "clients",
      times.length,
      "requests p50/p95/max ms",
      ...[0.5, 0.95, 1].map((x) =>
        Math.round(times[Math.ceil(times.length * x) - 1]),
      ),
    );
  }
} finally {
  if (server?.exitCode === null) server.kill();
}
