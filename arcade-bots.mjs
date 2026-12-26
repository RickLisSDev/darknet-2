export function mergeBot(g, move) {
  const weights = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12].map(
    (i) => Math.pow(0.68, i),
  );
  while (!g.status && g.moves < 1200) {
    let best = -Infinity,
      dir;
    for (let d of [3, 0, 1, 2]) {
      const t = { ...g, a: g.a.slice() };
      move(t, d);
      if (t.moves === g.moves) continue;
      let score = 0;
      for (let i = 0; i < 16; i++)
        score += weights[i] * t.a[i] + (t.a[i] ? 0 : 0.01);
      if (score > best) {
        best = score;
        dir = d;
      }
    }
    if (dir === undefined) break;
    move(g, dir);
  }
  return g.status === 1;
}
export function blockBot(g, move) {
  for (let piece = 0; piece < 125 && !g.status; piece++) {
    let cost = Infinity,
      choice = [];
    for (let turns = 0; turns < 4; turns++) {
      const t = { ...g, a: g.a.slice() },
        path = [];
      for (let j = 0; j < turns; j++) {
        move(t, 0);
        path.push(0);
      }
      for (let x = 0; x < 10; x++) {
        const s = { ...t, a: t.a.slice() },
          steps = path.slice();
        while (s.x !== x) {
          let old = s.x,
            d = x < s.x ? 3 : 1;
          move(s, d);
          steps.push(d);
          if (old === s.x) break;
        }
        if (s.x !== x) continue;
        do {
          move(s, 2);
          steps.push(2);
        } while (s.y > 0 && !s.status);
        let holes = 0,
          rough = 0,
          height = 0,
          prev = 0;
        for (let j = 0; j < 10; j++) {
          let h = 0;
          for (let k = j; k < 180; k += 10)
            if (s.a[k]) h = h || 18 - Math.floor(k / 10);
            else if (h) holes++;
          height += h;
          if (j) rough += Math.abs(h - prev);
          prev = h;
        }
        const z =
          holes * 14 + height + rough * 1.6 - (s.score - g.score) * 0.07;
        if (z < cost) {
          choice = steps;
          cost = z;
        }
      }
    }
    for (const d of choice) move(g, d);
  }
  return g.status === 1;
}
