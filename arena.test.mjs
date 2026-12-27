import assert from "node:assert/strict";
import { transact, newWorld } from "./src/factions.mjs";
let w = newWorld(),
  now = Date.UTC(2026, 1, 1, 0, 20);
function turn(i, action) {
  const next = structuredClone(w);
  const d = transact(
    next,
    {
      token: String(i).repeat(36),
      team: i - 1,
      login: "user" + i,
      stats: Array(17).fill({ wins: 0, best: 0, score: 0 }),
      action,
    },
    {},
    now,
  );
  w = next;
  return d;
}
for (const i of [1, 2, 3]) turn(i);
const channel = turn(1, { type: "group", ids: [2], title: "test" }).groups[0]
  .channel;
const uid = turn(1, { type: "send", text: "hi", channel }).messages[0].uid;
turn(2, { type: "chat", op: "pin", channel, uid });
turn(1, { type: "chat", op: "react", emoji: "⚡", channel, uid });
assert.equal(turn(2).messages[0].reactions[1], "⚡");
assert.equal(turn(3).messages.length, 0);
assert.throws(() => turn(3, { type: "chat", op: "pin", channel, uid }));
const act = (i, op, extra = {}) =>
  turn(i, { type: "arena", op, id: w.rooms[0]?.id, ...extra });
for (const mode of ["duel", "tiles", "mine"]) {
  act(1, "invite", { mode, id: 2, bet: mode === "duel" ? 10 : 0 });
  const r = act(2, "accept").rooms[0];
  now += 3500;
  assert.throws(() => act(3, "move", { i: 0 }));
  if (mode === "duel") {
    assert.deepEqual(r.boards[0], r.boards[1]);
    for (let mask = 0; mask < 65536; mask++) {
      const b = r.boards[0].slice(),
        moves = [];
      for (let i = 0; i < 16; i++)
        if (mask & (1 << i)) {
          moves.push(i);
          for (let j = 0; j < 16; j++)
            if (
              Math.abs((i % 4) - (j % 4)) + Math.abs((i >> 2) - (j >> 2)) <=
              1
            )
              b[j] ^= 1;
        }
      if (!b.some(Boolean)) {
        for (const i of moves) act(1, "move", { i });
        break;
      }
    }
    assert.equal(w.rooms[0].winner, 1);
    assert.equal(w.members[0].chips, 110);
    assert.equal(w.members[1].rating, 984);
  } else if (mode === "tiles") {
    for (let i = 0; i < 16; i++) {
      const j = w.rooms[0].board.indexOf(i);
      if (i !== j) act((i % 2) + 1, "move", { i, j, rev: w.rooms[0].rev });
    }
  } else {
    act(1, "move", { i: 0 });
    assert.ok(!turn(3).rooms[0].mines);
    for (let i = 0; i < 36; i++)
      if (!w.rooms[0].mines.includes(i) && w.rooms[0].board[i] === -1)
        act((i % 2) + 1, "move", { i });
  }
  assert.ok(w.rooms[0].end);
}
assert.equal(w.members[0].chips, 130);
act(1, "invite", { mode: "duel", id: 2, bet: 25 });
act(2, "accept");
now += 310000;
assert.equal(turn(2).members[0].chips, 130);
console.log(
  "Group privacy, duel, Elo, spectator permissions, coop mines and tiles, stake refunds passed",
);
