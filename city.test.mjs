import assert from "node:assert/strict";
import { transact, newWorld } from "./src/factions.mjs";
const world = newWorld(),
  start = Date.UTC(2026, 0, 5, 0, 20);
function play(n, hour = 0, action = { type: "win", game: 0, clean: true }) {
  return transact(
    world,
    {
      login: "player",
      token: "f".repeat(36),
      team: 0,
      stats: Array.from({ length: 17 }, (_, i) => ({
        wins: i ? 0 : n,
        best: 0,
        score: 0,
      })),
      action,
    },
    {},
    start + hour * 3600000,
  );
}
play(10, 0, { type: "district", index: 3 });
assert.equal(play(11).city.owners[3], 0);
play(12);
const result = play(13);
assert.equal(result.rewards, 130);
assert.equal(play(13).rewards, 130);
assert.equal(play(13, 2).teams[0].fund, 138);
assert.equal(play(13, 24).tasks[0].count, 0);
const next = play(13, 168);
assert.equal(next.city.winner, 0);
assert.equal(next.city.owners[3], -1);
assert.equal(next.teams[0].fund, 134 + 2 * 168 + 250);
console.log("Weekly payout, reset, passive income and contracts passed");

const later=168.25
play(14,later)
const bought=play(14,later,{type:"build",rank:0})
const funds=bought.teams[0].fund
assert.equal(bought.city.buildings[3][0],1)
world.city.event.kind=0
assert.equal(play(15,later).teams[0].fund,funds+26)
world.city.event.kind=2
world.city.event.zone=3
const points=world.city.points[3][0]
assert.equal(play(16,later).city.points[3][0],points+2)
console.log("Construction, territory bonus and special event multipliers passed")
