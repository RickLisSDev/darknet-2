export const equipment = {
  cortex: {
    name: "Нейрокортекс",
    type: "implant",
    cost: [80, 160, 320],
    effect: "+20% опыта за победу за каждый уровень",
  },
  pulse: {
    name: "Пульс",
    type: "implant",
    cost: [100, 200, 350],
    effect: "+5 DC за победу за каждый уровень",
  },
  lens: {
    name: "Линза охотника",
    type: "implant",
    cost: [120, 240],
    effect: "+10 DC за выполнение каждого задания дня за уровень",
  },
  chip: {
    name: "Вычислитель",
    type: "rig",
    cost: [30, 65, 125, 240],
    effect: "+1 DC в минуту за каждый уровень",
  },
  coolant: {
    name: "Жидкостное охлаждение",
    type: "rig",
    cost: [45, 90, 160],
    effect: "+10 секунд к длительности разгона за уровень",
  },
  relay: {
    name: "Реле питания",
    type: "rig",
    cost: [50, 120],
    effect: "Сокращает перезарядку разгона на 15 секунд за уровень",
  },
  ghost: {
    name: "Призрачный чип",
    type: "secret",
    cost: [240],
    effect: "Вдвое увеличивает скорость добычи, включая разгон",
  },
  broker: {
    name: "Карта посредника",
    type: "secret",
    cost: [180],
    effect: "Скидка 25% на все игры",
  },
  dawn: {
    name: "Затмение",
    type: "secret",
    cost: [75],
    effect: "Открывает и устанавливает эксклюзивные обои «Затмение»",
  },
  bounty: {
    name: "Контракт «Тень»",
    type: "secret",
    cost: [150],
    effect: "Ещё 20 DC за каждую победу без подсказок",
  },
};
export type Part = keyof typeof equipment;
export const parts = Object.keys(equipment) as Part[];
export function initialRig() {
  return {
    running: false,
    progress: 0,
    total: 0,
    boost: 0,
    cooldown: 0,
    levels: {} as Partial<Record<Part, number>>,
  };
}
export type Rig = ReturnType<typeof initialRig>;
export function validRig(r: Rig) {
  return (
    r &&
    typeof r.running === "boolean" &&
    r.levels &&
    typeof r.levels === "object" &&
    !Array.isArray(r.levels) &&
    [r.progress, r.total, r.boost, r.cooldown].every(
      (x) => Number.isSafeInteger(x) && x >= 0,
    ) &&
    r.progress < 60 &&
    r.boost <= 45 &&
    r.cooldown <= 90 &&
    Object.entries(r.levels).every(
      ([k, v]) =>
        parts.includes(k as Part) &&
        Number.isInteger(v) &&
        v >= 0 &&
        v <= equipment[k as Part].cost.length,
    )
  );
}
export function rank(r: Rig, key: Part) {
  return r.levels[key] ?? 0;
}
const periods = new WeakMap<object, { kind: number; end: number }>();
export function setPeriod(rig: object, event: any, now: number) {
  if (!event) periods.delete(rig);
  else
    periods.set(rig, {
      kind: event.kind,
      end: Date.now() + Math.min(900000, event.end - now),
    });
}
export function inPeriod(rig: object, kind: number) {
  const event = periods.get(rig);
  return event?.kind === kind && Date.now() < event.end;
}
export const modules = new WeakSet<object>();
export function rate(r: Rig) {
  return (
    (inPeriod(r, 4) ? 3 : 1) *
      (1 + rank(r, "chip")) *
      (r.boost ? 2 : 1) *
      (1 + rank(r, "ghost")) +
    (modules.has(r) ? 1 : 0)
  );
}
export function power(r: Rig) {
  if (!r.running || r.cooldown) return;
  r.boost = 15 + rank(r, "coolant") * 10;
  r.cooldown = 90 - rank(r, "relay") * 15;
}
export function tick(r: Rig) {
  if (!r.running) return 0;
  r.progress += rate(r);
  if (r.boost) r.boost--;
  if (r.cooldown) r.cooldown--;
  const income = Math.floor(r.progress / 60);
  r.progress %= 60;
  r.total += income;
  return income;
}
export function install(p: any, key: Part, quoted: number) {
  const level = rank(p.rig, key),
    price = equipment[key].cost[level];
  if (price === undefined || price !== quoted || p.credits < price)
    return false;
  p.credits -= price;
  p.rig.levels[key] = level + 1;
  if (key === "dawn") p.desk.wall = 9;
  return true;
}
