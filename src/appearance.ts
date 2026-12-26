export const accents = [
  "#45f8bb",
  "#c891ff",
  "#ff5873",
  "#e1e9fa",
  "#d4ff46",
  "#54c6ff",
];
export const accentNames = [
  "Мята",
  "Сирень",
  "Коралл",
  "Иней",
  "Лайм",
  "Лазурь",
];
export const styles = [
  ["Cyberpunk", "#ffe521", "#201e12"],
  ["Matrix", "#49fa87", "#031b10"],
  ["Synthwave", "#ff87ec", "#291439"],
  ["Ghost", "#87caff", "#23374c"],
  ["Bloodline", "#ff5667", "#290e17"],
  ["Corporate", "#65c4ff", "#1c3246"],
  ["Midnight", "#a9aeff", "#151835"],
  ["Retro", "#77f5df", "#353744"],
];
export function cost(key: string) {
  const prices: Record<string, number> = {
    base: 0,
    t0: 0,
    a0: 0,
    wall0: 0,
    border: 60,
    crt: 40,
    photo: 120,
    editor: 150,
    bar: 55,
    icons: 45,
    clock: 30,
    tiles: 55,
    diskStyle: 45,
    live: 90,
  };
  if (Object.hasOwn(prices, key)) return prices[key];
  const n = Number(key.match(/\d+$/)?.[0]);
  if (/^a[1-5]$/.test(key)) return n * 15;
  if (/^wall[1-8]$/.test(key)) return 20 + 10 * n;
  if (/^skin[0-7]$/.test(key)) return [120, 100, 150, 95, 140, 110, 85, 130][n];
  if (/^t[1-5]$/.test(key)) return 80;
  if (/^tile([0-9]|1[01])$/.test(key))
    return [0, 35, 75, 40, 90, 50, 85, 35, 65, 55, 0, 0][n];
  throw Error("Нет цены для " + key);
}
export const owns = (p: any, key: string) =>
  p.owned.includes(key) || cost(key) === 0;
export function unlock(p: any, key: string) {
  if (owns(p, key)) return true;
  const amount = cost(key);
  if (p.credits < amount) return false;
  p.credits -= amount;
  p.owned.push(key);
  return true;
}
// Preserve previously purchased items. Old free settings revert to the included preset.
export function normalizeAppearance(p: any) {
  const d = p.desk,
    u = d.ui;
  if (u.skin >= 0 && !owns(p, "skin" + u.skin)) u.skin = -1;
  if (!owns(p, "t" + p.theme)) p.theme = 0;
  if (!owns(p, "a" + p.avatar)) p.avatar = 0;
  if (!owns(p, "editor")) {
    u.tint = "";
    u.glass = 90;
    p.glow = 55;
  }
  if (!owns(p, "bar")) {
    u.top = false;
    u.auto = false;
  }
  if (!owns(p, "icons")) {
    u.size = 1;
    u.cursor = "auto";
  }
  if (!owns(p, "clock")) u.analog = false;
  if (!owns(p, "live") && !["off", "rain"].includes(u.live)) u.live = "rain";
  if (d.wall === 9 ? !p.rig.levels.dawn : !owns(p, "wall" + d.wall)) d.wall = 0;
  if (u.image) {
    const id = u.image.match(/^\/market-wall-([0-2])\.svg$/);
    if (id ? !p.owned.includes("w" + id[1]) : !owns(p, "photo")) {
      if (!id && u.image.startsWith("data:image/jpeg;base64,"))
        u.savedPhoto = u.image;
      u.image = "";
    }
  }
  if (!owns(p, "crt")) p.crt = false;
  if (!owns(p, "border")) p.border = false;
  u.tiles = u.tiles.filter((t: any) => owns(p, "tile" + t.id));
  if (!owns(p, "tiles"))
    for (const t of u.tiles) {
      t.w = t.id === 6 ? 308 : 222;
      t.opacity = 88;
    }
}
