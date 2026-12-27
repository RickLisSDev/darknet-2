export const goods = [
  ["Диван «Лагуна»", 50, 0],
  ["Бонсай", 30, 0],
  ["Аквариум", 95, 1],
  ["Терминал", 75, 1],
  ["Кот «Пиксель»", 125, 2],
  ["Аркадный автомат", 180, 2],
  ["Витрина трофеев", 90, 1],
  ["Неоновая вывеска", 60, 1],
  ["Стол «Орбита»", 45, 0],
  ["Колонка", 70, 1],
  ["Дискета «Нулевая ночь»", 220, 3],
  ["Модуль майнинга", 320, 3],
  ["Рамка «Рассвет»", 130, 2],
  ["Курсор «Лазер»", 110, 2],
  ["Аватар «Голограмма»", 250, 3],
  ["Оболочка «Закат»", 400, 4],
];
const check = (v, msg = "Данные изменились. Обновите окно.") => {
  if (!v) throw Error(msg);
};
const note = (m, text) => (m.news = [text, ...(m.news || [])].slice(0, 8));
export function life(w, m, a, now, config) {
  const l = (w.life ??= { serial: 0, lots: [], history: [], stations: {} });
  const get = (id) => w.members.find((x) => x.id === id);
  const create = (kind, pos = null) => ({ id: ++l.serial, kind, pos });
  for (const x of w.members) {
    const h = (x.home ??= {
      revision: 0,
      coins: 150,
      paid: 0,
      level: 0,
      sign: "NIGHT CITY",
      items: [create(0, 16), create(1, 4), create(8, 12)],
    });
    const gain = Math.max(0, x.wins - h.paid);
    h.coins += gain * 15;
    h.paid += gain;
  }
  const h = m.home;
  // A pending bid or an unsold lot must always have a slot on settlement.
  function space(player) {
    return (
      player.home.items.length +
        l.lots.filter(
          (v) =>
            (v.seller === player.id && !v.bidder) || v.bidder === player.id,
        ).length <
      150
    );
  }
  function debit(n) {
    check(h.coins >= n, "Недостаточно кредитов");
    h.coins -= n;
  }
  function settle(v) {
    const seller = get(v.seller),
      buyer = get(v.bidder);
    if (buyer) {
      buyer.home.items.push(v.item);
      seller.home.coins += v.price;
      note(seller, "Продано · " + goods[v.item.kind][0] + " · +" + v.price);
      note(buyer, "Покупка · " + goods[v.item.kind][0]);
      l.history.unshift({ kind: v.item.kind, price: v.price, time: now });
      l.history.length = Math.min(100, l.history.length);
    } else seller.home.items.push(v.item);
    l.lots.splice(l.lots.indexOf(v), 1);
  }
  for (const v of [...l.lots]) if (v.end && v.end <= now) settle(v);
  if (a?.type === "life") {
    check(a.revision === h.revision);
    const { op, id, kind, pos, price, target } = a,
      item = h.items.find((x) => x.id === id),
      lot = l.lots.find((x) => x.item.id === id);
    const amount = () =>
      check(
        Number.isSafeInteger(price) && price >= 1 && price <= 100000,
        "Укажите цену от 1 до 100 000",
      );
    const remove = () => {
      check(
        item && item.pos === null && !item.equipped,
        "Сначала уберите предмет в инвентарь",
      );
      h.items.splice(h.items.indexOf(item), 1);
    };
    if (op === "buy") {
      check(Number.isInteger(kind) && goods[kind] && space(m));
      debit(goods[kind][1]);
      h.items.push(create(kind));
    } else if (op === "expand") {
      check(h.level < 2);
      debit((h.level + 1) * 250);
      const n = 5 + h.level++;
      for (const x of h.items)
        if (x.pos !== null) x.pos += Math.floor(x.pos / n);
    } else if (op === "sign") {
      check(
        typeof a.text === "string" &&
          a.text.length <= 20 &&
          h.items.some((x) => x.kind === 7 && x.pos !== null),
      );
      h.sign = a.text.trim();
    } else if (op === "place") {
      check(
        item &&
          item.kind <= 10 &&
          (pos === null ||
            (Number.isInteger(pos) && pos >= 0 && pos < (5 + h.level) ** 2)),
      );
      check(
        pos === null || !h.items.some((x) => x.id !== id && x.pos === pos),
        "Место занято",
      );
      item.pos = pos;
    } else if (op === "equip") {
      check(item && item.kind > 10);
      const enabled = !item.equipped;
      for (const x of h.items) if (x.kind === item.kind) x.equipped = false;
      item.equipped = enabled;
    } else if (op === "gift") {
      const to = get(target);
      check(
        to && to !== m && space(to),
        "Выберите получателя со свободным местом",
      );
      remove();
      to.home.items.push(item);
      note(to, "Подарок от " + m.login + " · " + goods[item.kind][0]);
    } else if (op === "sell") {
      amount();
      check(
        l.lots.filter((x) => x.seller === m.id).length < 10,
        "Лимит 10 лотов",
      );
      remove();
      l.lots.unshift({
        seller: m.id,
        item,
        price,
        end: a.auction ? now + 600000 : 0,
        bidder: 0,
      });
    } else if (op === "withdraw") {
      check(lot && lot.seller === m.id && !lot.bidder);
      settle(lot);
    } else if (op === "take") {
      amount();
      check(lot && lot.seller !== m.id && lot.bidder !== m.id && space(m));
      check(
        lot.end
          ? price === lot.price + (lot.bidder ? 1 : 0)
          : price === lot.price,
        "Ставка изменилась",
      );
      debit(price);
      if (lot.bidder) get(lot.bidder).home.coins += lot.price;
      lot.bidder = m.id;
      lot.price = price;
      if (!lot.end) settle(lot);
    } else if (op === "vote" || op === "queue") {
      const s = l.stations[a.station];
      check(
        typeof a.station === "string" &&
          s &&
          Object.hasOwn(l.stations, a.station) &&
          config.stations?.some(
            (x) => x.id === a.station && x.tracks.some((t) => t.id === id),
          ) &&
          s.track !== id,
      );
      if (op === "vote") s.votes[m.id] = id;
      else {
        check(
          !s.queue.includes(id) && s.queue.length < 10,
          "Трек уже заказан или очередь заполнена",
        );
        debit(15);
        s.queue.push(id);
      }
    } else check(false);
    h.revision++;
  }
  const radio = [];
  for (const { id, name, tracks } of config.stations || []) {
    if (!tracks.length) continue;
    const s = (l.stations[id] ??= { queue: [], votes: {} });
    const pick = (k) => tracks.find((t) => t.id === k);
    s.queue = s.queue.filter((k) => pick(k));
    let current = pick(s.track);
    if (!current) {
      current = tracks[0];
      s.start = now;
      s.track = current.id;
    }
    let loops = 0;
    while (now >= s.start + current.ms) {
      s.start += current.ms;
      const votes = s.queue.length
        ? []
        : Object.values(s.votes).filter((k) => pick(k));
      const top = votes.sort(
        (a, b) =>
          votes.filter((x) => x === b).length -
          votes.filter((x) => x === a).length,
      )[0];
      current =
        pick(s.queue.shift() || top) ||
        tracks[(tracks.indexOf(current) + 1) % tracks.length];
      s.track = current.id;
      s.votes = {};
      if (++loops > tracks.length + 12) {
        s.start +=
          Math.floor((now - s.start) / tracks.reduce((n, t) => n + t.ms, 0)) *
          tracks.reduce((n, t) => n + t.ms, 0);
        loops = 0;
      }
    }
    radio.push({
      id,
      name,
      tracks,
      start: s.start,
      track: s.track,
      queue: s.queue,
      vote: s.votes[m.id],
      votes: Object.values(s.votes),
    });
  }
  return { home: h, market: l.lots, prices: l.history, radio };
}
