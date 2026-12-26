import { createServer } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";
import { mergeBot, blockBot } from "./arcade-bots.mjs";
const build = process.argv.includes("--generate");
const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
});
try {
  const load = (n) => vite.ssrLoadModule("/src/" + n + ".ts");
  const { layout, snap, trace } = await load("gestures");
  const { generate, stageGame } = await load("stages");
  const {
    near,
    range,
    mine,
    move,
    pour,
    sorted,
    beam,
    connected,
    rot,
    lights,
  } = await load("engine");
  const { hint, peers } = await load("variants");
  const { queensSolutions, queenConflicts, tangoSolve, tangoValid } =
    await load("logic-games");
  const { readDisk } = await load("exchange");
  const cycle = range(16)
    .reverse()
    .flatMap((y) => range(15).map((x) => 16 * y + (y % 2 ? 1 + x : 15 - x)))
    .concat(range(16).map((y) => 16 * y));
  const codes = range(10000)
    .map((i) => String(i).padStart(4, "0"))
    .filter((s) => new Set(s).size === 4);
  function feedback(a, b) {
    let v = 0;
    for (let i = 0; i < 4; i++)
      v += a[i] === b[i] ? 10 : b.includes(a[i]) ? 1 : 0;
    return v;
  }
  const guesses = new Map();
  function solve(g, path) {
    const { a, n, id } = g,
      indices = range(a.length);
    switch (id) {
      case 0:
        while (a.includes(0)) {
          let [i] = hint(g);
          if (i < 0 || a[i]) return false;
          a[i] = g.ans[i];
        }
        return indices.every(
          (i) => !peers(n, i, false).some((j) => a[i] === a[j]),
        );
      case 1:
        return (
          !g.path[0].includes(g.ice) &&
          g.path.every(([i, j]) => pour(a, i, j)) &&
          sorted(a)
        );
      case 2: {
        const t = layout(g);
        for (const i of indices) {
          while (t[i].r) t[i].r = (t[i].r + 1) % 4;
          t[i].x = 1 + (i % n) + (i ? 0.1 : 0);
          t[i].y = 1 + Math.floor(i / n);
          if (i && !snap(t, i, n)) return false;
        }
        return t.every((b) => b.group === t[0].group);
      }
      case 3:
        mine(g, Math.floor(n / 2) * (n + 1));
        for (let i of indices) if (g.field[i] >= 0) mine(g, i);
        return g.status === 1;
      case 4:
        for (let i of indices)
          if (!g.open.includes(i)) {
            const j = a.indexOf(a[i], i + 1);
            if (j < 0) return false;
            g.open.push(i, j);
          }
        return g.open.length === a.length;
      case 5:
        for (let i of indices) {
          for (let j = 0; j < 4 && a[i] !== g.ans[i]; j++) a[i] = rot(a[i]);
        }
        return connected(a, n).length === a.length;
      case 6:
        for (const i of path) {
          const j = a.indexOf(a.length - 1);
          if (!near(j, n).includes(i)) return false;
          [a[i], a[j]] = [a[j], a[i]];
        }
        return indices.every((i) => a[i] === i);
      case 7:
        return mergeBot(g, move);
      case 8:
        for (let i = 0; i < 4096 && !g.status; i++) {
          const d = near(a[0], n).indexOf(
            cycle[(cycle.indexOf(a[0]) + 1) % 256],
          );
          if (d < 0 || (d + 2) % 4 === g.dir) return false;
          move(g, d);
        }
        return g.status === 1;
      case 9:
        return blockBot(g, move);
      case 10: {
        let options = codes,
          key = "";
        for (let i = 0; i < 10; i++) {
          let guess = options[0],
            result = feedback(guess, g.ans);
          if (result === 40) return true;
          key += result + "/";
          if (!guesses.has(key))
            guesses.set(
              key,
              options.filter((v) => feedback(guess, v) === result),
            );
          options = guesses.get(key);
        }
        return false;
      }
      case 11:
        for (let i of indices) {
          if (a[i] !== g.ans[i]) {
            if (!a[i]) return false;
            a[i] = 3 - a[i];
          }
        }
        return beam(g).at(-1) === a.length - 1;
      case 12:
        for (let d of path) {
          move(g, d);
          if (g.status) return g.status === 1;
        }
        return false;
      case 13:
        return (
          path.every((i, j) => trace(g, i, j % n === 0)) &&
          g.status === 1 &&
          new Set(path).size === a.length &&
          path.every(
            (k, j) =>
              (j % n === 0 || near(k, n).includes(path[j - 1])) &&
              a[k] ===
                (j % n === 0 || j % n === n - 1 ? Math.floor(j / n) + 1 : 0),
          )
        );
      case 14:
        for (let i of path) lights(a, i, n);
        return !a.some(Boolean);
      case 15: {
        const solutions = tangoSolve(a, g.edges, 2);
        return solutions.length === 1 && tangoValid(solutions[0], g.edges);
      }
      case 16: {
        const solutions = queensSolutions(n, g.regions, 2);
        if (solutions.length !== 1) return false;
        solutions[0].forEach((col, row) => (a[row * n + col] = 2));
        if (a.filter((v) => v === 2).length !== n) return false;
        return !queenConflicts(a, g.regions, n).size;
      }
    }
  }
  const seeds = [],
    previous = JSON.parse(fs.readFileSync("src/seeds.json", "utf8"));
  for (let id = 0; id < 17; id++) {
    const seen = new Set(),
      row = [];
    let counter = 0;
    for (let stage = 1; stage <= 1000; stage++) {
      for (let attempt = 0; ; attempt++) {
        assert(attempt < 500, "no candidate " + id + " " + stage);
        const seed =
            attempt === 0
              ? previous[id][stage - 1]
              : Math.imul(++counter + id * 100000, 2654435761) >>> 0,
          path = [];
        const g = build
          ? generate(id, stage, seed, path)
          : stageGame(id, stage, path);
        assert.equal(g.l, Math.min(4, Math.floor(stage / 200)));
        readDisk({
          version: 1,
          format: "darknet-disk",
          author: "test",
          picture: "",
          game: id,
          save: g,
        });
        const key = JSON.stringify(
          id === 10
            ? g.ans
            : id === 15
              ? [g.fixed, g.edges]
              : id === 16
                ? g.regions
                : id === 12
                  ? [g.a, g.goals, g.pos]
                  : [g.a, g.turns, g.stream, g.food, g.shape],
        );
        if (seen.has(key) || !solve(g, path)) {
          if (build) continue;
          throw Error("failed " + id + " / " + stage);
        }
        seen.add(key);
        row.push(seed);
        break;
      }
    }
    seeds.push(row);
    console.log("Module", id, seen.size, "passed", counter, "candidates");
  }
  console.log("17000 stages passed");
  if (build) fs.writeFileSync("src/seeds.json", JSON.stringify(seeds));
} finally {
  await vite.close();
}
