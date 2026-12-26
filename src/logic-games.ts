import { near, range, rnd } from "./engine";

export const GAME_COUNT = 17;
const shuffled = <T>(items: T[]) => {
  for (let i = items.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};
export function tangoValid(board: number[], edges: number[][]) {
  for (let i = 0; i < 6; i++) {
    for (const line of [
      range(6).map((j) => board[i * 6 + j]),
      range(6).map((j) => board[j * 6 + i]),
    ]) {
      if ([1, 2].some((v) => line.filter((x) => x === v).length > 3))
        return false;
      if (line.some((v, j) => v && v === line[j + 1] && v === line[j + 2]))
        return false;
    }
  }
  return edges.every(
    ([i, j, s]) =>
      !board[i] || !board[j] || Number(board[i] === board[j]) === s,
  );
}
export function tangoSolve(board: number[], edges: number[][], max: number) {
  const validLines = tangoValid(board, edges);
  if (!validLines) return [];
  const solutions: number[][] = [];
  function legal(start: number, step: number) {
    let ones = 0,
      twos = 0,
      prev = 0,
      run = 0;
    for (let k = 0; k < 6; k++) {
      const v = board[start + k * step];
      if ((v === 1 && ++ones > 3) || (v === 2 && ++twos > 3)) return false;
      run = v === prev ? run + 1 : 1;
      prev = v;
      if (v && run >= 3) return false;
    }
    return true;
  }
  function search() {
    if (solutions.length >= max) return;
    const i = board.indexOf(0);
    if (i === -1) {
      solutions.push(board.slice());
      return;
    }
    for (const v of shuffled([1, 2])) {
      board[i] = v;
      if (
        legal(i - (i % 6), 1) &&
        legal(i % 6, 6) &&
        edges.every(
          ([x, y, s]) =>
            !board[x] || !board[y] || Number(board[x] === board[y]) === s,
        )
      )
        search();
    }
    board[i] = 0;
  }
  search();
  return solutions;
}

export function queensSolutions(
  n: number,
  regions: number[] | null,
  max: number,
) {
  const solutions: number[][] = [],
    placed: number[] = [],
    columns = new Set<number>(),
    used = new Set<number>();
  function search() {
    if (solutions.length >= max) return;
    const row = placed.length;
    if (row === n) {
      solutions.push(placed.slice());
      return;
    }
    for (const col of regions ? range(n) : shuffled(range(n))) {
      const region = regions?.[row * n + col] ?? row;
      if (
        columns.has(col) ||
        used.has(region) ||
        Math.abs(col - placed.at(-1)!) === 1
      )
        continue;
      placed.push(col);
      columns.add(col);
      used.add(region);
      search();
      placed.pop();
      columns.delete(col);
      used.delete(region);
    }
  }
  search();
  return solutions;
}
export function generateLogic(id: number) {
  if (id === 15) {
    const fixed = tangoSolve(Array(36).fill(0), [], 1)[0];
    const edges = shuffled(
      range(36).flatMap((i) =>
        near(i, 6)
          .filter((j) => j > i)
          .map((j) => [i, j, Number(fixed[i] === fixed[j])]),
      ),
    ).slice(0, 10);
    for (const i of shuffled(range(36))) {
      const previous = fixed[i];
      fixed[i] = 0;
      if (tangoSolve(fixed, edges, 2).length !== 1) fixed[i] = previous;
    }
    return { n: 6, a: fixed.slice(), fixed, edges };
  }
  const n = 7;
  for (let attempt = 0; attempt < 110; attempt++) {
    const answer = queensSolutions(n, null, 1)[0];
    const regions = Array(n * n).fill(-1);
    const seeds = answer.map((col, row) => row * n + col);
    seeds.forEach((i, r) => (regions[i] = r));
    const singletons = attempt < 30 ? 1 : attempt < 100 ? 3 : 6;
    const growing = shuffled(range(n)).slice(singletons);
    let remaining = n * n - n;
    while (remaining) {
      const frontier = range(n * n).filter(
        (i) =>
          regions[i] === -1 &&
          near(i, n).some((j) => growing.includes(regions[j])),
      );
      if (!frontier.length) break;
      const i = frontier[rnd(frontier.length)];
      const neighbors = near(i, n).filter((j) => growing.includes(regions[j]));
      regions[i] = regions[neighbors[rnd(neighbors.length)]];
      remaining--;
    }
    if (!remaining && queensSolutions(n, regions, 2).length === 1)
      return { n, a: Array(n * n).fill(0), regions };
  }
  // Six singleton regions force the positions, and the large region is connected.
  const answer = queensSolutions(n, null, 1)[0];
  const regions = Array(n * n).fill(n - 1);
  answer.slice(0, n - 1).forEach((col, row) => (regions[row * n + col] = row));
  return { n, a: Array(n * n).fill(0), regions };
}
export function queenConflicts(board: number[], regions: number[], n: number) {
  const queens = range(board.length).filter((i) => board[i] === 2);
  return new Set(
    queens.filter((i) =>
      queens.some(
        (j) =>
          i !== j &&
          (regions[i] === regions[j] ||
            i % n === j % n ||
            Math.floor(i / n) === Math.floor(j / n) ||
            (Math.abs((i % n) - (j % n)) === 1 &&
              Math.abs(Math.floor(i / n) - Math.floor(j / n)) === 1)),
      ),
    ),
  );
}
