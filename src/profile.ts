const integers = (a: any, max: number) =>
  Array.isArray(a) &&
  a.every((x) => Number.isSafeInteger(x) && x >= 0 && x < max);
export function validate(v: any) {
  const check = (ok: any) => {
    if (!ok) throw Error("Повреждённое сохранение");
  };
  check(v.version === 2 && typeof v.name === "string" && v.name.length <= 16);
  check(
    integers([v.last], 15) &&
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
      v.stats.length === 15 &&
      v.stats.every((s: any) =>
        integers([s.wins, s.loss, s.best, s.sec, s.score], 1e10),
      ),
  );
  check(
    Array.isArray(v.history) &&
      v.history.every(
        (s: any) =>
          typeof s.date === "string" &&
          integers([s.id], 15) &&
          integers([s.sec], 1e10),
      ),
  );
  check(
    v.daily &&
      typeof v.daily === "object" &&
      !Array.isArray(v.daily) &&
      Object.values(v.daily).every((s) => integers(s, 15)),
  );
  check(
    typeof v.pic === "string" &&
      (!v.pic || v.pic.startsWith("data:image/jpeg;base64,")),
  );
  check(v.games && typeof v.games === "object" && !Array.isArray(v.games));
  for (let [key, g] of Object.entries<any>(v.games)) {
    check(
      integers([g.id], 15) &&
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
      case 13:
        check(Object.values(g.lines).every((a) => integers(a, 64)));
        break;
    }
  }
  if (v.desk !== undefined) {
    const d = v.desk;
    check(
      d && integers([d.wall], 3) && integers(d.read, 6) && integers(d.found, 6),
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
            integers([a.target], 13),
        ),
    );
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
  return v;
}
