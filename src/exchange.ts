import { validTable } from "./gestures";
import { GAME_COUNT } from "./logic-games";
const number = (v: unknown, max = 1e10) =>
  Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) < max;
const array = (v: any, size: number, max: number) =>
  Array.isArray(v) && v.length === size && v.every((x) => number(x, max));
const image = (v: any) =>
  typeof v === "string" &&
  v.length < 5_000_000 &&
  (!v || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v));
export function readDisk(d: any) {
  if (
    d?.format !== "darknet-disk" ||
    d.version !== 1 ||
    !number(d.game, GAME_COUNT) ||
    typeof d.author !== "string" ||
    d.author.length > 24 ||
    !image(d.picture)
  )
    throw new Error("Повреждённая или несовместимая дискета");
  let g = d.save;
  if (g === null) return d;
  if (
    g?.id !== d.game ||
    (g.stage !== undefined && (!number(g.stage, 1001) || !g.stage)) ||
    (g.stream !== undefined && !number(g.stream, 4294967296)) ||
    !number(g.n, 41) ||
    !g.n ||
    !number(g.l, 5) ||
    ![-1, 0, 1].includes(g.status) ||
    ![g.sec, g.score, g.moves, g.hints].every((x) => number(x)) ||
    !Array.isArray(g.a) ||
    g.a.length > 1000
  )
    throw new Error("Повреждённое сохранение игры");
  const { a, n, id } = g,
    cells = n * n,
    row = g.rows ?? n;
  const nums = (p: any, s = cells, max = 1001) => array(p, s, max);
  const indices = (p: any, max = cells) =>
    Array.isArray(p) && p.every((x) => number(x, max));
  let valid = false;
  switch (id) {
    case 0:
      valid =
        [6, 9, 16].includes(n) &&
        [a, g.ans, g.fixed].every((p) => nums(p, cells, n + 1)) &&
        nums(g.notes, cells, 131072) &&
        (g.mode === undefined ||
          (number(g.mode, 4) &&
            Array.isArray(g.cages) &&
            g.cages.every((c: any) => indices(c.cells) && number(c.sum, 100))));
      break;
    case 1:
      valid =
        a.length >= 5 &&
        a.length <= 9 &&
        a.every(
          (t: any) =>
            Array.isArray(t) &&
            t.length <= 4 &&
            t.every((x) => number(x, 8) && x > 0),
        ) &&
        Array.isArray(g.path) &&
        g.path.length <= 200 &&
        g.path.every((p: any) => nums(p, 2, a.length)) &&
        (g.level === undefined || number(g.level, 1001));
      break;
    case 2:
      valid =
        number(row, 41) &&
        row > 0 &&
        nums(a, n * row, n * row) &&
        new Set(a).size === a.length &&
        validTable(g) &&
        (!g.rows || (nums(g.turns, a.length, 4) && number(g.size, 10)));
      break;
    case 3:
      valid =
        n >= 8 &&
        n <= 12 &&
        nums(a, cells, 3) &&
        number(g.bombs, cells) &&
        (!g.field ||
          (Array.isArray(g.field) &&
            g.field.length === cells &&
            g.field.every((v: any) => v === -1 || number(v, 9)))) &&
        (!a.includes(1) || !!g.field);
      break;
    case 4:
      valid =
        [4, 6].includes(n) && nums(a, cells, cells / 2) && indices(g.open);
      break;
    case 5:
      valid = n >= 4 && n <= 8 && nums(a, cells, 16) && indices(g.live);
      break;
    case 6:
      valid =
        n >= 3 && n <= 7 && nums(a, cells, cells) && new Set(a).size === cells;
      break;
    case 7:
      valid = n === 4 && nums(a, 16, 4096);
      break;
    case 8:
      valid =
        n === 16 &&
        a.length >= 3 &&
        indices(a) &&
        number(g.food, cells) &&
        number(g.dir, 4) &&
        (g.next === undefined || number(g.next, 4));
      break;
    case 9:
      valid =
        n === 10 &&
        nums(a, 180, 7) &&
        Array.isArray(g.shape) &&
        g.shape.length <= 5 &&
        g.shape.length > 0 &&
        g.shape.every((p: any) => nums(p, 2, 5)) &&
        Number.isInteger(g.x) &&
        g.x >= -4 &&
        g.x < 10 &&
        number(g.y, 18) &&
        number(g.color, 7);
      break;
    case 10:
      valid =
        typeof g.input === "string" &&
        /^\d{0,4}$/.test(g.input) &&
        typeof g.ans === "string" &&
        /^\d{4}$/.test(g.ans) &&
        a.length <= 10 &&
        a.every(
          (p: any) =>
            Array.isArray(p) &&
            p.length === 3 &&
            /^\d{4}$/.test(p[0]) &&
            number(p[1], 5) &&
            number(p[2], 5),
        );
      break;
    case 11:
      valid = n >= 5 && n <= 9 && nums(a, cells, 3);
      break;
    case 12:
      valid =
        n >= 5 &&
        n <= 7 &&
        a.length === cells &&
        a.every((p: any) => ["#", " ", "$", "."].includes(p)) &&
        number(g.pos, cells) &&
        indices(g.goals);
      break;
    case 13:
      valid =
        n >= 4 &&
        n <= 8 &&
        nums(a, cells, n + 1) &&
        g.lines &&
        typeof g.lines === "object" &&
        Object.entries(g.lines).every(
          ([k, v]) => Number(k) >= 1 && Number(k) <= n && indices(v),
        );
      break;
    case 14:
      valid = n >= 4 && n <= 8 && nums(a, cells, 2);
      break;
    case 15:
      valid =
        n === 6 &&
        nums(a, 36, 3) &&
        nums(g.fixed, 36, 3) &&
        Array.isArray(g.edges) &&
        g.edges.length <= 60 &&
        g.edges.every(
          (e: any) =>
            nums(e, 3, 36) &&
            e[2] <= 1 &&
            (e[1] - e[0] === 6 || (e[1] - e[0] === 1 && e[0] % 6 !== 5)),
        );
      break;
    case 16:
      valid = n === 7 && nums(a, 49, 3) && nums(g.regions, 49, 7);
      break;
  }
  if (!valid) throw new Error("Повреждённое сохранение игры");
  // Clear transient state and discard untrusted undo snapshots.
  g = {
    ...g,
    undo: [],
    wait: null,
    sel: -1,
    running: false,
    done: !!g.status,
    uid: Date.now(),
    diskAuthor: d.author,
  };
  if (id === 2) g.diskPicture = d.picture;
  return { ...d, save: g };
}
export function readRecords(d: any) {
  if (
    d?.format !== "darknet-records" ||
    d.version !== 1 ||
    typeof d.author !== "string" ||
    !/^[a-z0-9_.-]{3,24}$/.test(d.author) ||
    !Array.isArray(d.records) ||
    d.records.length > GAME_COUNT ||
    !d.records.every(
      (v: any) =>
        number(v?.id, GAME_COUNT) &&
        number(v.best) &&
        number(v.score) &&
        number(v.wins),
    )
  )
    throw new Error("Повреждённый или несовместимый файл рекордов");
  return d;
}
import { invoke, isTauri } from "@tauri-apps/api/core";
export async function download(data: unknown, filename: string) {
  const json = JSON.stringify(data);
  if (isTauri())
    return invoke<boolean>("export_file", { filename, data: json });
  if ("showSaveFilePicker" in window) {
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: filename,
      });
      const stream = await handle.createWritable();
      await stream.write(json);
      await stream.close();
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError")
        return false;
      throw error;
    }
  }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}
