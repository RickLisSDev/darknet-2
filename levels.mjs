import { game, pour, sorted } from "./src/engine.ts";
import { writeFileSync } from "node:fs";
const seen = new Set(),
  levels = [];
while (levels.length < 1000) {
  const { a, path } = game(1, Math.floor(levels.length / 200));
  const key = JSON.stringify(a);
  if (seen.has(key) || path.length < 5) continue;
  let copy = structuredClone(a);
  for (const [i, j] of path) if (!pour(copy, i, j)) throw Error(key);
  if (!sorted(copy)) throw Error(key);
  seen.add(key);
  levels.push({ a, path });
}
writeFileSync("src/levels.json", JSON.stringify(levels));
console.log(levels.length);
