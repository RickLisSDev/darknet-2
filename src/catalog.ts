import { inPeriod, equipment, parts, rank, Part } from "./economy";
export const finishes = [
  "#00bea4",
  "#ae69ee",
  "#ffc445",
  "#e4335d",
  "#eb622d",
  "#a32a48",
];
export const rare = [
  "Обычная",
  "Необычная",
  "Редкая",
  "Эпическая",
  "Легендарная",
  "Контрабандная",
];
export const tones = [
  "#b6c4d2",
  "#62fbb3",
  "#64beff",
  "#ce93ff",
  "#ffce61",
  "#ff475d",
];
export const makers = [
  "PIXEL FORGE",
  "NEUROTEK",
  "SPECTRA",
  "KAIROS",
  "VOID Industries",
  "CHROMA",
];
export const seals = ["▦", "◈", "◉", "⧖", "◢", "✦"];
export const faces = [
  "Курьер",
  "Синтетик",
  "Мираж",
  "Фильтр",
  "Вектор",
  "Регент",
];
export type Product = {
  secret?: boolean;
  id: string;
  name: string;
  info: string;
  story: string;
  pic: number;
  cat: string;
  maker: number;
  tier: number;
  level: number;
  max: number;
  base: number;
  n: number;
};
export function archive(p: any) {
  return (p.shop ??= { stars: [], seen: [], receipts: [], used: false });
}
export function calendar(now: Date) {
  const day = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000,
  );
  return {
    deal: ["cortex", "pulse", "lens"][day % 3],
    drop: 3 + (day % 3),
    end: new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    ).getTime(),
  };
}
export function catalog(
  p: any,
  names: string[],
  desc: string[],
  gamePrice: (n: number) => number,
  secret: boolean,
  now: Date,
) {
  const all: Product[] = [];
  function add(
    id: string,
    name: string,
    info: string,
    story: string,
    pic: number,
    cat: string,
    maker: number,
    tier: number,
    base: number,
    n = 0,
    level = Number(p.owned.includes(id)),
    max = 1,
  ) {
    all.push({
      secret,
      id,
      name,
      info,
      story,
      pic,
      cat,
      maker,
      tier,
      base,
      n,
      level,
      max,
    });
  }
  if (!secret)
    names.forEach((v, n) =>
      add(
        "g" + n,
        v,
        desc[n],
        "Аркадный модуль из коллекции порта. Лицензия навсегда остаётся в библиотеке профиля.",
        n,
        "Игры",
        0,
        [1, 2, 0, 2, 3, 1, 0, 3, 4, 2, 3, 4, 1, 2, 1, 3, 4][n],
        gamePrice(n),
        n,
        Number(p.library.includes(n)),
      ),
    );
  parts.forEach((id, i) => {
    const e = equipment[id],
      l = rank(p.rig, id);
    if ((e.type === "secret") !== secret) return;
    add(
      id,
      e.name,
      e.effect,
      [
        "Прототип ускорителя памяти для операторов башни Эхо.",
        "Второе сердце курьеров нижнего города. Синхронизируется с ритмом побед.",
        "Спектральный сенсор выдаёт премию за ежедневные контракты.",
        "Модуль параллельных вычислений из серверной порта.",
        "Замкнутый контур охлаждения для длительного разгона.",
        "Коммутатор энергосети промышленных кварталов.",
        "Снятый с производства сопроцессор без серийного номера.",
        "Пропуск в закрытую программу лояльности.",
        "Последний снимок орбитальной станции до потери сигнала.",
        "Заказ на безупречную игру от неизвестного отправителя.",
      ][i],
      17 + i,
      e.type === "implant" ? "Импланты" : secret ? "Контрабанда" : "Железо",
      secret ? 4 : i === 2 ? 2 : i < 3 ? 1 : 3,
      secret ? 5 : [3, 4, 2, 1, 2, 3][i],
      e.cost[l] ?? 0,
      i,
      l,
      e.cost.length,
    );
  });
  if (!secret) {
    faces.forEach((v, n) =>
      add(
        "a" + n,
        v,
        "Аватар профиля",
        "Портрет жителя ночного города из серии CHROMA / 06.",
        27 + n,
        "Аватары",
        5,
        Math.max(0, n - 1),
        n * 15,
        n,
        Number(!n || p.owned.includes("a" + n)),
      ),
    );
    ["Арктический порт", "Гелиос", "Ультрафиолет"].forEach((v, n) =>
      add(
        "w" + n,
        v,
        "Эксклюзивные обои",
        "Панорама города из серии «Орбита». Выбрать повторно можно в магазине.",
        n,
        "Обои",
        5,
        n + 2,
        45 + n * 20,
        n,
      ),
    );
  }
  const { drop } = calendar(now);
  ["Мята", "Аметист", "Аурум", "Багровая сеть", "Лава", "Кармин"].forEach(
    (v, n) => {
      if (secret ? n !== drop : n >= 3) return;
      add(
        "d" + n,
        v,
        "Корпус дискеты",
        "Открывает постоянный цвет в дисководе для всех типов дискет. Ёмкость не меняется.",
        33 + (n % 3),
        secret ? "Контрабанда" : "Дискеты",
        secret ? 4 : 5,
        secret ? 5 : n + 2,
        25 + n * 10,
        n,
      );
    },
  );
  return all;
}
export function quote(p: any, items: Product[], promo: boolean, now: Date) {
  let free = p.starter;
  const bundled = [
    ["chip", "coolant"],
    ["a2", "a5"],
  ]
    .filter((pair) => pair.every((id) => items.some((i) => i.id === id)))
    .flat();
  const bundle = bundled.length > 0;
  const lines = items.map((i) => {
    let cost = i.base;
    if (i.cat === "Игры" && free) {
      free = false;
      cost = 0;
    } else if (i.id === calendar(now).deal) cost = Math.ceil(cost * 0.65);
    else if (bundled.includes(i.id)) cost = Math.ceil(cost * 0.8);
    if (i.secret && inPeriod(p.rig, 5)) cost = Math.ceil(cost * 0.75);
    if (promo) cost = Math.ceil(cost * 0.9);
    return { id: i.id, name: i.name, level: i.level + 1, cost, base: i.base };
  });
  return { lines, total: lines.reduce((s, i) => s + i.cost, 0), bundle, promo };
}
export function applyItem(p: any, i: Product) {
  if (i.cat === "Игры") {
    p.starter = false;
    p.library.push(i.n);
    return;
  }
  if (parts.includes(i.id as Part)) {
    p.rig.levels[i.id] = i.level + 1;
    if (i.id === "dawn") {
      p.desk.wall = 9;
      p.desk.ui.image = "";
    }
    return;
  }
  if (!p.owned.includes(i.id)) p.owned.push(i.id);
  if (i.id.startsWith("a")) p.avatar = i.n;
  if (i.id.startsWith("w")) {
    p.desk.ui.image = "/market-wall-" + i.n + ".svg";
  }
  if (i.id.startsWith("d")) p.finish = i.n;
}
export function purchase(
  p: any,
  items: Product[],
  promo: boolean,
  now: Date,
  secret: boolean,
) {
  const shop = archive(p),
    bill = quote(p, items, promo, now);
  if (
    !items.length ||
    new Set(items.map((i) => i.id)).size !== items.length ||
    items.some((i) => i.level >= i.max) ||
    bill.total > p.credits ||
    (promo && (shop.used || secret || !bill.total))
  )
    return;
  p.credits -= bill.total;
  items.forEach((i) => applyItem(p, i));
  if (promo) shop.used = true;
  const receipt = {
    ...bill,
    secret,
    time: now.toLocaleString("ru-RU"),
    number: Date.now(),
    balance: p.credits,
  };
  shop.receipts = [receipt, ...shop.receipts].slice(0, 100);
  return receipt;
}
