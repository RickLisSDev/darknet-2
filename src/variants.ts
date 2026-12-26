import { generateLogic } from "./logic-games";
import { game, range, rnd } from "./engine";
import levels from "./levels.json";
export const sizes = [
  [4, 4],
  [6, 6],
  [8, 8],
  [10, 10],
  [15, 10],
  [20, 15],
  [24, 20],
  [30, 20],
  [32, 25],
  [40, 25],
];
export const kinds = ["Классика", "Диагонали", "Killer Sudoku", "Задача дня"];
export function peers(n: number, i: number, diag: boolean) {
  const w = n === 6 ? 3 : Math.sqrt(n),
    h = n / w,
    x = i % n,
    y = Math.floor(i / n);
  return range(n * n).filter((j) => {
    const u = j % n,
      v = Math.floor(j / n);
    return (
      i !== j &&
      (x === u ||
        y === v ||
        (Math.floor(x / w) === Math.floor(u / w) &&
          Math.floor(y / h) === Math.floor(v / h)) ||
        (diag &&
          ((x === y && u === v) || (x + y === n - 1 && u + v === n - 1))))
    );
  });
}
function diagonal() {
  let a = Array(81).fill(0),
    sets = range(81).map((i) => peers(9, i, true));
  function fill(i: number): boolean {
    if (i === 81) return true;
    for (let v = 1; v <= 9; v++)
      if (!sets[i].some((j) => a[j] === v)) {
        a[i] = v;
        if (fill(i + 1)) return true;
      }
    a[i] = 0;
    return false;
  }
  fill(0);
  return a;
}
export function generateSudoku(g: any, mode: number, n: number, date: string) {
  let seed = mode === 3 ? Number(date.replaceAll("-", "")) : rnd(1e9);
  function shuffle(a: number[]) {
    for (let i = a.length - 1; i; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      let j = seed % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const nums = shuffle(range(n)),
    w = n === 6 ? 3 : Math.sqrt(n),
    h = n / w;
  const base = mode === 1 ? diagonal() : null;
  const indices = range(n * n),
    ans = indices.map((i) => {
      let y = Math.floor(i / n);
      return (
        1 + nums[base ? base[i] - 1 : (y * w + Math.floor(y / h) + (i % n)) % n]
      );
    });
  const a = ans.slice(),
    cages: any[] = [];
  if (mode === 2)
    for (let i = 0; i < a.length;) {
      let len = Math.min(n - (i % n), 2 + shuffle([0, 1])[0]);
      if (n - (i % n) - len === 1) len--;
      let cells = range(len).map((j) => i + j);
      cages.push({ cells, sum: cells.reduce((s, j) => s + ans[j], 0) });
      i += len;
    }
  let left = Math.floor(n * n * (0.35 + 0.062 * g.l));
  // Reverse deletion order is a valid single-candidate solution.
  for (let i of shuffle(indices.slice())) {
    if (!peers(n, i, mode === 1).some((j) => !a[j] && ans[j] === ans[i])) {
      let used = peers(n, i, mode === 1)
        .map((j) => a[j])
        .filter(Boolean);
      let cage = cages.find((c) => c.cells.includes(i));
      if (
        new Set(used).size === n - 1 ||
        cage?.cells.every((j: number) => a[j])
      ) {
        a[i] = 0;
        if (!--left) break;
      }
    }
  }
  Object.assign(g, {
    n,
    mode,
    date,
    ans,
    a,
    fixed: a.slice(),
    notes: Array(n * n).fill(0),
    cages,
  });
}
export function newRound(
  id: number,
  l: number,
  c: any,
  date: string,
  proof?: number[],
) {
  let g = game(id, l, proof);
  if (id >= 15) Object.assign(g, generateLogic(id));
  if (id === 0)
    generateSudoku(
      g,
      c.mode ?? 0,
      c.mode === 1 || c.mode === 3 ? 9 : c.n || 9,
      date,
    );
  if (id === 1) {
    let level = c.level ?? 1;
    if (level) Object.assign(g, structuredClone(levels[level - 1]));
    let freeze = level >= 10 || (!level && l >= 2);
    let used = g.path[0];
    Object.assign(g, {
      level,
      par: g.path.length,
      ice: freeze
        ? g.a.findIndex(
            (t: number[], i: number) => t.length && !used.includes(i),
          )
        : -1,
      hidden: level >= 5 || (!level && l >= 1),
    });
  }
  if (id === 2) {
    let size = c.size ?? 0,
      [w, h] = sizes[size],
      a = range(w * h);
    for (let i = a.length - 1; i; i--) {
      let j = rnd(i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    Object.assign(g, {
      size,
      n: w,
      rows: h,
      a,
      turns: a.map(() => (c.rotate ? rnd(4) : 0)),
      rotate: !!c.rotate,
      scene: c.scene || 0,
    });
  }
  return g;
}
export function hint(g: any) {
  let { a, n, ans } = g;
  let bad = a.findIndex((v: number, i: number) => v && v !== ans[i]);
  if (bad >= 0)
    return [bad, "Здесь ошибка. Сначала очистите выделенную клетку."];
  for (let i of range(a.length))
    if (!a[i]) {
      let cage = g.cages?.find((c: any) => c.cells.includes(i));
      if (cage && cage.cells.filter((j: number) => !a[j]).length === 1)
        return [
          i,
          "Из суммы " +
            cage.sum +
            " вычитаем " +
            (cage.sum - ans[i]) +
            ". Осталось " +
            ans[i] +
            ".",
        ];
      let used = new Set(
        peers(n, i, g.mode === 1)
          .map((j) => a[j])
          .filter(Boolean),
      );
      if (used.size === n - 1)
        return [
          i,
          "В строке, столбце, блоке" +
            (g.mode === 1 ? " и применимых диагоналях" : "") +
            " уже есть все числа, кроме " +
            ans[i] +
            ".",
        ];
    }
  return [a.indexOf(0), "Для этой клетки решение — " + ans[a.indexOf(0)] + "."];
}
