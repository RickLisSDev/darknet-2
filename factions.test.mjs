import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
const server = spawn(process.execPath, ["faction-server.mjs"], {
  env: {
    ...process.env,
    DARKNET_TEST: "1",
    FACTION_HOST: "127.0.0.1",
    FACTION_DB: ":memory:",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Server failed");
    }),
  ]);
  function player(login, team) {
    const token = randomUUID();
    return async (wins, action) => {
      const stats = Array.from({ length: 17 }, (_, i) => ({
        wins: i ? 0 : wins,
        score: 0,
        best: i ? 0 : 10,
      }));
      const res = await fetch("http://127.0.0.1:14782/factions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, token, team, stats, action }),
      });
      return res.json();
    };
  }
  const a = player("one", 0),
    b = player("two", 0),
    c = player("three", 1),
    d = player("four", 2);
  await a(5);
  await b(2);
  const buy = { type: "buy", index: 0, rank: 0 };
  const purchases = await Promise.all([a(5, buy), b(2, buy)]);
  assert.equal(purchases.filter((v) => v.error).length, 1);
  assert.equal((await a(5)).teams[0].fund, 20);
  const balance = await b(3);
  assert.equal(balance.teams[0].fund, balance.event?.kind === 0 ? 45 : 35);
  for (const channel of ["global", "team0", "pair01"])
    await a(5, { type: "send", text: channel, channel });
  assert.equal((await b(3)).messages.length, 3);
  assert.equal((await c(1)).messages.length, 2);
  assert.equal((await d(1)).messages.length, 1);
  assert.ok((await c(1, { type: "send", channel: "team0", text: "x" })).error);
  assert.ok((await a(5)).members.every((m) => !m.token));
  await a(5, { type: "dm", id: 3, text: "secret" });
  assert.equal((await c(1)).messages.at(-1).text, "secret");
  assert.equal((await b(3)).messages.length, 3);
  const vault = async (body) =>
    (
      await fetch("http://127.0.0.1:14782/factions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "a".repeat(64), ...body }),
      })
    ).json();
  assert.equal((await vault({ vault: "write", data: "copy", rev: 0 })).rev, 1);
  assert.ok((await vault({ vault: "write", data: "overwrite", rev: 0 })).error);
  assert.deepEqual(await vault({ vault: "read" }), { rev: 1, data: "copy" });
  console.log(
    "Shared upgrades, duplicate sync, concurrent purchases and channel visibility passed",
  );
} finally {
  server.kill();
}
