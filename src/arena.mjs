const range = (n) => Array.from({ length: n }, (_, i) => i);
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const neighbors = (i, n, diag = false) =>
  range(n * n).filter((j) => {
    const x = Math.abs((i % n) - (j % n)),
      y = Math.abs(Math.floor(i / n) - Math.floor(j / n));
    return diag ? Math.max(x, y) <= 1 : x + y <= 1;
  });
function toggle(board, i) {
  for (const j of neighbors(i, 4)) board[j] ^= 1;
}
const check = (b) => {
  if (!b) throw Error("Комната изменилась. Проверьте ход и баланс.");
};
export function arena(w, m, a, now) {
  const rooms = (w.rooms ??= []);
  const get = (id) => w.members.find((x) => x.id === id);
  for (const x of w.members) {
    x.rating ??= 1000;
    x.chips ??= 100;
  }
  function finish(r, result, winner = 0) {
    r.result = result;
    r.end = now;
    r.winner = winner;
    const [x, y] = r.players.map(get);
    if (winner) {
      const change = Math.round(
        32 *
          ((winner === x.id ? 1 : 0) -
            1 / (1 + 10 ** ((y.rating - x.rating) / 400))),
      );
      x.rating += change;
      y.rating -= change;
      get(winner).chips += 2 * r.bet;
    } else if (r.start) {
      for (const p of [x, y])
        p.chips += r.bet + (result === "Победа команды" ? 10 : 0);
    }
    for (const p of [x, y])
      p.news = ["DARKCHAT · " + result, ...(p.news || [])].slice(0, 8);
  }
  for (const r of rooms)
    if (!r.end && now >= r.expires)
      finish(r, r.start ? "Время вышло" : "Приглашение истекло");
  const current = (id) => rooms.find((r) => !r.end && r.players.includes(id));
  if (a?.type === "arena") {
    const { op, id, mode, bet, i, j } = a;
    if (op === "invite") {
      check(
        get(id) &&
          id !== m.id &&
          !current(id) &&
          !current(m.id) &&
          ["duel", "mine", "tiles"].includes(mode) &&
          [0, 10, 25].includes(bet) &&
          (!bet || mode === "duel") &&
          m.chips >= bet &&
          get(id).chips >= bet,
      );
      const r = {
        id: (w.roomSeq = (w.roomSeq || 0) + 1),
        players: [m.id, id],
        mode,
        bet,
        expires: now + 120000,
        rev: 0,
      };
      rooms.unshift(r);
      get(id).news = [
        "DARKCHAT · " + m.login + " приглашает в комнату №" + r.id,
        ...(get(id).news || []),
      ].slice(0, 8);
    } else {
      const r = current(m.id);
      check(r && r.id === id);
      const side = r.players.indexOf(m.id);
      if (op === "leave")
        finish(
          r,
          !r.start ? "Приглашение отменено" : "Выход из партии",
          r.start && r.mode === "duel" ? r.players[1 - side] : 0,
        );
      else if (op === "accept") {
        check(!r.start && side === 1);
        for (const p of r.players.map(get)) {
          check(p.chips >= r.bet);
          p.chips -= r.bet;
        }
        r.start = now + 3000;
        r.expires = r.start + 300000;
        if (r.mode === "duel") {
          const b = range(16).fill(0);
          for (const k of shuffle(range(16)).slice(0, 6)) toggle(b, k);
          if (!b.some(Boolean)) toggle(b, 0);
          r.boards = [b, b.slice()];
        } else if (r.mode === "mine") {
          r.board = range(36).fill(-1);
          r.flags = [];
        } else {
          r.board = shuffle(range(16));
          if (r.board.every((v, k) => v === k)) r.board.reverse();
        }
      } else {
        check(
          op === "move" &&
            r.start &&
            now >= r.start &&
            Number.isInteger(i) &&
            i >= 0 &&
            i < (r.mode === "mine" ? 36 : 16),
        );
        if (r.mode === "duel") {
          const b = r.boards[side];
          toggle(b, i);
          if (!b.some(Boolean)) finish(r, "Победа · " + m.login, m.id);
        } else if (r.mode === "tiles") {
          check(
            a.rev === r.rev &&
              Number.isInteger(j) &&
              j >= 0 &&
              j < 16 &&
              j !== i,
          );
          const b = r.board;
          [b[i], b[j]] = [b[j], b[i]];
          if (b.every((x, k) => x === k)) finish(r, "Победа команды");
        } else {
          check(r.board[i] === -1);
          if (a.flag) {
            r.flags = r.flags.includes(i)
              ? r.flags.filter((x) => x !== i)
              : [...r.flags, i];
          } else {
            check(!r.flags.includes(i));
            r.mines ??= shuffle(
              range(36).filter((x) => !neighbors(i, 6, true).includes(x)),
            ).slice(0, 6);
            const open = (k) => {
              if (r.board[k] !== -1 || r.flags.includes(k)) return;
              const near = neighbors(k, 6, true);
              r.board[k] = near.filter((v) => r.mines.includes(v)).length;
              if (!r.board[k]) near.forEach(open);
            };
            if (r.mines.includes(i)) {
              for (const k of r.mines) r.board[k] = -2;
              finish(r, "Подрыв");
            } else {
              open(i);
              if (r.board.filter((v) => v === -1).length === 6)
                finish(r, "Победа команды");
            }
          }
        }
        r.rev++;
      }
    }
  }
  let count = 0;
  w.rooms = rooms.filter((r) => !r.end || ++count <= 80);
  return w.rooms
    .filter((r) => r.start || r.players.includes(m.id))
    .map(({ mines, ...r }) => r);
}
