import { accentNames, cost, owns, unlock } from "./appearance";
import { finishes } from "./catalog";
import React, { useState } from "react";
import { Save, Upload } from "lucide-react";
import { readDisk, download } from "./exchange";
import { parts, equipment, Part } from "./economy";
import { wallpapers } from "./wallpapers";
import { bytes } from "./virtual";
export const tiers = [
  "Обычная",
  "Улучшенная",
  "Редкая",
  "Эпическая",
  "Легендарная",
  "Контрабандная",
];
const limits = [1, 3, 5, 8, 17, 0];
const colors = [
  "#59718a",
  "#318576",
  "#3777cb",
  "#8549b0",
  "#bd8731",
  "#b33455",
];
const stickers = ["⚡", "★", "☾", "♛", "◆", "☠"];
const cosmetics = /^(a[0-5]|t[0-5]|border|crt)$/;
function check(ok: any) {
  if (!ok) throw Error("Некорректная дискета");
}
const permitted = (tier: number, key: Part) =>
  tier === 5
    ? equipment[key].type === "secret"
    : tier === 4
      ? equipment[key].type !== "secret"
      : tier === 3 && equipment[key].type === "implant";
export function unpack(data: any) {
  if (data?.version === 1) {
    const entry = readDisk(data);
    return {
      tier: 0,
      name: "Архивная дискета",
      author: entry.author,
      serial: "v1-" + entry.author + "-" + entry.game,
      date: "",
      color: colors[0],
      sticker: stickers[0],
      games: [entry],
      items: [],
      levels: {},
      wall: -1,
    };
  }
  check(data?.version === 2 && data.format === "darknet-disk");
  const {
    tier,
    name,
    author,
    serial,
    date,
    color,
    sticker,
    wall,
    items,
    levels,
  } = data;
  check(
    Number.isInteger(tier) &&
      tier >= 0 &&
      tier < 6 &&
      typeof name === "string" &&
      name.length <= 32 &&
      typeof author === "string" &&
      author.length <= 24 &&
      typeof serial === "string" &&
      /^[a-f0-9-]{36}$/i.test(serial) &&
      typeof date === "string" &&
      Number.isFinite(Date.parse(date)) &&
      [...colors, ...finishes].includes(color) &&
      stickers.includes(sticker),
  );
  check(
    Array.isArray(data.games) &&
      data.games.length <= limits[tier] &&
      (tier >= 3 || data.games.length),
  );
  check(
    Array.isArray(items) &&
      items.length <= 14 &&
      items.every(
        (k: any) =>
          typeof k === "string" &&
          cosmetics.test(k) &&
          (tier === 3 || tier === 4),
      ),
  );
  check(levels && typeof levels === "object" && !Array.isArray(levels));
  for (const k of Object.keys(levels) as Part[])
    check(
      parts.includes(k) &&
        permitted(tier, k) &&
        Number.isInteger(levels[k]) &&
        levels[k] > 0 &&
        levels[k] <= equipment[k].cost.length,
    );
  check(
    wall === -1 ||
      (tier >= 2 &&
        tier <= 4 &&
        Number.isInteger(wall) &&
        wall >= 0 &&
        wall <= 8),
  );
  const games = data.games.map((e: any) =>
    readDisk({
      format: "darknet-disk",
      version: 1,
      author,
      game: e.game,
      save: e.save,
      picture: e.picture,
    }),
  );
  check(new Set(games.map((e: any) => e.game)).size === games.length);
  check(
    games.length || items.length || Object.keys(levels).length || wall >= 0,
  );
  return {
    tier,
    name,
    author,
    serial,
    date,
    color,
    sticker,
    games,
    items,
    levels,
    wall,
  };
}
function Label({ disk }: any) {
  return (
    <div className="floppy" style={{ backgroundColor: disk.color }}>
      <span>{disk.sticker}</span>
      <b>{disk.name}</b>
      <small>{disk.author}</small>
    </div>
  );
}
function itemName(k: string) {
  return k === "border"
    ? "Неоновая рамка"
    : k === "crt"
      ? "CRT"
      : k[0] === "a"
        ? "Аватар " + (Number(k[1]) + 1)
        : "Цвет «" + accentNames[Number(k[1])] + "»";
}
export function Floppy({ p, names, login, apply, update }: any) {
  const [tier, grade] = useState(0),
    [selected, choose] = useState<number[]>([]),
    [name, rename] = useState(""),
    [color, paint] = useState(finishes[p.finish] ?? colors[0]),
    [sticker, mark] = useState(stickers[0]),
    [wall, background] = useState(-1);
  const [msg, tell] = useState(""),
    [disk, preview] = useState<any>(),
    [busy, wait] = useState(false),
    [preserve, keep] = useState(false);
  const ids = selected.length
    ? selected
    : tier === 0
      ? p.library.slice(0, 1)
      : [];
  const levels = Object.fromEntries(
    parts
      .filter((k) => permitted(tier, k) && p.rig.levels[k])
      .map((k) => [k, p.rig.levels[k]]),
  );
  const items = [3, 4].includes(tier)
    ? p.owned.filter((k: string) => cosmetics.test(k))
    : [];
  const label = {
    tier,
    name: name.trim() || names[ids[0]] || tiers[tier],
    color,
    sticker,
    author: login,
  };
  async function write() {
    p.diskActivity = Date.now() + 1500;
    wait(true);
    try {
      const games = ids.map((game: number) => {
        const g = p.games[game];
        return {
          game,
          save: g ? { ...g, undo: [], diskPicture: undefined } : null,
          picture: game === 2 ? (g?.diskPicture ?? p.pic) : "",
        };
      });
      const serial = crypto.randomUUID();
      const data = {
        ...label,
        format: "darknet-disk",
        version: 2,
        serial,
        date: new Date().toISOString(),
        games,
        levels,
        items,
        wall,
      };
      if (bytes(JSON.stringify(data)) > 8000000)
        throw Error("Дискета переполнена");
      const saved = await download(
        data,
        "darknet-" + serial.slice(0, 8) + ".dndisk",
      );
      tell(saved ? "Записано · " + serial : "Запись отменена");
    } catch (e) {
      tell(String(e));
    } finally {
      wait(false);
    }
  }
  async function load(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    p.diskActivity = Date.now() + 1500;
    preview(undefined);
    tell("");
    keep(false);
    include(false);
    try {
      if (file.size > 8000000) throw Error("Файл слишком большой");
      preview(unpack(JSON.parse(await file.text())));
    } catch (e) {
      tell(String(e));
    }
  }
  const [includeLooks, include] = useState(false);
  const looks: string[] = disk
    ? [
        ...new Set<string>([
          ...disk.items,
          ...(disk.wall >= 0 ? ["wall" + disk.wall] : []),
        ]),
      ].filter((key) => !owns(p, key))
    : [];
  const fee =
    looks.reduce((sum, key) => sum + cost(key), 0) +
    (disk?.levels.dawn && !p.rig.levels.dawn ? equipment.dawn.cost[0] : 0);
  function install() {
    if (includeLooks && p.credits < fee) return;
    try {
      const sys = { ...p.system };
      const entries = disk.games.map((e: any) => e.game);
      const record = {
        name: disk.name,
        tier: disk.tier,
        serial: disk.serial,
        date: disk.date,
        color: disk.color,
        sticker: disk.sticker,
        author: disk.author,
        games: entries,
      };
      sys.collection = [
        record,
        ...sys.collection.filter((r: any) => r.serial !== disk.serial),
      ];
      p.system = sys;
      for (const entry of disk.games) apply(entry, preserve);
      if (includeLooks) {
        for (const key of looks) unlock(p, key);
        if (disk.levels.dawn && !p.rig.levels.dawn)
          p.credits -= equipment.dawn.cost[0];
      }
      for (const key of Object.keys(disk.levels)) {
        if (key === "dawn" && !includeLooks) continue;
        p.rig.levels[key] = Math.max(p.rig.levels[key] || 0, disk.levels[key]);
      }
      if (disk.wall >= 0 && owns(p, "wall" + disk.wall)) {
        p.desk.wall = disk.wall;
        p.desk.ui.image = "";
      }
      update();
      preview(undefined);
      tell("Установлено · " + record.name);
    } catch (e) {
      tell(String(e));
    }
  }
  const canWrite =
    ids.length ||
    (tier >= 3 && (items.length || Object.keys(levels).length || wall >= 0));
  return (
    <section className="panel drive">
      <h2>
        <Save /> Дисковод A:
      </h2>
      <div className="row">
        <label className="file-input">
          <Upload size={16} /> Загрузить дискету
          <input type="file" accept=".dndisk" onChange={load} />
        </label>
        <details>
          <summary>Коллекция · {p.system.collection.length}</summary>
          {p.system.collection.map((r: any) => (
            <div className="item" key={r.serial}>
              <Label disk={r} />
              <div>
                {tiers[r.tier]} ·{" "}
                {r.games.map((i: number) => names[i]).join(", ")}
                <br />
                {r.date && new Date(r.date).toLocaleDateString()}
                <br />
                <small>{r.serial}</small>
              </div>
            </div>
          ))}
        </details>
      </div>
      {msg && <p role="status">{msg}</p>}
      {disk ? (
        <div className="disk-preview">
          <Label disk={disk} />
          <b>
            {tiers[disk.tier]} ·{" "}
            {disk.date && new Date(disk.date).toLocaleString()}
          </b>
          <p>{disk.serial}</p>
          {disk.games.map((e: any) => (
            <p key={e.game}>
              {names[e.game]} {e.save ? " · " + e.save.moves + " ходов" : ""}
              {e.picture ? " · фото" : ""}
            </p>
          ))}
          <p>
            {[
              ...disk.items.map(itemName),
              ...Object.keys(disk.levels).map(
                (k) => equipment[k as Part].name + " × " + disk.levels[k],
              ),
              wallpapers[disk.wall],
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {disk.games.some((e: any) => e.save && p.games[e.game]) && (
            <label>
              <input
                type="checkbox"
                checked={preserve}
                onChange={(e) => keep(e.target.checked)}
              />{" "}
              Сохранить мои текущие партии. По умолчанию они заменяются партиями
              с дискеты.
            </label>
          )}
          <div className="row">
            {fee > 0 && (
              <label>
                <input
                  type="checkbox"
                  checked={includeLooks}
                  onChange={(e) => include(e.target.checked)}
                />{" "}
                Купить недостающее оформление за {fee} DC. Без покупки оно будет
                пропущено.
              </label>
            )}{" "}
            <button
              disabled={includeLooks && p.credits < fee}
              className="primary"
              onClick={install}
            >
              {disk.games.length === 1
                ? "Установить игру"
                : "Установить содержимое"}
            </button>
            <button onClick={() => preview(undefined)}>Извлечь</button>
          </div>
        </div>
      ) : (
        <>
          <div className="disk-design">
            <Label disk={label} />
            <div>
              <select
                aria-label="Тип дискеты"
                value={tier}
                onChange={(e) => {
                  const t = +e.target.value;
                  grade(t);
                  paint(finishes[p.finish] ?? colors[t]);
                  choose([]);
                  background(-1);
                }}
              >
                {tiers.map((t, i) => (
                  <option key={i} value={i}>
                    {t}
                    {limits[i] ? " · до " + limits[i] : ""}
                  </option>
                ))}
              </select>
              <input
                placeholder="Название дискеты"
                maxLength={32}
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
              <div className="row">
                {[
                  ...(owns(p, "diskStyle") ? colors : [colors[tier]]),
                  ...finishes.filter((_, i) => p.owned.includes("d" + i)),
                ].map((c) => (
                  <button
                    key={c}
                    title={c}
                    style={{
                      background: c,
                      outline: c === color ? "2px solid white" : "",
                    }}
                    onClick={() => paint(c)}
                  />
                ))}
                <select
                  disabled={!owns(p, "diskStyle")}
                  title="Наклейки открываются в персонализации"
                  aria-label="Наклейка"
                  value={sticker}
                  onChange={(e) => mark(e.target.value)}
                >
                  {stickers.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          {tier === 0 ? (
            <select
              aria-label="Игра для дискеты"
              disabled={!p.library.length}
              value={ids[0] ?? ""}
              onChange={(e) => choose([+e.target.value])}
            >
              {p.library.map((i: number) => (
                <option key={i} value={i}>
                  {names[i]}
                </option>
              ))}
            </select>
          ) : (
            tier !== 5 && (
              <div className="game-checks">
                {p.library.map((i: number) => (
                  <label key={i}>
                    <input
                      type="checkbox"
                      checked={ids.includes(i)}
                      disabled={!ids.includes(i) && ids.length >= limits[tier]}
                      onChange={(e) =>
                        choose(
                          e.target.checked
                            ? [...ids, i]
                            : ids.filter((j: number) => j !== i),
                        )
                      }
                    />
                    {names[i]}
                  </label>
                ))}
              </div>
            )
          )}
          {tier >= 2 && tier <= 4 && (
            <select
              aria-label="Обои на дискете"
              value={wall}
              onChange={(e) => background(+e.target.value)}
            >
              <option value="-1">Без обоев</option>
              {wallpapers.slice(0, 9).map((w, i) => (
                <option key={i} value={i} disabled={!owns(p, "wall" + i)}>
                  {w}
                </option>
              ))}
            </select>
          )}
          {tier >= 3 && (
            <p>
              В комплекте ·{" "}
              {[
                ...items.map(itemName),
                ...Object.keys(levels).map((k) => equipment[k as Part].name),
              ].join(", ") || "Нет подходящих предметов"}
            </p>
          )}
          <p>
            Передаются сохранения выбранных игр
            {ids.includes(2) && (p.games[2]?.diskPicture ?? p.pic)
              ? " и изображение из пазла"
              : ""}
            .
          </p>
          <button disabled={!canWrite || busy} onClick={write}>
            <Save />
            Записать дискету
          </button>
        </>
      )}
    </section>
  );
}
