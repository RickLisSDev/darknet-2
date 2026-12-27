import { validTable } from "./gestures";
import { validateSystem } from "./virtual";
import { validRig } from "./economy";
import { GAME_COUNT } from "./logic-games";
import { readDisk, readRecords } from "./exchange";
const integers = (a: any, max: number) =>
  Array.isArray(a) &&
  a.every((x) => Number.isSafeInteger(x) && x >= 0 && x < max);
export function validate(v: any) {
  const check = (ok: any) => {
    if (!ok) throw Error("Повреждённое сохранение");
  };
  check(
    v.panicKey === undefined ||
      (typeof v.panicKey === "string" && !!v.panicKey),
  );
  if (v.contractPaid !== undefined)
    check(
      v.contractPaid !== null &&
        typeof v.contractPaid === "object" &&
        !Array.isArray(v.contractPaid) &&
        integers(Object.values(v.contractPaid), 1e10),
    );
  check(v.faction === undefined || integers([v.faction], 3));
  check(v.version === 2 && typeof v.name === "string" && v.name.length <= 16);
  check(
    integers([v.last], GAME_COUNT) &&
      integers([v.avatar, v.theme], 6) &&
      integers([v.credits, v.xp], 1e10),
  );
  check(
    integers([v.glow, v.volume], 101) &&
      integers([v.scale], 121) &&
      v.scale >= 80,
  );
  check(
    Array.isArray(v.keys) &&
      v.keys.length === 4 &&
      v.keys.every((k: any) => typeof k === "string"),
  );
  check(
    Array.isArray(v.owned) && v.owned.every((k: any) => typeof k === "string"),
  );
  check(
    Array.isArray(v.stats) &&
      [15, GAME_COUNT].includes(v.stats.length) &&
      v.stats.every((s: any) =>
        integers([s.wins, s.loss, s.best, s.sec, s.score], 1e10),
      ),
  );
  check(
    Array.isArray(v.history) &&
      v.history.every(
        (s: any) =>
          typeof s.date === "string" &&
          integers([s.id], GAME_COUNT) &&
          integers([s.sec], 1e10),
      ),
  );
  check(
    v.daily &&
      typeof v.daily === "object" &&
      !Array.isArray(v.daily) &&
      Object.values(v.daily).every((s) => integers(s, GAME_COUNT)),
  );
  check(
    typeof v.pic === "string" &&
      (!v.pic || v.pic.startsWith("data:image/jpeg;base64,")),
  );
  if (v.cleared !== undefined)
    check(
      v.cleared &&
        typeof v.cleared === "object" &&
        !Array.isArray(v.cleared) &&
        Object.entries(v.cleared).every(
          ([i, a]: any) =>
            integers([+i], GAME_COUNT) &&
            integers(a, 1001) &&
            !a.includes(0) &&
            new Set(a).size === a.length,
        ),
    );
  check(v.games && typeof v.games === "object" && !Array.isArray(v.games));
  for (let [key, g] of Object.entries<any>(v.games)) {
    check(
      (g.stage === undefined || (integers([g.stage], 1001) && g.stage > 0)) &&
        (g.stream === undefined || integers([g.stream], 4294967296)) &&
        integers([g.id], GAME_COUNT) &&
        String(g.id) === key &&
        integers([g.l], 5) &&
        integers([g.n], g.id === 2 ? 41 : 17) &&
        g.n > 0,
    );
    check(
      integers([g.sec, g.score, g.moves, g.hints], 1e10) &&
        Array.isArray(g.a) &&
        Array.isArray(g.undo) &&
        g.undo.length <= 80,
    );
    if (![1, 8, 9, 10].includes(g.id))
      check(g.a.length === g.n * (g.id === 2 ? (g.rows ?? g.n) : g.n));
    switch (g.id) {
      case 0:
        if (g.mode !== undefined)
          check(
            integers([g.mode], 4) &&
              Array.isArray(g.cages) &&
              g.cages.every(
                (c: any) =>
                  integers(c.cells, g.n * g.n) && Number.isInteger(c.sum),
              ),
          );
        check(
          [6, 9, 16].includes(g.n) &&
            [g.a, g.ans, g.fixed, g.notes].every(
              (a) => integers(a, 131072) && a.length === g.n * g.n,
            ),
        );
        break;
      case 2:
        if (g.rows)
          check(
            validTable(g) &&
              g.undo.every(
                (v: any) => v && validTable({ ...g, table: v.table }),
              ) &&
              integers(g.turns, 4) &&
              g.turns.length === g.a.length &&
              g.a.length <= 1000 &&
              integers(g.a, g.a.length),
          );
        break;
      case 1:
        if (g.level !== undefined) check(integers([g.level], 1001));
        check(
          g.a.every((a: any) => integers(a, 8) && a.length <= 4) &&
            Array.isArray(g.path),
        );
        break;
      case 4:
        check(integers(g.open, 36));
        g.wait = null;
        break;
      case 5:
        check(integers(g.live, 64));
        break;
      case 9:
        check(
          g.a.length === 180 &&
            Array.isArray(g.shape) &&
            g.shape.every((a: any) => integers(a, 5)),
        );
        break;
      case 10:
        check(
          typeof g.input === "string" &&
            typeof g.ans === "string" &&
            g.a.every(
              (a: any) =>
                Array.isArray(a) &&
                typeof a[0] === "string" &&
                integers(a.slice(1), 5),
            ),
        );
        break;
      case 12:
        check(integers(g.goals, 49));
        break;
      case 15:
      case 16:
        readDisk({
          format: "darknet-disk",
          version: 1,
          game: g.id,
          author: "local",
          picture: "",
          save: g,
        });
        break;
      case 13:
        check(Object.values(g.lines).every((a) => integers(a, 64)));
        break;
    }
  }
  if (v.desk !== undefined) {
    const d = v.desk;
    if (d?.ui !== undefined) {
      const u = d.ui;
      check(
        u &&
          Number.isInteger(u.skin) &&
          u.skin >= -1 &&
          u.skin < 8 &&
          integers([u.size], 3) &&
          integers([u.goal], 51) &&
          integers([u.glass], 101) &&
          typeof u.note === "string" &&
          (u.savedPhoto === undefined ||
            (typeof u.savedPhoto === "string" &&
              u.savedPhoto.startsWith("data:image/jpeg;base64,"))) &&
          typeof u.image === "string" &&
          (!u.image ||
            /^\/market-wall-[0-2]\.svg$/.test(u.image) ||
            /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(u.image)) &&
          ["auto", "crosshair", "pointer", "cell"].includes(u.cursor) &&
          ["off", "rain", "aurora", "grid"].includes(u.live) &&
          (!u.tint || /^#[a-f0-9]{6}$/i.test(u.tint)),
      );
      check(
        [u.pinned, u.recent].every(
          (a) =>
            integers(a, 38) &&
            a.every((i: number) => i < 20 || i === 37) &&
            !a.includes(17) &&
            new Set(a).size === a.length,
        ) &&
          Array.isArray(u.log) &&
          u.log.every(
            (l: any) =>
              Array.isArray(l) &&
              typeof l[0] === "string" &&
              Number.isFinite(l[1]),
          ),
      );
      check(
        Array.isArray(u.tiles) &&
          u.tiles.length <= 12 &&
          u.tiles.every(
            (t: any) =>
              t &&
              integers([t.id], 12) &&
              [t.x, t.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
              integers([t.w], 361) &&
              t.w >= 194 &&
              integers([t.opacity], 101),
          ) &&
          new Set(u.tiles.map((t: any) => t.id)).size === u.tiles.length,
      );
    }
    for (const space of [d, d?.spaces?.[1], d?.spaces?.[2]]) {
      if (space === undefined) continue;
      check(
        space && space.slots && integers(Object.values(space.slots), 10000),
      );
      if (space.layout === undefined) {
        check(space === d);
        continue;
      }
      const { apps, groups, names, alias = {} } = space.layout;
      check(alias && typeof alias === "object" && !Array.isArray(alias));

      check(
        Array.isArray(groups) &&
          groups.length <= 32 &&
          Array.isArray(apps) &&
          names &&
          typeof names === "object" &&
          !Array.isArray(names),
      );
      const validName = (n: any) =>
        typeof n === "string" && n.trim().length && n.length <= 32;
      check(
        Object.values(names).every(validName) &&
          groups.every(
            (g: any) =>
              g &&
              Number.isInteger(g.id) &&
              g.id >= 100 &&
              g.id < 132 &&
              validName(g.name) &&
              Array.isArray(g.apps),
          ),
      );
      for (const g of groups) {
        check(g.icon === undefined || integers([g.icon], 6));
        let parent = g.parent ?? 0;
        const visited = new Set([g.id]);
        while (parent !== 0) {
          const item = groups.find((v: any) => v.id === parent);
          check(item && !visited.has(parent));
          visited.add(parent);
          parent = item.parent ?? 0;
        }
      }
      const ids = [...apps, ...groups.flatMap((g: any) => g.apps)];
      check(
        new Set(groups.map((g: any) => g.id)).size === groups.length &&
          new Set(ids).size === ids.length &&
          integers(ids, 400) &&
          Object.keys(alias).every(
            (key) => +key >= 200 && ids.includes(+key),
          ) &&
          ids.every((id) => {
            const k = id < 200 ? id : alias[id];
            return (
              integers([k], 38) &&
              (k === 37 || k < 20
                ? k !== 17
                : k >= 20 && v.library?.includes(k - 20))
            );
          }),
      );
    }
    check(
      d &&
        integers([d.wall], 10) &&
        integers(d.read, 6) &&
        integers(d.found, 6),
    );
    check(
      d.slots &&
        typeof d.slots === "object" &&
        !Array.isArray(d.slots) &&
        integers(Object.values(d.slots), 10000),
    );
    check(
      Array.isArray(d.alerts) &&
        d.alerts.length <= 40 &&
        d.alerts.every(
          (a: any) =>
            typeof a.msg === "string" &&
            typeof a.stamp === "string" &&
            (a.target === 37 || integers([a.target], 16)),
        ),
    );
  }
  if (v.finish !== undefined)
    check(integers([v.finish], 6) && v.owned.includes("d" + v.finish));
  if (v.shop !== undefined) {
    const s = v.shop;
    check(
      s &&
        [s.stars, s.seen].every(
          (a) =>
            Array.isArray(a) &&
            a.length <= 60 &&
            a.every((k) => typeof k === "string"),
        ) &&
        typeof s.used === "boolean" &&
        Array.isArray(s.receipts) &&
        s.receipts.length <= 100,
    );
    for (const r of s.receipts) {
      check(
        r &&
          typeof r.secret === "boolean" &&
          typeof r.time === "string" &&
          Number.isSafeInteger(r.number) &&
          integers([r.total, r.balance], 1e10) &&
          Array.isArray(r.lines) &&
          r.lines.length > 0 &&
          r.lines.length <= 60,
      );
      check(
        r.lines.every(
          (l: any) =>
            l &&
            typeof l.id === "string" &&
            typeof l.name === "string" &&
            integers([l.cost, l.base, l.level], 1e6),
        ),
      );
    }
  }
  if (v.gallery !== undefined)
    check(
      Array.isArray(v.gallery) &&
        v.gallery.length <= 8 &&
        v.gallery.every(
          (s: any) =>
            typeof s === "string" && s.startsWith("data:image/jpeg;base64,"),
        ),
    );
  if (v.messages !== undefined)
    check(
      Array.isArray(v.messages) &&
        v.messages.every((s: any) => typeof s === "string"),
    );
  if (v.stars !== undefined)
    check(
      v.stars &&
        typeof v.stars === "object" &&
        integers(Object.values(v.stars), 4),
    );
  if (v.library !== undefined)
    check(
      integers(v.library, GAME_COUNT) &&
        new Set(v.library).size === v.library.length &&
        typeof v.starter === "boolean",
    );
  if (v.awards !== undefined)
    check(
      Array.isArray(v.awards) &&
        v.awards.every((id: any) => typeof id === "string"),
    );
  if (v.friends !== undefined) {
    check(
      v.friends && typeof v.friends === "object" && !Array.isArray(v.friends),
    );
    for (const [author, records] of Object.entries(v.friends))
      readRecords({ format: "darknet-records", version: 1, author, records });
  }
  if (v.rig !== undefined) check(validRig(v.rig));
  if (v.system !== undefined) validateSystem(v.system);
  return v;
}
