export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
let source = () => Math.random();
export const rnd = (n: number) => Math.floor(source() * n);
export function seeded<T>(seed: number, fn: () => T): T {
  const old = source;
  source = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  try {
    return fn();
  } finally {
    source = old;
  }
}
function draw(g: any, n: number) {
  if (g.stream === undefined) return rnd(n);
  g.stream = (Math.imul(g.stream, 1664525) + 1013904223) >>> 0;
  return Math.floor((g.stream * n) / 4294967296);
}
function mix<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const near = (i: number, n: number) =>
  [i - n, i % n === n - 1 ? -1 : i + 1, i + n, i % n ? i - 1 : -1].map((x) =>
    x >= 0 && x < n * n ? x : -1,
  );
export function solve(a: number[], max = 2): number {
  let pos = -1,
    best = 10,
    bits = 0;
  for (let i = 0; i < 81; i++)
    if (!a[i]) {
      let m = 1022;
      for (let k = 0; k < 9; k++)
        m &= ~(
          (1 << a[i - (i % 9) + k]) |
          (1 << a[(i % 9) + k * 9]) |
          (1 <<
            a[
              Math.floor(i / 27) * 27 +
                (i % 9) -
                (i % 3) +
                Math.floor(k / 3) * 9 +
                (k % 3)
            ])
        );
      let count = 0;
      for (let b = m; b; b &= b - 1) count++;
      if (!count) return 0;
      if (count < best) {
        best = count;
        pos = i;
        bits = m;
      }
    }
  if (pos < 0) return 1;
  let total = 0;
  for (let v = 1; v <= 9 && total < max; v++)
    if (bits & (1 << v)) {
      a[pos] = v;
      total += solve(a, max - total);
      a[pos] = 0;
    }
  return total;
}
export function pour(a: number[][], i: number, j: number) {
  let s = a[i],
    t = a[j],
    v = s.at(-1);
  if (i === j || !v || t.length === 4 || (t.length && v !== t.at(-1)))
    return false;
  while (s.at(-1) === v && t.length < 4) t.push(s.pop()!);
  return true;
}
export const sorted = (a: number[][]) =>
  a.every((t) => !t.length || (t.length === 4 && t.every((v) => v === t[0])));
function tubes(num: number) {
  let a = range(num)
      .map((i) => Array(4).fill(i + 1))
      .concat([[], []]),
    path: any[] = [];
  for (let k = 0; k < num * 9; k++) {
    let options: any[] = [];
    a.forEach((s, i) =>
      a.forEach((t, j) => {
        if (i === j || !s.length || t.length === 4 || t.at(-1) === s.at(-1))
          return;
        for (let l = 1; l <= Math.min(s.length, 4 - t.length); l++) {
          if (s.at(-l) !== s.at(-1)) break;
          if (l === s.length ? !t.length : s.at(-l - 1) !== s.at(-1)) continue;
          options.push([i, j, l]);
        }
      }),
    );
    if (!options.length) break;
    let [i, j, l] = options[rnd(options.length)];
    a[j].push(...a[i].splice(-l));
    path.unshift([j, i]);
  }
  if (sorted(a)) return tubes(num);
  return { a, path };
}
export const rot = (v: number) => ((v << 1) & 15) | (v >> 3);
export function connected(a: number[], n: number) {
  let live = new Set([Math.floor(a.length / 2)]);
  for (let i of live)
    near(i, n).forEach((j, d) => {
      if (a[i] & (1 << d) && a[j] & (1 << ((d + 2) % 4))) live.add(j);
    });
  return [...live];
}
export function lights(a: number[], i: number, n: number) {
  for (let j of [i, ...near(i, n)]) if (j >= 0) a[j] ^= 1;
}
export function beam(g: any) {
  let i = 0,
    d = 1,
    seen = new Set(),
    r = [];
  while (i >= 0 && !seen.has(i * 4 + d)) {
    seen.add(i * 4 + d);
    r.push(i);
    if (i === g.a.length - 1) break;
    if (g.a[i]) d ^= g.a[i] === 1 ? 1 : 3;
    i = near(i, g.n)[d];
  }
  return r;
}
export function paths(n: number, proof?: number[]) {
  // Split a randomized Hamiltonian walk into colored routes.
  let cells = range(n * n).map((i) =>
    Math.floor(i / n) % 2 ? i + n - 1 - 2 * (i % n) : i,
  );
  for (let k = 0; k < 120; k++) {
    let j = cells.indexOf(mix(near(cells[0], n))[0]);
    if (j > 1) cells.splice(0, j, ...cells.slice(0, j).reverse());
    cells.reverse();
  }
  proof?.push(...cells);
  let a = Array(n * n).fill(0);
  range(n).forEach((i) => {
    a[cells[i * n]] = a[cells[i * n + n - 1]] = i + 1;
  });
  return a;
}
export function game(id: number, l = 0, proof?: number[]): any {
  if (proof) proof.length = 0;
  let g: any = {
    id,
    l,
    n: 5,
    sec: 0,
    moves: 0,
    sel: -1,
    undo: [],
    score: 0,
    hints: 0,
    a: [],
    status: 0,
  };
  switch (id) {
    case 0: {
      let seq = () =>
          mix([0, 1, 2]).flatMap((b) => mix([0, 1, 2]).map((i) => b * 3 + i)),
        cols = seq(),
        nums = mix(range(9).map((i) => i + 1));
      let ans = seq().flatMap((i) =>
          cols.map((j) => nums[(3 * i + Math.floor(i / 3) + j) % 9]),
        ),
        a = ans.slice(),
        left = 30 + l * 6;
      for (let i of mix(range(81))) {
        a[i] = 0;
        if (solve(a) !== 1) a[i] = ans[i];
        else if (!--left) break;
      }
      Object.assign(g, {
        n: 9,
        ans,
        a,
        fixed: a.slice(),
        notes: Array(81).fill(0),
      });
      break;
    }
    case 1:
      Object.assign(g, tubes(3 + l));
      break;
    case 2:
    case 6: {
      let n = (g.n = 3 + l),
        a = (g.a = range(n * n)),
        i = a.length - 1;
      if (id === 2) mix(a);
      else
        for (let k = 0; k < 200; k++) {
          let j = mix(near(i, n).filter((x) => x >= 0))[0];
          proof?.unshift(i);
          [a[i], a[j]] = [a[j], a[i]];
          i = j;
        }
      if (a.every((v: number, j: number) => v === j)) return game(id, l, proof);
      break;
    }
    case 3:
      g.n = 8 + l;
      g.a = Array(g.n * g.n).fill(0);
      g.bombs = 8 + 4 * l;
      break;
    case 4:
      g.n = l < 2 ? 4 : 6;
      g.a = mix(range(g.n * g.n).map((i) => i >> 1));
      g.open = [];
      break;
    case 5: {
      let n = (g.n = 4 + l),
        a = (g.a = Array(n * n).fill(0)),
        visited = new Set<number>();
      function visit(i: number) {
        visited.add(i);
        let nodes = near(i, n);
        for (let j of mix([...nodes]))
          if (j >= 0 && !visited.has(j)) {
            let d = nodes.indexOf(j);
            a[i] |= 1 << d;
            a[j] |= 1 << ((d + 2) % 4);
            visit(j);
          }
      }
      visit(0);
      g.ans = a.slice();
      for (let i of range(a.length))
        for (let k = rnd(4); k; k--) a[i] = rot(a[i]);
      g.live = connected(a, n);
      if (g.live.length === a.length) return game(id, l, proof);
      break;
    }
    case 7:
      g.n = 4;
      g.a = Array(16).fill(0);
      spawn(g);
      spawn(g);
      break;
    case 8:
      g.n = 16;
      g.a = [120, 119, 118];
      g.food = 125;
      g.dir = 1;
      break;
    case 9:
      g.n = 10;
      g.a = Array(180).fill(0);
      piece(g);
      break;
    case 10:
      g.ans = mix(range(10)).slice(0, 4).join("");
      g.input = "";
      break;
    case 11: {
      let n = (g.n = 5 + l),
        a = (g.a = Array(n * n).fill(0)),
        i = 0,
        d = 1;
      while (i < a.length - 1) {
        let options = near(i, n),
          next = options[1] < 0 ? 2 : options[2] < 0 ? 1 : 1 + rnd(2);
        if (next !== d) a[i] = 2;
        d = next;
        i = options[d];
      }
      const route = new Set(beam(g));
      for (let j = 1; j < a.length - 1; j++)
        if (!route.has(j) && rnd(3) === 0) a[j] = 1 + rnd(2);
      g.ans = a.slice();
      for (let j = 0; j < a.length; j++) if (a[j] && rnd(2)) a[j] = 3 - a[j];
      if (beam(g).includes(a.length - 1)) return game(id, l, proof);
      break;
    }
    case 12: {
      let maps = [
        ["#####", "#   #", "# @$#", "#  .#", "#####"],
        ["######", "# .  #", "# $  #", "# @$ #", "#  . #", "######"],
        [
          "#######",
          "# . . #",
          "# $ $ #",
          "#  @  #",
          "#  $  #",
          "#  .  #",
          "#######",
        ],
      ];
      let map = maps[l % 3];
      g.n = map.length;
      g.a = [...map.join("")];
      g.pos = g.a.indexOf("@");
      g.a[g.pos] = " ";
      g.goals = range(g.a.length).filter((i) => g.a[i] === ".");
      break;
    }
    case 13:
      g.n = 4 + l;
      g.a = paths(g.n, proof);
      g.lines = {};
      break;
    case 14:
      g.n = 4 + l;
      g.a = Array(g.n * g.n).fill(0);
      for (let i of mix(range(g.a.length)).slice(0, 4 + l * 3)) {
        proof?.push(i);
        lights(g.a, i, g.n);
      }
      if (!g.a.some(Boolean)) return game(id, l, proof);
  }
  return g;
}
export function around(i: number, n: number) {
  return range(n * n).filter(
    (j) =>
      Math.abs((i % n) - (j % n)) <= 1 &&
      Math.abs(Math.floor(i / n) - Math.floor(j / n)) <= 1,
  );
}
export function mine(g: any, i: number) {
  let { a, n, bombs } = g;
  if (a[i]) return;
  if (!g.field) {
    const layout = () =>
      mix(range(n * n).filter((j) => !around(i, n).includes(j))).slice(
        0,
        bombs,
      );
    let b = g.stream === undefined ? layout() : seeded(g.stream, layout);
    g.field = range(n * n).map((j) =>
      b.includes(j) ? -1 : around(j, n).filter((k) => b.includes(k)).length,
    );
  }
  a[i] = 1;
  if (g.field[i] < 0) g.status = -1;
  else if (!g.field[i]) around(i, n).forEach((j) => mine(g, j));
  if (
    g.status === 0 &&
    a.filter((x: number) => x === 1).length === a.length - bombs
  )
    g.status = 1;
}
function spawn(g: any) {
  let z = range(16).filter((i) => !g.a[i]);
  g.a[z[draw(g, z.length)]] = draw(g, 10) ? 2 : 4;
}
function piece(g: any) {
  g.shape = [
    [
      [0, 0],
      [1, 0],
      [1, 1],
    ],
    [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [1, 1],
      [1, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [2, 1],
    ],
  ][draw(g, 5)];
  g.x = 4;
  g.y = 0;
  g.color = 1 + draw(g, 6);
  if (!fits(g)) g.status = -1;
}
function fits(g: any) {
  return g.shape.every(
    ([x, y]: number[]) =>
      x + g.x >= 0 &&
      x + g.x < 10 &&
      y + g.y < 18 &&
      !g.a[(y + g.y) * 10 + x + g.x],
  );
}
export function move(g: any, d: number) {
  let { a, n, id } = g;
  if (id === 7) {
    let old = a.join();
    for (let i of range(4)) {
      let ix = range(4).map((j) => (d % 2 ? i * 4 + j : i + j * 4));
      if (d === 1 || d === 2) ix.reverse();
      let row = ix.map((j) => a[j]).filter(Boolean);
      for (let j = 0; j < row.length - 1; j++)
        if (row[j] === row[j + 1]) {
          row[j] *= 2;
          g.score += row[j];
          row.splice(j + 1, 1);
        }
      ix.forEach((v, j) => (a[v] = row[j] || 0));
    }
    if (old === a.join()) return;
    spawn(g);
    if (a.includes(2048)) g.status = 1;
    else if (
      a.every(
        (v: number, i: number) => v && near(i, 4).every((j) => a[j] !== v),
      )
    )
      g.status = -1;
  } else if (id === 8) {
    let i = near(a[0], n)[d];
    if (i < 0 || a.slice(0, -1).includes(i)) {
      g.status = -1;
      return;
    }
    a.unshift(i);
    g.dir = d;
    if (i === g.food) {
      g.score += 100;
      let z = range(n * n).filter((j) => !a.includes(j));
      g.food = z[draw(g, z.length)];
      if (g.score >= 1500) g.status = 1;
    } else a.pop();
  } else if (id === 9) {
    let { x, y, shape } = g;
    if (d === 0) {
      let m = Math.max(...shape.map((p: number[]) => p[1]));
      g.shape = shape.map(([x, y]: number[]) => [m - y, x]);
    } else if (d === 2) g.y++;
    else g.x += d === 1 ? 1 : -1;
    if (!fits(g)) {
      Object.assign(g, { x, y, shape });
      if (d === 2) {
        for (let [u, v] of shape) a[(y + v) * 10 + x + u] = g.color;
        for (let i = 0; i < 18; i++)
          if (a.slice(i * 10, i * 10 + 10).every(Boolean)) {
            a.splice(i * 10, 10);
            a.unshift(...Array(10).fill(0));
            g.score += 100;
          }
        piece(g);
        if (g.score >= 1000) g.status = 1;
      }
    }
  } else if (id === 12) {
    let j = near(g.pos, n)[d];
    if (a[j] === "#") return;
    if (a[j] === "$") {
      let k = near(j, n)[d];
      if (["#", "$"].includes(a[k])) return;
      a[j] = " ";
      a[k] = "$";
    }
    g.pos = j;
    if (g.goals.every((k: number) => a[k] === "$")) g.status = 1;
  } else return;
  g.moves++;
}
