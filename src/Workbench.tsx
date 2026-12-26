import { accentNames, accents, styles, owns, cost, unlock } from "./appearance";
import { faces } from "./catalog";
import { Art } from "./Bazaar";
import { wallpapers, backgrounds } from "./wallpapers";
import "./looks.css";
import React, { useState, useRef, useEffect } from "react";
import {
  Clock,
  CalendarDays,
  Cpu,
  Wallet,
  Trophy,
  Music,
  StickyNote,
  Activity,
  CloudSun,
  ChartNoAxesCombined,
  Target,
  ChartSpline,
  GripHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
  Settings2,
  Check,
} from "lucide-react";
import { Radio } from "./Darkfox";
import { rate } from "./economy";

const widgets = [
  "Часы",
  "Календарь",
  "Майнинг",
  "Кошелёк",
  "Биржа LUX",
  "Достижения",
  "Музыка",
  "Заметки",
  "Монитор системы",
  "Погода",
  "Статистика",
  "Задания",
];
const icons = [
  Clock,
  CalendarDays,
  Cpu,
  Wallet,
  ChartSpline,
  Trophy,
  Music,
  StickyNote,
  Activity,
  CloudSun,
  ChartNoAxesCombined,
  Target,
];
export function defaults() {
  return {
    skin: -1,
    tint: "",
    glass: 90,
    cursor: "auto",
    size: 1,
    top: false,
    auto: false,
    live: "rain",
    pinned: [],
    recent: [],
    image: "",
    hide: false,
    analog: false,
    goal: 0,
    log: [],
    note: "",
    tiles: [
      { id: 0, x: 1, y: 0, w: 222, opacity: 88 },
      { id: 10, x: 1, y: 0.27, w: 222, opacity: 88 },
      { id: 11, x: 1, y: 0.51, w: 222, opacity: 88 },
    ],
  };
}
export function Calendar({ clock, p }: any) {
  const [shift, set] = useState(0),
    month = new Date(clock.getFullYear(), clock.getMonth() + shift, 1),
    start = (month.getDay() + 6) % 7,
    days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return (
    <div className="os-month">
      <div>
        <button title="Предыдущий месяц" onClick={() => set(shift - 1)}>
          <ChevronLeft />
        </button>
        {month.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })}
        <button title="Следующий месяц" onClick={() => set(shift + 1)}>
          <ChevronRight />
        </button>
      </div>
      {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((v) => (
        <b key={v}>{v}</b>
      ))}
      {Array.from({ length: days + start }, (_, i) => {
        const n = i - start + 1;
        const date = new Date(
            month.getFullYear(),
            month.getMonth(),
            n,
          ).toLocaleDateString("sv-SE"),
          games = p.history.filter((g: any) => g.date === date).length;
        return (
          <span
            key={i}
            title={games + " партий"}
            className={
              n < 1
                ? ""
                : n === clock.getDate() && !shift
                  ? "today"
                  : games
                    ? "played"
                    : ""
            }
          >
            {n > 0 ? n : ""}
          </span>
        );
      })}
    </div>
  );
}
function TileBody({
  id,
  p,
  clock,
  level,
  wins,
  daily,
  tasks,
  names,
  update,
  launch,
  frames,
}: any) {
  const u = p.desk.ui,
    r = p.rig,
    t = clock.getTime(),
    minute = clock.getMinutes(),
    hour = clock.getHours();
  const goal = Math.floor(u.goal / 3),
    needed = [1, 5, 20][u.goal % 3];
  const q = Array.from({ length: 30 }, (_, j) => {
    const i = Math.floor(t / 300000) - 29 + j;
    return 20 + Math.floor(10 * Math.sin(i * 1.22) + 4 * Math.cos(i * 0.51));
  });
  switch (id) {
    case 0:
      return (
        <button
          className="tile-link"
          onClick={() => {
            if (!owns(p, "clock")) return launch(12, 4);
            u.analog = !u.analog;
            update();
          }}
        >
          {u.analog ? (
            <svg className="dial" viewBox="-50 -50 100 100">
              <circle r="47" fill="none" stroke="#899bb670" />
              {Array.from({ length: 12 }, (_, i) => (
                <path
                  key={i}
                  d="M0 -43v5"
                  stroke="currentColor"
                  transform={"rotate(" + 30 * i + ")"}
                />
              ))}
              {[hour * 30 + minute / 2, minute * 6, clock.getSeconds() * 6].map(
                (deg, i) => (
                  <path
                    key={i}
                    d={"M0 4V-" + [23, 34, 40][i]}
                    transform={"rotate(" + deg + ")"}
                    strokeWidth={3 - i}
                    stroke={i === 2 ? "var(--accent)" : "currentColor"}
                  />
                ),
              )}
            </svg>
          ) : (
            <strong className="os-digits">
              {clock.toLocaleTimeString("ru-RU", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </strong>
          )}
          {clock.toLocaleDateString("ru-RU", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </button>
      );
    case 1:
      return <Calendar {...{ p, clock }} />;
    case 2:
      return (
        <button className="tile-link" onClick={() => launch(16)}>
          <strong>{r.running ? rate(r) : 0} DC / мин</strong>
          <progress value={r.progress} max={60} />
          Добыто {r.total} DC
        </button>
      );
    case 3:
      return (
        <>
          <strong>{p.credits} DC</strong>Сейф · {p.system.bank} DC
          {u.log.slice(0, 4).map(([time, n]: any, i: number) => (
            <div key={i}>
              {time}　{n > 0 ? "+" : ""}
              {n} DC
            </div>
          ))}
        </>
      );
    case 4:
      return (
        <button className="tile-link" onClick={() => launch(18)}>
          <strong>{q[29]} DC</strong>
          <svg viewBox="0 0 174 58" style={{ width: "100%", height: 58 }}>
            <polyline
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              points={q.map((v, i) => i * 6 + "," + (56 - v * 1.5)).join(" ")}
            />
          </svg>
          {p.system.shares} LUX · шаг 5 мин
        </button>
      );
    case 5:
      return (
        <>
          <select
            aria-label="Цель"
            value={u.goal}
            onChange={(e) => {
              u.goal = +e.target.value;
              update();
            }}
          >
            {names.flatMap((n: string, i: number) =>
              [1, 5, 20].map((v, j) => (
                <option key={i * 3 + j} value={i * 3 + j}>
                  {n} × {v}
                </option>
              )),
            )}
          </select>
          <progress value={p.stats[goal].wins} max={needed} />
          {Math.min(needed, p.stats[goal].wins)} / {needed} побед
        </>
      );
    case 6:
      return <Radio />;
    case 7:
      return (
        <textarea
          placeholder="Заметка"
          maxLength={1500}
          value={u.note}
          onChange={(e) => {
            u.note = e.target.value;
            update();
          }}
        />
      );
    case 8:
      return (
        <>
          {["CPU", "RAM"].map((n, i) => {
            const v = Math.min(
              98,
              12 +
                frames * (i ? 8 : 4) +
                (r.running ? 24 : 0) +
                Math.floor(6 * Math.sin(t / 3000 + i)),
            );
            return (
              <div key={n}>
                {n} · {v}%<progress value={v} max={100} />
              </div>
            );
          })}
          Симуляция · {frames} окон
        </>
      );
    case 9:
      return (
        <>
          <strong>
            {Math.floor(14 - 7 * Math.cos((hour * Math.PI) / 12))} °C
          </strong>
          Порт ·{" "}
          {
            ["Смог", "Кислотный дождь", "Ясно", "Туман"][
              Math.floor(hour / 3) % 4
            ]
          }
        </>
      );
    case 10:
      return (
        <button className="tile-link" onClick={() => launch(5)}>
          Уровень {level} · {wins} побед
          <progress value={level === 100 ? 150 : p.xp % 150} max={150} />
        </button>
      );
    default:
      return (
        <button className="tile-link" onClick={() => launch(3)}>
          {!tasks.length && "Выберите игру в магазине"}
          {tasks.map((i: number) => (
            <div key={i}>
              {daily.includes(i) ? "✓" : "○"}　{names[i]}
            </div>
          ))}
        </button>
      );
  }
}
function Tile(props: any) {
  const { tile, W, H, update, p } = props,
    Icon = icons[tile.id],
    ref = useRef<HTMLDivElement>(null);
  const [height, measure] = useState(128),
    [editing, edit] = useState(false);
  useEffect(() => {
    const obs = new ResizeObserver(() => measure(ref.current!.offsetHeight));
    obs.observe(ref.current!);
    return () => obs.disconnect();
  }, []);
  const dx = Math.max(1, W - tile.w - 36),
    dy = Math.max(1, H - height - 36);
  function drag(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as Element).closest("button") || e.button !== 0) return;
    const node = e.currentTarget,
      el = ref.current!,
      x = dx * tile.x,
      y = dy * tile.y,
      scale = W / el.parentElement!.getBoundingClientRect().width;
    node.setPointerCapture(e.pointerId);
    node.onpointermove = (ev) => {
      tile.x = Math.max(
        0,
        Math.min(1, (x + (ev.clientX - e.clientX) * scale) / dx),
      );
      tile.y = Math.max(
        0,
        Math.min(1, (y + (ev.clientY - e.clientY) * scale) / dy),
      );
      el.style.left = 18 + dx * tile.x + "px";
      el.style.top = 18 + dy * tile.y + "px";
    };
    node.onlostpointercapture = () => {
      node.onpointermove = null;
      update();
    };
  }
  return (
    <div
      ref={ref}
      className="os-tile"
      style={
        {
          width: tile.w,
          left: 18 + dx * tile.x,
          top: 18 + dy * tile.y,
          "--alpha": tile.opacity + "%",
        } as any
      }
    >
      <div className="tile-grip" onPointerDown={drag}>
        <Icon />
        {widgets[tile.id]}
        <GripHorizontal />
        <button title="Настроить виджет" onClick={() => edit(!editing)}>
          <Settings2 />
        </button>
      </div>
      {editing ? (
        <>
          {owns(p, "tiles") &&
            [
              ["Ширина", "w", 194, 360],
              ["Фон", "opacity", 15, 100],
            ].map(([label, key, min, max]) => (
              <label key={key}>
                {label}
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={tile[key]}
                  onChange={(e) => {
                    tile[key] = +e.target.value;
                    update();
                  }}
                />
              </label>
            ))}
          <button
            onClick={() => {
              p.desk.ui.tiles = p.desk.ui.tiles.filter((v: any) => v !== tile);
              update();
            }}
          >
            <X />
            Убрать
          </button>
        </>
      ) : null}
      <div className="tile-body" hidden={editing}>
        <TileBody id={tile.id} {...props} />
      </div>
    </div>
  );
}
export function Tiles(props: any) {
  return props.p.desk.ui.tiles.map((tile: any) => (
    <Tile key={tile.id} tile={tile} {...props} />
  ));
}
export function Preferences({ p, update, launch, frame }: any) {
  const u = p.desk.ui,
    [error, tell] = useState("");
  async function upload(file?: File) {
    if (!file || !owns(p, "photo")) return;
    try {
      if (file.size > 25000000 || !/^image\/(jpeg|png|webp)$/.test(file.type))
        throw Error();
      const img = await createImageBitmap(file),
        c = document.createElement("canvas"),
        ratio = Math.min(1, 1920 / img.width, 1080 / img.height);
      c.width = img.width * ratio;
      c.height = img.height * ratio;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      img.close();
      u.image = c.toDataURL("image/jpeg", 0.84);
      tell("");
      update();
    } catch {
      tell("Выберите изображение JPG, PNG или WebP до 25 МБ");
    }
  }
  const tab = frame.lookTab ?? 0;
  const [offer, setOffer] = useState<{
    key: string;
    name: string;
    apply: () => void;
  }>();
  useEffect(() => {
    setOffer(undefined);
  }, [tab]);
  const groups = ["Темы", "Обои", "Профиль", "Рабочий стол", "Виджеты"];
  const palette = p.theme
    ? accents[p.theme]
    : styles[u.skin]?.[1] || accents[0];
  function change(fn: () => void) {
    fn();
    update();
  }
  function option(
    key: string,
    name: string,
    active: boolean,
    apply: () => void,
    preview?: React.ReactNode,
  ) {
    const ready = owns(p, key);
    return (
      <button
        key={key}
        data-look={key}
        aria-pressed={!!active}
        onClick={() => (ready ? change(apply) : setOffer({ key, name, apply }))}
      >
        {preview}
        <span>{name}</span>
        <small>
          {active ? (
            <>
              <Check size={14} />
              Выбрано
            </>
          ) : ready ? (
            "Доступно"
          ) : (
            cost(key) + " DC"
          )}
        </small>
      </button>
    );
  }
  const pass = (key: string, name: string) =>
    !owns(p, key) && option(key, name, false, () => {});
  const toggle = (key: string, name: string, obj: any, field: string) =>
    option(key, name, obj[field], () => (obj[field] = !obj[field]));
  function clearAccent() {
    u.tint = "";
    p.theme = 0;
  }
  return (
    <div className="looks">
      <nav inert={!!offer}>
        <strong>Персонализация</strong>
        {groups.map((label, i) => (
          <button
            key={label}
            aria-current={tab === i ? "page" : undefined}
            onClick={() => {
              frame.lookTab = i;
              update();
              tell("");
            }}
          >
            {label}
          </button>
        ))}
        <hr />
        <button onClick={() => launch(14)}>Магазин</button>
        <button onClick={() => launch(7)}>Настройки</button>
      </nav>
      <div className="look-body" inert={!!offer} key={tab}>
        <div className="look-heading">
          <h2>{groups[tab]}</h2>
          <b>{p.credits} DC</b>
        </div>
        {tab === 0 && (
          <>
            <p>
              Покупка навсегда для этого профиля. При смене темы обои
              сохраняются.
            </p>
            <div className="look-grid theme-grid">
              {[["DARKNET", accents[0], "#0b1222"], ...styles].map(
                ([name, color, bg], j) =>
                  option(
                    j ? "skin" + (j - 1) : "base",
                    name,
                    u.skin === j - 1,
                    () => {
                      u.skin = j - 1;
                      clearAccent();
                    },
                    <div
                      className="look-window"
                      style={{ background: bg, color }}
                    >
                      <i />
                      <i />
                      <i />
                      <div />
                      <div />
                    </div>,
                  ),
              )}
            </div>
            <h3>Цвет выделения</h3>
            <div className="look-grid">
              {accentNames.map((name, i) =>
                option(
                  "t" + i,
                  i ? name : "Как в теме",
                  !u.tint && p.theme === i,
                  () => {
                    p.theme = i;
                    u.tint = "";
                  },
                  <i
                    style={{
                      background: i
                        ? accents[i]
                        : styles[u.skin]?.[1] || accents[0],
                    }}
                  />,
                ),
              )}
            </div>
            <h3>Тонкая настройка</h3>
            {pass("editor", "Свой цвет, прозрачность и свечение")}
            {owns(p, "editor") && (
              <>
                <label>
                  Свой цвет
                  <input
                    type="color"
                    value={u.tint || palette}
                    onChange={(e) => change(() => (u.tint = e.target.value))}
                  />
                </label>
                <label>
                  Плотность окон · {u.glass}%
                  <input
                    type="range"
                    min={40}
                    max={100}
                    value={u.glass}
                    onChange={(e) => change(() => (u.glass = +e.target.value))}
                  />
                </label>
                <label>
                  Свечение · {p.glow}%
                  <input
                    type="range"
                    value={p.glow}
                    onChange={(e) => change(() => (p.glow = +e.target.value))}
                  />
                </label>
              </>
            )}
          </>
        )}
        {tab === 1 && (
          <>
            <div className="look-grid wall-picker">
              {wallpapers.slice(0, p.rig.levels.dawn ? 10 : 9).map((name, i) =>
                option(
                  i === 9 ? "base" : "wall" + i,
                  name,
                  !u.image && p.desk.wall === i,
                  () => {
                    p.desk.wall = i;
                    u.image = "";
                  },
                  <img src={backgrounds[i]} />,
                ),
              )}
            </div>
            {["Арктический порт", "Гелиос", "Ультрафиолет"].some((_, i) =>
              p.owned.includes("w" + i),
            ) && (
              <>
                <h3>Из магазина</h3>
                <div className="look-grid">
                  {["Арктический порт", "Гелиос", "Ультрафиолет"].map(
                    (name, i) => {
                      const src = "/market-wall-" + i + ".svg";
                      return (
                        p.owned.includes("w" + i) &&
                        option(
                          "w" + i,
                          name,
                          u.image === src,
                          () => (u.image = src),
                          <img src={src} />,
                        )
                      );
                    },
                  )}
                </div>
              </>
            )}
            <h3>Своя картинка</h3>
            {owns(p, "photo") && u.savedPhoto && (
              <button
                onClick={() =>
                  change(() => {
                    u.image = u.savedPhoto;
                    delete u.savedPhoto;
                  })
                }
              >
                Восстановить прежние обои
              </button>
            )}
            {pass("photo", "Загрузка собственных обоев")}
            {owns(p, "photo") && (
              <label>
                JPG, PNG или WebP
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => upload(e.target.files?.[0])}
                />
              </label>
            )}
            {error}
            <h3>Движение фона</h3>
            {pass("live", "Сияние и сетка")}
            <label>
              Эффект
              <select
                value={p.desk.dry ? "off" : u.live}
                onChange={(e) =>
                  change(() => {
                    p.desk.dry = false;
                    u.live = e.target.value;
                  })
                }
              >
                <option value="off">Выкл</option>
                <option value="rain">Дождь</option>
                {owns(p, "live") && (
                  <>
                    <option value="aurora">Сияние</option>
                    <option value="grid">Сетка</option>
                  </>
                )}
              </select>
            </label>
          </>
        )}
        {tab === 2 && (
          <>
            <h3>Аватар</h3>
            <div className="look-grid">
              {faces.map((name, i) =>
                option(
                  "a" + i,
                  name,
                  p.avatar === i,
                  () => (p.avatar = i),
                  <Art pic={27 + i} />,
                ),
              )}
            </div>
            <h3>Оформление</h3>
            <div className="look-grid">
              {toggle("border", "Неоновые рамки", p, "border")}
              {toggle("crt", "Эффект ЭЛТ", p, "crt")}
              {pass("diskStyle", "Наклейки и базовые цвета дискет")}
            </div>
            {p.crt && !p.fx && (
              <p>Для эффекта ЭЛТ включите анимации в настройках.</p>
            )}
          </>
        )}
        {tab === 3 && (
          <>
            <h3>Панель задач</h3>
            {pass("bar", "Перемещение и автоскрытие панели")}
            {owns(p, "bar") && (
              <div className="look-grid">
                {toggle("bar", "Сверху", u, "top")}
                <button
                  aria-pressed={u.auto}
                  onClick={() => change(() => (u.auto = !u.auto))}
                >
                  Автоскрытие · {u.auto ? "вкл" : "выкл"}
                </button>
              </div>
            )}
            <h3>Значки и указатель</h3>
            {pass("icons", "Размер значков, папки и указатель")}
            {owns(p, "icons") && (
              <>
                <label>
                  Размер значков
                  <select
                    value={u.size}
                    onChange={(e) => change(() => (u.size = +e.target.value))}
                  >
                    {["Мелкие", "Обычные", "Крупные"].map((v, i) => (
                      <option key={v} value={i}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Указатель
                  <select
                    value={u.cursor}
                    onChange={(e) => change(() => (u.cursor = e.target.value))}
                  >
                    {["auto", "crosshair", "cell", "pointer"].map((v, i) => (
                      <option key={v} value={v}>
                        {["Системный", "Прицел", "Крест", "Рука"][i]}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </>
        )}
        {tab === 4 && (
          <>
            <p>
              Выберите виджет, чтобы добавить или убрать его. Перемещайте за
              заголовок.
            </p>
            <div className="look-grid">
              {widgets.map((name, id) => {
                const tile = u.tiles.find((t: any) => t.id === id),
                  Icon = icons[id];
                return option(
                  "tile" + id,
                  name,
                  !!tile,
                  () => {
                    if (tile) u.tiles = u.tiles.filter((t: any) => t !== tile);
                    else {
                      let slot = 0;
                      while (
                        u.tiles.some(
                          (t: any) =>
                            Math.abs(t.x - (1 - 0.32 * Math.floor(slot / 3))) <
                              0.12 && Math.abs(t.y - (slot % 3) * 0.31) < 0.18,
                        ) &&
                        slot < 11
                      )
                        slot++;
                      u.tiles.push({
                        id,
                        x: Math.max(0, 1 - 0.32 * Math.floor(slot / 3)),
                        y: (slot % 3) * 0.31,
                        w: id === 6 ? 308 : 222,
                        opacity: 88,
                      });
                    }
                  },
                  <Icon size={18} />,
                );
              })}
            </div>
            <h3>Настройка виджетов</h3>
            <div className="look-grid">
              {toggle("clock", "Стрелочные часы", u, "analog")}
              {pass("tiles", "Ширина и фон виджетов")}
            </div>
            {owns(p, "tiles") && (
              <p>
                Выберите шестерёнку на виджете, чтобы изменить ширину и
                прозрачность.
              </p>
            )}
          </>
        )}
      </div>
      {offer && (
        <div
          className="look-cover"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              setOffer(undefined);
            }
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="Покупка оформления">
            <h3>{offer.name}</h3>
            <p>Стоимость · {cost(offer.key)} DC</p>
            <p>
              {p.credits >= cost(offer.key)
                ? "После покупки останется " + (p.credits - cost(offer.key))
                : "Не хватает " + (cost(offer.key) - p.credits)}{" "}
              DC
            </p>
            <div className="row">
              <button autoFocus onClick={() => setOffer(undefined)}>
                Отмена
              </button>
              <button
                className="primary"
                disabled={p.credits < cost(offer.key)}
                onClick={() => {
                  if (unlock(p, offer.key)) {
                    offer.apply();
                    setOffer(undefined);
                    update();
                  }
                }}
              >
                Купить за {cost(offer.key)} DC
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
