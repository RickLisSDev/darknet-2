import { near } from "./engine";

export function trace(g: any, i: number, start: boolean) {
  const { a, lines, n, sel } = g,
    line: number[] | undefined = lines[sel];
  if (g.status || i < 0 || i >= a.length) return false;
  const owner = Object.keys(lines).find((k) => lines[k].includes(i));
  if (
    line?.length &&
    near(line.at(-1)!, n).includes(i) &&
    (!a[i] || a[i] === sel) &&
    (!owner || +owner === sel)
  ) {
    if (owner) line.length = line.indexOf(i) + 1;
    else {
      line.push(i);
      if (a[i]) g.sel = -1;
    }
  } else if (start && a[i]) {
    g.sel = a[i];
    lines[g.sel] = [i];
  } else if (start && owner) {
    g.sel = +owner;
    lines[owner].length = lines[owner].indexOf(i) + 1;
  } else return false;
  const paths = Object.values<number[]>(lines);
  if (
    paths.flat().length === a.length &&
    paths.every((p) => p.length > 1 && a[p.at(-1)!])
  )
    g.status = 1;
  return true;
}

export type Tile = { x: number; y: number; r: number; group: number };
export function layout(g: any, edges = false) {
  const { a, n, rows } = g,
    tiles: Tile[] = [],
    slots = a.map((_: number, i: number) => i);
  const edge = (i: number) =>
    i < n || i >= a.length - n || i % n === 0 || i % n === n - 1;
  if (edges)
    slots.sort(
      (i: number, j: number) => Number(edge(a[j])) - Number(edge(a[i])),
    );
  const places = slots.map((_: number, i: number) => i);
  if (edges)
    places.sort((i: number, j: number) => Number(edge(j)) - Number(edge(i)));
  slots.forEach((s: number, k: number) => {
    const i = a[s],
      j = places[k];
    tiles[i] = {
      x: n + 2 + (j % n) * 1.45,
      y: 1 + Math.floor(j / n) * 1.45,
      r: g.turns[s],
      group: i,
    };
  });
  return tiles;
}
export function validTable(g: any) {
  return (
    g.table === undefined ||
    (Array.isArray(g.table) &&
      g.table.length === g.a.length &&
      g.table.every(
        (p: Tile) =>
          p &&
          Number.isFinite(p.x) &&
          Number.isFinite(p.y) &&
          p.x >= 0 &&
          p.x <= g.n * 2.45 + 3 &&
          p.y >= 0 &&
          p.y <= g.rows * 1.45 + 2 &&
          Number.isInteger(p.r) &&
          p.r >= 0 &&
          p.r < 4 &&
          Number.isInteger(p.group) &&
          p.group >= 0 &&
          p.group < g.a.length,
      ))
  );
}
export function snap(t: Tile[], i: number, n: number) {
  if (t[i].r) return false;
  const group = t[i].group;
  let merged = false;
  for (let k = 0; k < t.length; k++) {
    const p = t[k];
    if (p.group !== group) continue;
    for (const j of [
      k - n,
      k + n,
      k % n ? k - 1 : -1,
      k % n < n - 1 ? k + 1 : -1,
    ]) {
      const q = t[j];
      if (!q || q.r || q.group === group) continue;
      const dx = q.x + (k % n) - (j % n) - p.x,
        dy = q.y + Math.floor(k / n) - Math.floor(j / n) - p.y;
      if (Math.hypot(dx, dy) > (merged ? 0.001 : 0.32)) continue;
      const other = q.group;
      for (const b of t) {
        if (b.group === group) {
          b.x += dx;
          b.y += dy;
        }
        if (b.group === other) b.group = group;
      }
      merged = true;
    }
  }
  if (merged) {
    const members = t.filter((b) => b.group === group);
    const bound = (values: number[], max: number) =>
      Math.max(
        0.74 - Math.min(...values),
        Math.min(0, max - 0.74 - Math.max(...values)),
      );
    const dx = bound(
        members.map((p) => p.x),
        n * 2.45 + 3,
      ),
      dy = bound(
        members.map((p) => p.y),
        (t.length / n) * 1.45 + 2,
      );
    for (const p of members) {
      p.x += dx;
      p.y += dy;
    }
  }
  return merged;
}
