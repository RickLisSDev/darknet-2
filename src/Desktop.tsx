import { Nexus } from "./Nexus";
import { Bot } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  Mail,
  Trash2,
  Wallpaper,
  Terminal,
  Minus,
  Square,
  Copy,
  X,
  Maximize,
  Volume2,
  VolumeX,
  Coins,
  Monitor,
  PanelsTopLeft,
  Check,
  LockKeyhole,
  Activity,
  Target,
  ChevronRight,
  Radio,
  MoveDiagonal2,
} from "lucide-react";
import { art } from "./art";

type Frame = {
  key: number;
  x: number;
  y: number;
  w: number;
  h: number;
  max: boolean;
  min: boolean;
  z: number;
};
let serial = 0;
export const wm = {
  frames: [] as Frame[],
  get active() {
    return (
      this.frames.filter((f) => !f.min).sort((a, b) => b.z - a.z)[0]?.key ?? -1
    );
  },
  get game() {
    return this.active >= 20 ? this.active - 20 : -1;
  },
  open(key: number) {
    let f = this.frames.find((w) => w.key === key);
    if (!f) {
      let shift = (this.frames.length % 6) * 28;
      f = {
        key,
        x: 35 + shift,
        y: 22 + shift,
        w:
          key === 8 ? 650 : key >= 8 && key < 20 ? 580 : key >= 20 ? 890 : 1000,
        h: key >= 8 && key < 20 ? 435 : 690,
        min: false,
        max: false,
        z: 0,
      };
      this.frames.push(f);
    }
    f.z = ++serial;
    f.min = false;
  },
  close(key: number) {
    this.frames = this.frames.filter((w) => w.key !== key);
  },
  hide() {
    this.frames.forEach((f) => (f.min = true));
  },
};
export function desktopState() {
  return {
    wall: 0,
    slots: {} as Record<number, number>,
    read: [] as number[],
    found: [] as number[],
    alerts: [
      {
        msg: "Поступило письмо от диспетчера порта",
        target: 9,
        stamp: "SYSTEM",
        read: false,
      },
    ],
  };
}
export function notify(p: any, msg: string, target: number) {
  p.desk.alerts.unshift({
    msg,
    target,
    stamp: new Date().toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    read: false,
  });
  p.desk.alerts.length = Math.min(40, p.desk.alerts.length);
}
const extra = ["Терминал", "Почта", "Корзина", "Уведомления", "Обои", "NEXUS"];
const wallpapers = ["Закат над портом", "Бирюзовый прилив", "Полярная ночь"];
const letters = [
  [
    "Диспетчер",
    "Добро пожаловать в порт",
    "Вчера в порту погасли все маяки. Остался только этот канал. Открой три первых модуля кампании и собери фрагменты сигнала. В корзине я оставил кое-что для тебя.",
  ],
  [
    "Архивариус",
    "Сигнал принят",
    "Это не шум. Под слоем помех нашлась старая карта тоннелей. В архиве три терминала ещё ждут подключения.",
  ],
  [
    "Инженер",
    "Запуск конвейера",
    "Тоннели ведут на фабрику. Без неё город не восстановит питание. Перезапусти линии нижнего уровня.",
  ],
  [
    "Наблюдатель",
    "Свет на крыше",
    "С верхнего этажа вижу свет в цехах. Кто-то подаёт сигналы с башни Эхо. Поднимись и настрой маяк.",
  ],
  [
    "Эхо",
    "Последняя частота",
    "Маяк работает. Теперь слышу тебя без помех. Остался последний канал до ядра.",
  ],
  [
    "Весь город",
    "Мы снова в эфире",
    "От порта до башни снова горят окна. Сохрани этот канал. Его частота теперь твоя.",
  ],
];
const relics = [
  ["port.log", "Порт до рассвета"],
  ["echo.dat", "Ключ от архива"],
  ["signal.wav.txt", "Эхо фабрики"],
  ["sky.map", "Звёздный атлас"],
  ["core.bin", "Осколок ядра"],
  ["dawn.img", "Первый рассвет"],
];
export function chapter(p: any) {
  let i = p.stats.findIndex((s: any) => !s.wins);
  return i < 0 ? 5 : Math.floor(i / 3);
}
function Console({ p, launch, names, tasks, active }: any) {
  let [lines, write] = useState([
      "DARKNET / LOCAL SHELL",
      "Введите help для списка игровых команд.",
    ]),
    [input, set] = useState("");
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (active) {
      box.current?.focus();
      box.current?.scrollIntoView({ block: "nearest" });
    } else box.current?.blur();
  }, [active, lines]);
  function submit(e: any) {
    e.preventDefault();
    let [cmd, arg] = input.trim().toLowerCase().split(/\s+/),
      out = "",
      n = Number(arg);
    set("");
    if (cmd === "clear") {
      write([]);
      return;
    }
    let targets: Record<string, number> = {
      mail: 9,
      trash: 10,
      wall: 12,
      quests: 3,
      library: 1,
    };
    if (Object.hasOwn(targets, cmd)) {
      launch(targets[cmd]);
      out = "Открыто";
    } else if (cmd === "help")
      out =
        "games — список игр\nplay 1 — открыть игру по номеру\nstats — профиль и победы\ntasks — цели дня\nlibrary / mail / trash / wall / quests — открыть окно\nclear — очистить экран";
    else if (cmd === "games")
      out = names.map((s: string, i: number) => i + 1 + "  " + s).join("\n");
    else if (cmd === "play" && Number.isInteger(n) && n >= 1 && n <= 15) {
      launch(19 + n);
      out = names[n - 1];
    } else if (cmd === "stats")
      out =
        p.name +
        " / " +
        p.xp +
        " XP / " +
        p.credits +
        " DC / побед " +
        p.stats.reduce((s: number, v: any) => s + v.wins, 0);
    else if (cmd === "tasks")
      out = tasks.map((i: number) => names[i]).join(" · ");
    else out = "Неизвестная команда. Введите help.";
    write([...lines.slice(-60), "> " + input, out]);
  }
  return (
    <form
      className="console"
      onSubmit={submit}
      onClick={() => box.current?.focus()}
    >
      {lines.map((s, i) => (
        <div key={i}>{s}</div>
      ))}
      <label>
        ❯{" "}
        <input
          ref={box}
          aria-label="Команда"
          maxLength={100}
          value={input}
          onChange={(e) => set(e.target.value)}
        />
      </label>
    </form>
  );
}
const shortcuts = [1, 2, 9, 8, 10, 20, 21, 22, 12, 7, 13];
const tint = [
  "#42f4c2",
  "#c598ff",
  "#67ccff",
  "#54f6b6",
  "#ff98b3",
  "#68c9ff",
  "#cd9bff",
  "#ffba78",
  "#75dfeb",
  "#b6c4df",
  "#48ffd4",
];
const clamp = (v: number, max: number) => Math.max(0, Math.min(v, max));
export function Desktop({
  p,
  labels,
  nav,
  names,
  icons,
  contents,
  go,
  start,
  update,
  render,
  clock,
  fullscreen,
  daily,
  tasks,
  level,
  locked,
}: any) {
  const [menu, toggle] = useState(false),
    [size, resize] = useState([900, 600]),
    [drag, dragTo] = useState<any>(null);
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let o = new ResizeObserver(([e]) =>
      resize([e.contentRect.width, e.contentRect.height]),
    );
    o.observe(area.current!);
    return () => o.disconnect();
  }, []);
  const [W, H] = size,
    d = p.desk,
    step = H < 560 ? 86 : 104,
    rows = Math.max(2, Math.floor((H - 22) / step)),
    cols = Math.max(2, Math.floor((W - 254) / 108));
  const titles = [...labels, ...extra],
    symbols = [...nav, Terminal, Mail, Trash2, Bell, Wallpaper, Bot],
    active = wm.active,
    stage = chapter(p);
  const unread = d.alerts.filter((a: any) => !a.read).length,
    inbox = letters.slice(0, stage + 1),
    newMail = inbox.filter((_, i) => !d.read.includes(i)).length;
  const title = (k: number) => (k >= 20 ? names[k - 20] : titles[k]),
    icon = (k: number) => (k >= 20 ? icons[k - 20] : symbols[k]);
  function launch(k: number) {
    toggle(false);
    if (k >= 20) start(k - 20);
    else go(k);
  }
  function focus(f: Frame) {
    toggle(false);
    if (active !== f.key) {
      wm.open(f.key);
      render();
    }
  }
  const positions: number[] = [];
  shortcuts.forEach((key, i) => {
    let slot = d.slots[key];
    if (
      Number.isInteger(slot) &&
      slot >= 0 &&
      slot < rows * cols &&
      !positions.includes(slot)
    )
      positions[i] = slot;
  });
  shortcuts.forEach((_, i) => {
    if (positions[i] == null) {
      let j = 0;
      while (positions.includes(j)) j++;
      positions[i] = j;
    }
  });
  function utility(k: number) {
    if (k === 13)
      return (
        <Nexus
          {...{ p, launch, names, stage, update }}
          date={clock.toLocaleDateString("sv-SE")}
        />
      );
    if (k === 8)
      return (
        <Console
          {...{ p, launch, names, tasks }}
          active={active === 8 && !locked}
        />
      );
    if (k === 9)
      return (
        <>
          <h2>Входящие · {newMail} новых</h2>
          {inbox
            .map(([from, subject, body], i) => (
              <details
                key={i}
                onToggle={(e) => {
                  if (e.currentTarget.open && !d.read.includes(i)) {
                    d.read.push(i);
                    update();
                  }
                }}
              >
                <summary>
                  {!d.read.includes(i) && <b>● </b>}
                  {subject} <small> / {from}</small>
                </summary>
                <p>{body}</p>
                <button onClick={() => launch(2)}>
                  К кампании <ChevronRight />
                </button>
              </details>
            ))
            .reverse()}
        </>
      );
    if (k === 10)
      return (
        <>
          <h2>Восстановлено {d.found.length} / 6</h2>
          <p>
            В каждом секторе спрятан фрагмент городского архива. Восстановите
            файл, чтобы добавить его в коллекцию.
          </p>
          {relics.map(([file, name], i) => (
            <div className="item" key={i}>
              {i > stage ? (
                <>
                  <LockKeyhole /> Завершите сектор {i}
                </>
              ) : d.found.includes(i) ? (
                <>
                  <Check />
                  <img src={art[i % 3]} width="80" />
                  {name}
                </>
              ) : (
                <>
                  {file}
                  <button
                    onClick={() => {
                      d.found.push(i);
                      notify(p, "Найден секрет «" + name + "»", 10);
                      update();
                    }}
                  >
                    Восстановить
                  </button>
                </>
              )}
            </div>
          ))}
        </>
      );
    if (k === 11)
      return (
        <>
          <button
            disabled={!unread}
            onClick={() => {
              d.alerts.forEach((a: any) => (a.read = true));
              update();
            }}
          >
            Прочитать все
          </button>
          {d.alerts.map((a: any, i: number) => (
            <button
              className="item"
              key={i}
              onClick={() => {
                a.read = true;
                launch(a.target);
              }}
            >
              <small>{a.stamp}</small>
              {!a.read && <b>●</b>}
              {a.msg}
            </button>
          ))}
        </>
      );
    if (k === 12)
      return (
        <>
          <h2>Фон рабочего стола</h2>
          {wallpapers.map((v, i) => (
            <button
              key={i}
              className={"item " + (d.wall === i ? "active" : "")}
              onClick={() => {
                d.wall = i;
                update();
              }}
            >
              <img src={art[i]} width="140" />
              {v}
            </button>
          ))}
          <button
            onClick={() => {
              p.fx = !p.fx;
              update();
            }}
          >
            Анимация · {p.fx ? "вкл" : "выкл"}
          </button>{" "}
          <button
            onClick={() => {
              d.slots = {};
              update();
            }}
          >
            Выровнять значки
          </button>
        </>
      );
    return contents(k, menu);
  }
  const wins = p.stats.reduce((s: number, v: any) => s + v.wins, 0);
  return (
    <>
      <div
        className="desk"
        inert={locked}
        ref={area}
        onPointerDown={() => toggle(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (drag === null) return;
          let r = area.current!.getBoundingClientRect(),
            slot =
              clamp(
                Math.floor((((e.clientX - r.left) * W) / r.width - 12) / 108),
                cols - 1,
              ) *
                rows +
              clamp(
                Math.floor((((e.clientY - r.top) * H) / r.height - 12) / step),
                rows - 1,
              );
          let other = positions.indexOf(slot);
          if (other >= 0) positions[other] = positions[drag];
          positions[drag] = slot;
          shortcuts.forEach((key, i) => (d.slots[key] = positions[i]));
          dragTo(null);
          update();
        }}
      >
        <div
          className="scenery"
          style={{ backgroundImage: "url(" + art[d.wall] + ")" }}
        />
        <div className="rain" />
        <div className="meteor" />
        {shortcuts.map((k, i) => {
          let Icon = icon(k),
            slot = positions[i];
          return (
            <button
              key={k}
              className="shortcut"
              data-app={k}
              style={
                {
                  left: 12 + Math.floor(slot / rows) * 108,
                  top: 12 + (slot % rows) * step,
                  "--tint": tint[i],
                } as any
              }
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", title(k));
                dragTo(i);
              }}
              onDragEnd={() => dragTo(null)}
              onClick={() => launch(k)}
            >
              <span>
                <Icon />
                {k === 9 && !!newMail && <em>{newMail}</em>}
              </span>
              {title(k)}
            </button>
          );
        })}
        <div className="widgets">
          <button onClick={() => launch(12)}>
            <small>
              <Radio /> DARKNET / LOCAL
            </small>
            <strong>
              {clock.toLocaleTimeString("ru-RU", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </strong>
            {clock.toLocaleDateString("ru-RU", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </button>
          <button onClick={() => launch(5)}>
            <small>
              <Activity /> СТАТИСТИКА
            </small>
            <div>
              Уровень {level} <b>{wins} побед</b>
            </div>
            <progress value={level === 100 ? 150 : p.xp % 150} max={150} />
          </button>
          <button onClick={() => launch(3)}>
            <small>
              <Target /> ЗАДАНИЯ　{daily.length}/3
            </small>
            {tasks.map((i: number) => (
              <div key={i}>
                {names[i]}
                <b>{daily.includes(i) ? "✓" : "○"}</b>
              </div>
            ))}
          </button>
        </div>
        {wm.frames.map((f) => {
          let k = f.key,
            Icon = icon(k),
            w = f.max ? W : Math.min(W, f.w),
            h = f.max ? H : Math.min(H, f.h),
            x = f.max ? 0 : clamp(f.x, W - w),
            y = f.max ? 0 : clamp(f.y, H - h);
          function grab(e: React.PointerEvent, scale = false) {
            if (
              f.max ||
              e.button !== 0 ||
              (e.target as Element).closest("button")
            )
              return;
            let node = e.currentTarget as HTMLElement;
            node.setPointerCapture(e.pointerId);
            let factor = W / area.current!.getBoundingClientRect().width;
            node.onpointermove = (ev) => {
              let dx = (ev.clientX - e.clientX) * factor,
                dy = (ev.clientY - e.clientY) * factor;
              if (scale) {
                f.w = Math.max(475, Math.min(W - x, w + dx));
                f.h = Math.max(290, Math.min(H - y, h + dy));
              } else {
                f.x = clamp(x + dx, W - w);
                f.y = clamp(y + dy, H - h);
              }
              render();
            };
            node.onlostpointercapture = () => (node.onpointermove = null);
          }
          function maximize() {
            f.max = !f.max;
            render();
          }
          return (
            <section
              key={k}
              data-win={k}
              className={"frame " + (active === k ? "front" : "")}
              hidden={f.min}
              style={{ left: x, top: y, width: w, height: h, zIndex: f.z }}
              onPointerDownCapture={() => focus(f)}
              onFocusCapture={() => focus(f)}
            >
              <div
                className="titlebar"
                onPointerDown={(e) => grab(e)}
                onDoubleClick={(e) => {
                  if (!(e.target as Element).closest("button")) maximize();
                }}
              >
                <Icon />
                {title(k)}
                <span />
                <button
                  title="Свернуть"
                  onClick={() => {
                    f.min = true;
                    update();
                  }}
                >
                  <Minus />
                </button>
                <button
                  title={f.max ? "Восстановить" : "Развернуть"}
                  onClick={maximize}
                >
                  {f.max ? <Copy /> : <Square />}
                </button>
                <button
                  title="Закрыть"
                  onClick={() => {
                    wm.close(k);
                    update();
                  }}
                >
                  <X />
                </button>
              </div>
              <main>{utility(k)}</main>
              {!f.max && (
                <div className="grip" onPointerDown={(e) => grab(e, true)}>
                  <MoveDiagonal2 size={14} />
                </div>
              )}
            </section>
          );
        })}
      </div>
      {menu && (
        <div className="launcher">
          <b>
            {p.name} · LVL {level}
          </b>
          {titles.map((v, i) => {
            let Icon = icon(i);
            return (
              <button key={i} onClick={() => launch(i)}>
                <Icon />
                {v}
              </button>
            );
          })}
        </div>
      )}
      {!p.quiet &&
        !locked &&
        !menu &&
        active !== 13 &&
        p.toast > Date.now() && (
          <button
            className="nexToast"
            onClick={() => {
              p.toast = 0;
              launch(13);
            }}
          >
            <strong>◈ NEXUS</strong>
            {p.messages[0]}
          </button>
        )}
      <div className="taskbar" inert={locked}>
        <button className="brand" onClick={() => toggle(!menu)} title="Пуск">
          <PanelsTopLeft /> DARKNET
        </button>
        <button
          title="Показать рабочий стол"
          onClick={() => {
            toggle(false);
            wm.hide();
            update();
          }}
        >
          <Monitor />
        </button>
        <div className="tabs">
          {wm.frames.map((f) => {
            let Icon = icon(f.key);
            return (
              <button
                key={f.key}
                data-tab={f.key}
                title={title(f.key)}
                className={active === f.key ? "active" : ""}
                onClick={() => {
                  toggle(false);
                  if (active === f.key) f.min = true;
                  else wm.open(f.key);
                  update();
                }}
              >
                <Icon />
                <span>{title(f.key)}</span>
              </button>
            );
          })}
        </div>
        <span className="coin">
          <Coins size={16} /> {p.credits}
        </span>
        <button
          title="Звук"
          onClick={() => {
            p.volume = p.volume ? 0 : 25;
            update();
          }}
        >
          {p.volume ? <Volume2 /> : <VolumeX />}
        </button>
        <button title="Полный экран" onClick={fullscreen}>
          <Maximize />
        </button>
        <button title="Уведомления" onClick={() => launch(11)}>
          <Bell />
          {!!unread && <em>{unread}</em>}
        </button>
        {clock.toLocaleTimeString("ru-RU", {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </div>
    </>
  );
}
