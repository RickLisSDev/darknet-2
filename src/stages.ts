import { queensSolutions, tangoSolve } from "./logic-games";
import { range, rnd, near, seeded } from "./engine";
import { newRound } from "./variants";
import seeds from "./seeds.json";

// Pull crates away from their targets. Reversing the walk yields legal pushes.
function warehouse(g: any, proof: number[]) {
  const n = 7,
    cells = range(49),
    inside = cells.filter((i) => i > 7 && i < 41 && i % 7 && i % 7 !== 6);
  for (;;) {
    const a = cells.map((i) => (inside.includes(i) ? " " : "#")) as string[],
      goals: number[] = [];
    const empty = () => {
      const v = inside.filter((i) => a[i] === " ");
      return v[rnd(v.length)];
    };
    for (let i = 0; i < g.l + 1; i++) a[empty()] = "#";
    for (let i = 0; i < 2 + Math.floor(g.l / 2); i++) {
      const j = empty();
      goals.push(j);
      a[j] = "$";
    }
    let pos = empty(),
      last = -1;
    const path: number[] = [];
    for (let k = 0; k < 60 + g.l * 24; k++) {
      const adj = near(pos, n),
        options = range(4).filter((d) => a[adj[d]] === " " && d !== last);
      if (!options.length) {
        last = -1;
        continue;
      }
      const d = options[rnd(options.length)],
        back = (d + 2) % 4;
      if (a[adj[back]] === "$" && rnd(4)) {
        a[adj[back]] = " ";
        a[pos] = "$";
      }
      pos = adj[d];
      last = back;
      path.unshift(back);
    }
    if (goals.some((i) => a[i] === "$")) continue;
    Object.assign(g, { a, n, goals, pos });
    proof.push(...path);
    return;
  }
}
export function generate(
  id: number,
  stage: number,
  seed: number,
  proof: number[] = [],
) {
  return seeded(seed, () => {
    const l = Math.min(4, Math.floor(stage / 200));
    const g = newRound(
      id,
      l,
      {
        level: stage,
        mode: 0,
        n: 9,
        size: Math.min(9, Math.floor(stage / 100)),
        scene: (stage - 1) % 3,
        rotate: stage >= 400,
      },
      "",
      proof,
    );
    g.stage = stage;
    g.l = l;
    if ([3, 7, 8, 9].includes(id)) g.stream = rnd(4294967296);
    if (id === 7) {
      // Endgame challenges. Later chapters start with fewer high tiles.
      g.a = [1024, 512, 256, l < 4 ? 128 : 0, ...Array(12).fill(0)];
      for (let i = 0; i < 4; i++) {
        const blank = range(16).filter((j) => !g.a[j]);
        g.a[blank[rnd(blank.length)]] = 2 ** (1 + rnd(5 - l));
      }
    }
    if (id === 8) g.food = range(256).filter((i) => !g.a.includes(i))[rnd(253)];
    if (id === 9)
      for (let y = 17; y >= 16 - l; y--) {
        const hole = rnd(10);
        for (let x = 0; x < 10; x++)
          if (x !== hole && rnd(4)) g.a[y * 10 + x] = rnd(6) + 1;
      }
    if (id === 12) warehouse(g, proof);
    if (id === 1) {
      g.hidden = l >= 2;
      if (l < 3) g.ice = -1;
    }
    if (id === 15 && l < 4) {
      const answer = tangoSolve(g.a, g.edges, 1)[0],
        candidates = range(36).filter((i) => !g.fixed[i]);
      for (let j = 0; j < (4 - l) * 4 && candidates.length; j++) {
        const i = candidates.splice(rnd(candidates.length), 1)[0];
        g.fixed[i] = g.a[i] = answer[i];
      }
    }
    if (id === 16 && l < 4) {
      const answer = queensSolutions(g.n, g.regions, 1)[0],
        rows = range(g.n);
      g.fixed = Array(g.a.length).fill(0);
      for (let j = 0; j < 4 - l; j++) {
        const r = rows.splice(rnd(rows.length), 1)[0],
          i = r * g.n + answer[r];
        g.fixed[i] = g.a[i] = 2;
      }
    }
    return g;
  });
}
export function stageGame(id: number, stage: number, proof?: number[]) {
  if (!Number.isInteger(stage) || stage < 1 || stage > 1000)
    throw Error("Некорректный уровень");
  return generate(id, stage, (seeds as number[][])[id][stage - 1], proof);
}
