import assert from "node:assert/strict";
import {
  game,
  solve,
  sorted,
  pour,
  connected,
  beam,
  mine,
  move,
} from "./src/engine.ts";
for (let l = 0; l < 5; l++)
  for (let k = 0; k < 20; k++) {
    const all = Array.from({ length: 15 }, (_, i) => game(i, l));
    assert.equal(solve(all[0].a), 1);
    const { a, path } = all[1];
    assert(!sorted(a));
    for (const [i, j] of path) assert(pour(a, i, j));
    assert(sorted(a));
    const g = all[5];
    assert.equal(connected(g.ans, g.n).length, g.n * g.n);
    assert(beam({ ...all[11], a: all[11].ans }).includes(all[11].a.length - 1));
    mine(all[3], 12);
    assert.equal(all[3].field[12], 0);
    const b = all[7];
    b.a = [2, 2, 2, 2, ...Array(12).fill(0)];
    move(b, 3);
    assert.equal(b.score, 8);
  }
console.log("100 rounds passed");
