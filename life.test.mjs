import assert from "node:assert/strict";
import { transact, newWorld } from "./src/factions.mjs";
let world = newWorld(),
  now = Date.now();
const config = {
  stations: [
    {
      id: "fm",
      name: "FM",
      tracks: ["one", "two", "three"].map((id) => ({ id, ms: 60000 })),
    },
  ],
};
function turn(id, op, args = {}) {
  const next = structuredClone(world);
  const result = transact(
    next,
    {
      login: "player" + id,
      token: String(id).repeat(36),
      team: id - 1,
      stats: Array(17).fill({ wins: 0, score: 0, best: 0 }),
      action: op
        ? {
            type: "life",
            revision: world.members[id - 1].home.revision,
            op,
            ...args,
          }
        : undefined,
    },
    config,
    now,
  );
  world = next;
  return result;
}
for (const i of [1, 2, 3]) turn(i);
const item = turn(1, "buy", { kind: 1 }).home.items.at(-1),
  id = item.id;
assert.throws(() => turn(1, "buy", { kind: 1, revision: 0 }));
turn(1, "place", { id, pos: 0 });
assert.throws(() => turn(1, "gift", { id, target: 2 }));
turn(1, "place", { id, pos: null });
turn(1, "gift", { id, target: 2 });
assert.throws(() => turn(1, "gift", { id, target: 3 }));
turn(2, "sell", { id, price: 25 });
turn(1, "take", { id, price: 25 });
assert.throws(() => turn(3, "take", { id, price: 25 }));
turn(1, "sell", { id, price: 30, auction: true });
turn(3, "take", { id, price: 30 });
turn(2, "take", { id, price: 31 });
assert.equal(turn(3).home.coins, 150);
now += 600001;
assert.ok(turn(2).home.items.some((x) => x.id === id));
assert.equal(turn(1).home.coins, 126);
assert.equal(turn(1).prices.length, 2);
assert.equal(
  world.members.reduce((n, x) => n + x.home.coins, 0),
  420,
);
const current = turn(1).radio[0].track;
const [vote, order] = ["one", "two", "three"].filter((x) => x !== current);
turn(1, "vote", { station: "fm", id: vote });
turn(2, "queue", { station: "fm", id: order });
assert.throws(() => turn(3, "queue", { station: "fm", id: order }));
now += 60000;
assert.equal(turn(1).radio[0].track, order);
assert.equal(turn(3).radio[0].track, order);
console.log(
  "Transfers, auctions, replay prevention, balances and radio schedule passed",
);
