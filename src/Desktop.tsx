import { House, Radio as WaveIcon } from "lucide-react";
import { MiniWave } from "./Wave";
import { MessagesSquare } from "lucide-react";
import { DesktopTour } from "./Tour";
import { owns } from "./appearance";
import { Preferences, Tiles, Calendar } from "./Workbench";
import {
  Pin,
  Layers,
  Settings2,
  Heart,
  Archive,
  Folder,
  Star,
  Boxes,
  Globe,
  HeartPulse,
  FolderOpen,
  FolderPlus,
  Plus,
} from "lucide-react";
import { Cpu, Skull } from "lucide-react";
import { backgrounds } from "./wallpapers";
import { ShoppingBag, Save, LogOut, PanelLeft, PanelRight } from "lucide-react";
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
  space: number;
  pin?: boolean;
  desktopHidden?: boolean;
  lookTab?: number;
};
let serial = 0;
export const wm = {
  frames: [] as Frame[],
  space: 0,
  get active() {
    return (
      this.frames
        .filter((f) => !f.min && f.space === this.space)
        .sort((a, b) => b.z - a.z)[0]?.key ?? -1
    );
  },
  get game() {
    return this.active >= 20 && this.active < 37 ? this.active - 20 : -1;
  },
  open(key: number, lookTab?: number) {
    let f = this.frames.find((w) => w.key === key);
    if (!f) {
      let shift = (this.frames.length % 6) * 28;
      f = {
        key,
        space: this.space,
        x: 35 + shift,
        y: 22 + shift,
        w:
          key === 8
            ? 650
            : [14, 17].includes(key)
              ? 1040
              : key === 15
                ? 810
                : key >= 8 && key < 18
                  ? 580
                  : key >= 20
                    ? 890
                    : 1000,
        h: key >= 8 && key < 18 && ![14, 15, 17].includes(key) ? 435 : 690,
        min: false,
        max: true,
        z: 0,
      };
      this.frames.push(f);
    }
    if ((key === 12 || key === 6) && lookTab !== undefined) f.lookTab = lookTab;
    f.space = this.space;
    f.z = ++serial;
    f.min = false;
    f.desktopHidden = false;
  },
  close(key: number) {
    this.frames = this.frames.filter((w) => w.key !== key);
  },
  hide() {
    const windows = this.frames.filter((f) => f.space === this.space);
    const hiding = windows.some((f) => !f.min);
    for (const f of windows) {
      if (hiding) {
        f.desktopHidden = !f.min;
        f.min = true;
      } else if (f.desktopHidden) {
        f.desktopHidden = false;
        f.min = false;
      }
    }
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
const extra = [
  "Терминал",
  "Почта",
  "Корзина",
  "Уведомления",
  "Персонализация",
  "NEXUS",
  "Магазин",
  "Дискеты и рекорды",
  "Майнинг",
  "Чёрный рынок",
  "DARKFOX",
  "CYBERDOC",
];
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
  let i = p.stats.slice(0, 15).findIndex((s: any) => !s.wins);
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
      shop: 14,
      mine: 16,
    };
    if (cmd === "night" && arg === "404") {
      launch(17);
      out = "Канал открыт";
    } else if (Object.hasOwn(targets, cmd)) {
      launch(targets[cmd]);
      out = "Открыто";
    } else if (cmd === "help")
      out =
        "games — список игр\nplay 1 — открыть игру по номеру\nstats — профиль и победы\ntasks — цели дня\nlibrary / mail / trash / wall / quests / shop / mine — открыть окно\nclear — очистить экран";
    else if (cmd === "games")
      out =
        p.library.map((i: number) => i + 1 + "  " + names[i]).join("\n") ||
        "Библиотека пуста";
    else if (
      cmd === "play" &&
      Number.isInteger(n) &&
      n >= 1 &&
      n <= names.length
    ) {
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
const baseShortcuts = [1, 2, 9, 8, 10, 18, 12, 7, 13, 14, 15];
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
  "#ffd488",
  "#94b0ff",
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
  login,
  signOut,
}: any) {
  const [selected, select] = useState(-1),
    [folder, openFolder] = useState(0),
    [mode, edit] = useState(""),
    [draft, type] = useState(""),
    [page, setPage] = useState(0);
  const [many, mark] = useState<number[]>([]),
    [clip, copy] = useState<{ target: number; label: string }[]>([]),
    [rect, box] = useState<any>(null),
    [popup, pop] = useState(""),
    [recent, section] = useState("Все"),
    [preview, peek] = useState(-1);
  const [query, search] = useState("");
  const [context, placeMenu] = useState<{ left: number; top: number } | null>(
    null,
  );
  useEffect(() => {
    if (!context && !folder && !mode && !popup) return;
    function dismiss(e: PointerEvent) {
      if (!(e.target as Element).closest(".desk-menu")) placeMenu(null);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        if (popup) pop("");
        else if (context) placeMenu(null);
        else if (mode) edit("");
        else {
          mark([]);
          openFolder(0);
        }
      }
    }
    window.addEventListener("pointerdown", dismiss);
    window.addEventListener("keydown", escape, true);
    return () => {
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("keydown", escape, true);
    };
  }, [context, folder, mode, popup]);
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
    u = d.ui,
    space = wm.space,
    desk =
      space === 0
        ? d
        : ((d.spaces ??= {})[space] ??= {
            slots: {},
            layout: { apps: [1, 18, 12], groups: [], names: {} },
          }),
    pitch = [90, 108, 126][u.size],
    step = [80, H < 560 ? 86 : 104, 122][u.size],
    rows = Math.max(2, Math.floor((H - 22) / step)),
    cols = Math.max(2, Math.floor((W - (u.tiles.length ? 254 : 22)) / pitch));
  const titles = [...labels, ...extra],
    symbols = [
      ...nav,
      Terminal,
      Mail,
      Trash2,
      Bell,
      Wallpaper,
      Bot,
      ShoppingBag,
      Save,
      Cpu,
      Skull,
      Globe,
      HeartPulse,
    ],
    active = wm.active,
    stage = chapter(p);
  const unread = d.alerts.filter((a: any) => !a.read).length,
    inbox = letters.slice(0, stage + 1),
    newMail = inbox.filter((_, i) => !d.read.includes(i)).length;
  const title = (k: number) =>
      k === 38
        ? "DARKHOME"
        : k === 39
          ? "DARKWAVE"
          : k === 37
            ? "DARKCHAT"
            : k >= 20
              ? names[k - 20]
              : titles[k],
    icon = (k: number) =>
      k === 38
        ? House
        : k === 39
          ? WaveIcon
          : k === 37
            ? MessagesSquare
            : k >= 20
              ? icons[k - 20]
              : symbols[k];
  function launch(k: number, lookTab?: number) {
    mark([]);
    pop("");
    if ((k < 20 || k >= 37) && k !== 17)
      u.recent = [k, ...u.recent.filter((v: number) => v !== k)].slice(0, 8);
    placeMenu(null);
    toggle(false);
    search("");
    openFolder(0);
    edit("");
    if (k >= 20 && k < 37) start(k - 20);
    else go(k, lookTab);
  }
  function focus(f: Frame) {
    toggle(false);
    pop("");
    peek(-1);
    if (active !== f.key) {
      wm.open(f.key);
      render();
    }
  }
  type Group = {
    parent?: number;
    icon?: number;
    id: number;
    name: string;
    apps: number[];
  };
  const layout = (desk.layout ??= {
    apps: [
      ...baseShortcuts,
      ...p.system.pins
        .filter((i: number) => p.library.includes(i))
        .map((i: number) => 20 + i),
    ],
    groups: [],
    names: {},
  });
  const groups: Group[] = layout.groups;
  const group = (id: number) => groups.find((g) => g.id === id);
  const current = group(folder);
  const alias = (layout.alias ??= {});
  const target = (id: number): number => alias[id] ?? id;
  const glyph = (id: number) =>
    group(id)
      ? [FolderOpen, Folder, Archive, Heart, Star, Boxes][
          owns(p, "icons") ? (group(id)?.icon ?? 0) : 0
        ]
      : icon(target(id));
  const kids = (id: number) =>
    groups.filter((g) => (g.parent ?? 0) === id).map((g) => g.id);
  const inside = (id: number, ancestor: number): boolean =>
    id === ancestor ||
    (!!group(id)?.parent && inside(group(id)!.parent!, ancestor));
  const openFrames = wm.frames.filter((f) => f.space === space);
  const pins: number[] = u.pinned;
  function pin(k: number) {
    u.pinned = pins.includes(k) ? pins.filter((i) => i !== k) : [...pins, k];
    update();
  }
  function switchDesk(i: number) {
    (document.activeElement as HTMLElement)?.blur();
    wm.space = i;
    setPage(0);
    mark([]);
    select(-1);
    placeMenu(null);
    toggle(false);
    pop("");
    openFolder(0);
    edit("");
    peek(-1);
    update();
  }

  const display = (id: number) =>
    group(id)?.name ?? layout.names[id] ?? title(target(id));
  const available: number[] = [
    37,
    38,
    39,
    ...titles.map((_, i) => i).filter((i) => i !== 17),
    ...p.library.map((i: number) => i + 20),
  ];
  const shortcuts: number[] = [...layout.apps, ...kids(0)];
  const capacity = rows * cols,
    pages = Math.max(1, Math.ceil(shortcuts.length / capacity)),
    screen = Math.min(page, pages - 1);
  function change(id: number, dest: number = -1, batch = false) {
    if (group(id) && inside(dest, id)) return;
    layout.apps = layout.apps.filter((k: number) => k !== id);
    for (const g of groups) g.apps = g.apps.filter((k) => k !== id);
    const item = group(id);
    if (item) {
      if (dest >= 0) item.parent = dest;
      else {
        (group(item.parent ?? 0)?.apps ?? layout.apps).push(...item.apps);
        for (const child of groups)
          if (child.parent === id) child.parent = item.parent ?? 0;
        layout.groups = layout.groups.filter((g: Group) => g !== item);
      }
    } else if (dest === 0) layout.apps.push(id);
    else group(dest)?.apps.push(id);
    if (dest < 0) {
      delete layout.names[id];
      delete alias[id];
    }
    delete desk.slots[id];
    if (batch) return;
    mark([]);
    placeMenu(null);
    edit("");
    dragTo(null);
    update();
  }
  function show(action: string) {
    type(action === "rename" ? display(selected) : "");
    edit(action);
    placeMenu(null);
  }
  function openItem(k: number) {
    placeMenu(null);
    mark([]);
    if (group(k)) openFolder(k);
    else launch(target(k));
  }
  function contextAt(e: React.MouseEvent, id: number) {
    e.preventDefault();
    e.stopPropagation();
    toggle(false);
    select(id);
    if (!many.includes(id)) mark(id < 0 ? [] : [id]);
    const r = area.current!.getBoundingClientRect();
    placeMenu({
      left: clamp(((e.clientX - r.left) * W) / r.width, W - 235),
      top: clamp(((e.clientY - r.top) * H) / r.height, H - 420),
    });
  }
  const positions: number[] = [];
  shortcuts.forEach((key, i) => {
    let slot = desk.slots[key];
    if (
      Number.isInteger(slot) &&
      slot >= 0 &&
      slot < pages * capacity &&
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
  function moveMany(ids: number[], dest: number) {
    if (!ids.length || ids.some((id) => inside(dest, id))) return;
    ids.forEach((id, i) => change(id, dest, i < ids.length - 1));
  }
  function paste() {
    for (const item of clip) {
      let id = 200;
      while (alias[id] != null) id++;
      if (id >= 400) break;
      alias[id] = item.target;
      layout.names[id] = item.label.slice(0, 32);
      (current?.apps ?? layout.apps).push(id);
    }
    update();
  }
  useEffect(() => {
    function hot(e: KeyboardEvent) {
      if (locked || mode || menu || popup || e.repeat) return;
      if (e.ctrlKey && e.code === "Tab") {
        e.preventDefault();
        e.stopImmediatePropagation();
        const list = openFrames;
        if (list.length) {
          const i = list.findIndex((f) => f.key === active);
          wm.open(
            list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length].key,
          );
          render();
        }
        return;
      }
      if (
        e.ctrlKey &&
        e.altKey &&
        ["ArrowRight", "ArrowLeft"].includes(e.code)
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        switchDesk((space + (e.code === "ArrowRight" ? 1 : 2)) % 3);
        return;
      }
      if (
        (active >= 0 && !folder && !context && !many.length) ||
        (e.target as Element).closest("input,textarea,select")
      )
        return;
      const ids = many.length
        ? many
        : context && selected >= 0
          ? [selected]
          : [];
      if (e.ctrlKey && e.code === "KeyC" && ids.length)
        copy(
          ids
            .filter((i) => !group(i))
            .map((i) => ({ target: target(i), label: display(i) })),
        );
      else if (e.ctrlKey && e.code === "KeyV" && clip.length) paste();
      else if (e.key === "Delete" && ids.length) moveMany(ids, -1);
      else if (e.key === "F2" && ids.length === 1) {
        select(ids[0]);
        type(display(ids[0]));
        edit("rename");
      } else return;
      placeMenu(null);
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    window.addEventListener("keydown", hot, true);
    return () => window.removeEventListener("keydown", hot, true);
  });
  function selectBox(e: React.PointerEvent<HTMLDivElement>) {
    toggle(false);
    pop("");
    if (e.button !== 0) return;
    if ((e.target as Element).closest(".frame,.os-tile")) {
      mark([]);
      return;
    }
    if ((e.target as Element).closest("button")) return;
    const el = e.currentTarget,
      r = el.getBoundingClientRect(),
      factor = W / r.width,
      x = (e.clientX - r.left) * factor,
      y = (e.clientY - r.top) * factor;
    el.setPointerCapture(e.pointerId);
    mark([]);
    el.onpointermove = (ev) => {
      const a = (ev.clientX - r.left) * factor,
        b = (ev.clientY - r.top) * factor,
        left = Math.min(a, x),
        top = Math.min(b, y),
        width = Math.abs(a - x),
        height = Math.abs(b - y);
      box({ left, top, width, height });
      mark(
        Array.from(el.querySelectorAll<HTMLElement>(".shortcut"))
          .filter(
            (n) =>
              n.offsetLeft < left + width &&
              n.offsetLeft + n.offsetWidth > left &&
              n.offsetTop < top + height &&
              n.offsetTop + n.offsetHeight > top,
          )
          .map((n) => Number(n.dataset.app)),
      );
    };
    el.onlostpointercapture = () => {
      el.onpointermove = null;
      box(null);
    };
  }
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
          active={active === 8 && !locked && !mode && !folder && !menu}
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
          {d.found.includes(0) && (
            <p>port.log · Для подключения наберите в терминале NIGHT 404</p>
          )}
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
        <Preferences
          frame={wm.frames.find((f) => f.key === 12)}
          {...{ p, update, launch }}
        />
      );
    return contents(k, menu || !!popup || !!mode || !!current || !!context);
  }
  const thumb = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (preview < 0 || !thumb.current) return;
    const win = area.current?.querySelector<HTMLElement>(
      '[data-win="' + preview + '"]',
    );
    if (!win) return;
    const clone = win.cloneNode(true) as HTMLElement;
    clone.removeAttribute("data-win");
    clone.hidden = false;
    clone.inert = true;
    clone.className = "frame";
    clone.removeAttribute("data-min");
    clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    Object.assign(clone.style, {
      left: "0",
      top: "0",
      transformOrigin: "top left",
      animation: "none",
      transition: "none",
      transform:
        "scale(" +
        Math.min(
          246 / parseFloat(win.style.width),
          148 / parseFloat(win.style.height),
        ) +
        ")",
    });
    thumb.current.replaceChildren(clone);
  }, [preview]);
  const wins = p.stats.reduce((s: number, v: any) => s + v.wins, 0);
  return (
    <>
      <div
        className="desk"
        onContextMenu={(e) => {
          if ((e.target as Element).closest(".frame,button")) return;
          contextAt(e, -1);
        }}
        inert={locked}
        ref={area}
        onPointerDown={selectBox}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (drag === null) return;
          let r = area.current!.getBoundingClientRect(),
            slot =
              clamp(
                Math.floor((((e.clientX - r.left) * W) / r.width - 12) / pitch),
                cols - 1,
              ) *
                rows +
              clamp(
                Math.floor((((e.clientY - r.top) * H) / r.height - 12) / step),
                rows - 1,
              );
          slot += screen * capacity;
          const moving = many.includes(shortcuts[drag])
            ? [shortcuts[drag], ...many.filter((id) => id !== shortcuts[drag])]
            : [shortcuts[drag]];
          moving.forEach((id, j) => {
            const index = shortcuts.indexOf(id);
            if (index < 0) return;
            const dest = screen * capacity + ((slot + j) % capacity),
              other = positions.indexOf(dest);
            if (other >= 0) positions[other] = positions[index];
            positions[index] = dest;
          });
          shortcuts.forEach((key, i) => (desk.slots[key] = positions[i]));
          dragTo(null);
          update();
        }}
      >
        <div
          className="scenery"
          style={{
            backgroundImage: "url(" + (u.image || backgrounds[d.wall]) + ")",
          }}
        />
        {!d.dry && u.live !== "off" && (
          <>
            <div className={u.live === "grid" ? "live-grid" : u.live} />
            {u.live === "rain" && <div className="meteor" />}
          </>
        )}
        {rect && <div className="marquee" style={rect} />}
        {!u.hide &&
          shortcuts.map((k, i) => {
            let Icon = glyph(k),
              slot = positions[i] - screen * capacity;
            if (slot < 0 || slot >= capacity) return null;
            return (
              <button
                key={k}
                className={"shortcut" + (many.includes(k) ? " picked" : "")}
                data-tour={
                  (p.tour === "library" && k === 1) ||
                  (p.tour === "shop" && k === 14) ||
                  undefined
                }
                data-app={k}
                style={
                  {
                    width: pitch - 2,
                    maxHeight: step - 1,
                    "--icon": [40, H < 560 ? 44 : 56, 68][u.size] + "px",
                    left: 12 + Math.floor(slot / rows) * pitch,
                    top: 12 + (slot % rows) * step,
                    "--tint": tint[i % tint.length],
                  } as any
                }
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", display(k));
                  dragTo(i);
                }}
                onDragEnd={() => dragTo(null)}
                title={display(k)}
                onContextMenu={(e) => contextAt(e, k)}
                onDrop={(e) => {
                  if (
                    group(k) &&
                    drag !== null &&
                    !inside(k, shortcuts[drag])
                  ) {
                    e.preventDefault();
                    e.stopPropagation();
                    moveMany(
                      many.includes(shortcuts[drag]) ? many : [shortcuts[drag]],
                      k,
                    );
                  }
                }}
                onClick={(e) => {
                  if (e.ctrlKey || e.shiftKey) {
                    select(k);
                    mark(
                      many.includes(k)
                        ? many.filter((i) => i !== k)
                        : [...many, k],
                    );
                  } else openItem(k);
                }}
              >
                <span>
                  <Icon />
                  {k === 9 && !!newMail && <em>{newMail}</em>}
                </span>
                <div className="shortcut-name">{display(k)}</div>
              </button>
            );
          })}
        {pages > 1 && (
          <div className="desk-pages">
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                className={screen === i ? "active" : ""}
                onClick={() => {
                  mark([]);
                  setPage(i);
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
        <Tiles
          {...{
            W,
            H,
            p,
            clock,
            level,
            wins,
            daily,
            tasks,
            names,
            update,
            launch,
          }}
          frames={openFrames.length}
        />
        {active < 0 &&
          !locked &&
          !menu &&
          !popup &&
          !context &&
          !mode &&
          !current && <DesktopTour {...{ p, launch, start, update, names }} />}
        {wm.frames.map((f) => {
          let k = f.key,
            Icon = icon(k),
            w = f.max ? W : Math.min(W, f.w),
            h = f.max ? H : Math.min(H, f.h),
            x = f.max ? 0 : clamp(f.x, W - w),
            y = f.max ? 0 : clamp(f.y, H - h);
          function grab(e: React.PointerEvent, scale = false) {
            if (e.button !== 0 || (e.target as Element).closest("button"))
              return;
            let node = e.currentTarget as HTMLElement;
            node.setPointerCapture(e.pointerId);
            let factor = W / area.current!.getBoundingClientRect().width;
            let moved = false;
            node.onpointermove = (ev) => {
              let dx = (ev.clientX - e.clientX) * factor,
                dy = (ev.clientY - e.clientY) * factor;
              if (!moved && Math.hypot(dx, dy) < 5) return;
              if (f.max) {
                const bounds = area.current!.getBoundingClientRect();
                f.max = false;
                f.w = w = Math.min(f.w, W * 0.82);
                f.h = h = Math.min(f.h, H * 0.83);
                x = (e.clientX - bounds.left) * factor * (1 - w / W);
                y = 0;
              }
              moved = true;
              if (scale) {
                f.w = Math.max(475, Math.min(W - x, w + dx));
                f.h = Math.max(290, Math.min(H - y, h + dy));
              } else {
                f.x = clamp(x + dx, W - w);
                f.y = clamp(y + dy, H - h);
              }
              render();
            };
            node.onlostpointercapture = () => {
              node.onpointermove = null;
            };
            node.onpointerup = (ev) => {
              if (scale || !moved) return;
              const bounds = area.current!.getBoundingClientRect(),
                rx = (ev.clientX - bounds.left) * factor,
                ry = (ev.clientY - bounds.top) * factor;
              if (rx < 22 || rx > W - 22)
                snap(rx > W / 2, ry < H * 0.22 ? 1 : ry > H * 0.78 ? 2 : 0);
              else if (ry < 8) maximize();
            };
          }
          function snap(right: boolean, half = 0) {
            f.max = false;
            f.w = Math.floor(W / 2);
            f.h = half ? Math.floor(H / 2) : H;
            f.x = right ? W - f.w : 0;
            f.y = half === 2 ? H - f.h : 0;
            render();
          }
          function maximize() {
            if (f.max) {
              f.w = Math.min(f.w, W * 0.82);
              f.h = Math.min(f.h, H * 0.83);
              f.x = clamp(f.x, W - f.w);
              f.y = clamp(f.y, H - f.h);
            }
            f.max = !f.max;
            if (f.max) f.pin = false;
            render();
          }
          return (
            <section
              key={k}
              data-win={k}
              data-max={f.max}
              className={"frame " + (active === k ? "front" : "")}
              hidden={f.space !== space}
              inert={f.min}
              aria-hidden={f.min}
              data-min={f.min}
              style={{
                left: x,
                top: y,
                width: w,
                height: h,
                zIndex: f.z + (f.pin ? 5000 : 0),
              }}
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
                  title="Поверх окон"
                  className={f.pin ? "active" : ""}
                  onClick={() => {
                    if (!f.pin && f.max) maximize();
                    f.pin = !f.pin;
                    render();
                  }}
                >
                  <Pin />
                </button>
                <button title="Прикрепить слева" onClick={() => snap(false)}>
                  <PanelLeft />
                </button>
                <button title="Прикрепить справа" onClick={() => snap(true)}>
                  <PanelRight />
                </button>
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
      {(current || mode) && (
        <div
          className="desk-shade"
          onClick={() => {
            edit("");
            mark([]);
            openFolder(0);
          }}
        >
          <section
            role="dialog"
            className="desk-box"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              title="Закрыть панель"
              style={{ float: "right" }}
              onClick={() => {
                mark([]);
                mode ? edit("") : openFolder(0);
              }}
            >
              <X />
            </button>
            {mode === "add" ? (
              <>
                <h2>Добавить ярлык</h2>
                <p>{current?.name ?? "Рабочий стол"}</p>
                <div className="desk-list">
                  {available
                    .filter((k) => !(current?.apps ?? layout.apps).includes(k))
                    .map((k) => {
                      const Icon = icon(k);
                      const origin =
                        groups.find((g) => g.apps.includes(k))?.name ??
                        (layout.apps.includes(k) ? "Рабочий стол" : "");
                      return (
                        <button key={k} onClick={() => change(k, folder)}>
                          <Icon />
                          {display(k)}
                          {origin && <small>Из «{origin}»</small>}
                        </button>
                      );
                    })}
                </div>
              </>
            ) : mode === "move" ? (
              <>
                <h2>Переместить · {display(selected)}</h2>
                {folder !== 0 && (
                  <button onClick={() => moveMany(many, 0)}>
                    На рабочий стол
                  </button>
                )}
                {groups
                  .filter(
                    (g) =>
                      g.id !== folder && !many.some((k) => inside(g.id, k)),
                  )
                  .map((g) => (
                    <button key={g.id} onClick={() => moveMany(many, g.id)}>
                      {g.name}
                    </button>
                  ))}
              </>
            ) : mode ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim()) return;
                  if (mode === "create") {
                    let id = 100;
                    while (group(id)) id++;
                    groups.push({
                      id,
                      name: draft.trim(),
                      apps: [],
                      parent: folder,
                    });
                  } else {
                    const g = group(selected);
                    if (g) g.name = draft.trim();
                    else layout.names[selected] = draft.trim();
                  }
                  edit("");
                  update();
                }}
              >
                <h2>{mode === "create" ? "Создать папку" : "Переименовать"}</h2>
                <input
                  aria-label="Название"
                  maxLength={32}
                  autoFocus
                  value={draft}
                  onChange={(e) => type(e.target.value)}
                />
                <button disabled={!draft.trim()}>Сохранить</button>
              </form>
            ) : (
              current && (
                <>
                  <h2>{current.name}</h2>
                  <button
                    onClick={() => {
                      mark([]);
                      openFolder(current.parent ?? 0);
                    }}
                  >
                    ↑ Назад
                  </button>
                  <button
                    disabled={groups.length >= 32}
                    onClick={() => show("create")}
                  >
                    Создать папку
                  </button>
                  <button onClick={() => show("add")}>
                    <Plus />
                    Добавить ярлык
                  </button>
                  <div className="desk-list">
                    {[...current.apps, ...kids(folder)].map((k) => {
                      const Icon = glyph(k);
                      return (
                        <button
                          key={k}
                          onContextMenu={(e) => contextAt(e, k)}
                          onClick={(e) => {
                            if (e.ctrlKey) {
                              select(k);
                              mark(
                                many.includes(k)
                                  ? many.filter((i) => i !== k)
                                  : [...many, k],
                              );
                            } else openItem(k);
                          }}
                          className={many.includes(k) ? "active" : ""}
                        >
                          <Icon />
                          {display(k)}
                        </button>
                      );
                    })}
                  </div>
                </>
              )
            )}
          </section>
        </div>
      )}
      {context && (
        <div
          className="desk-menu"
          style={{ ...context, top: context.top + (u.top ? 56 : 0) }}
        >
          {selected >= 0 ? (
            <>
              <button onClick={() => openItem(selected)}>Открыть</button>
              <button onClick={() => show("rename")}>Переименовать</button>
              {group(selected) && !owns(p, "icons") && (
                <button onClick={() => launch(12, 3)}>
                  Значки папок · 45 DC
                </button>
              )}{" "}
              {group(selected) && owns(p, "icons") && (
                <div className="folder-symbol">
                  {[FolderOpen, Folder, Archive, Heart, Star, Boxes].map(
                    (Icon, i) => (
                      <button
                        key={i}
                        title={"Значок " + (i + 1)}
                        onClick={() => {
                          group(selected)!.icon = i;
                          placeMenu(null);
                          update();
                        }}
                      >
                        <Icon />
                      </button>
                    ),
                  )}
                </div>
              )}
              {groups.length > 0 && (
                <button onClick={() => show("move")}>Переместить</button>
              )}
              {!group(selected) &&
                (target(selected) < 20 || target(selected) >= 37) && (
                  <button
                    onClick={() => {
                      pin(target(selected));
                      placeMenu(null);
                    }}
                  >
                    {pins.includes(target(selected))
                      ? "Открепить"
                      : "На панель задач"}
                  </button>
                )}
              <button onClick={() => moveMany(many, -1)}>
                {many.length > 1
                  ? "Убрать выбранные (" + many.length + ")"
                  : group(selected)
                    ? "Расформировать папку"
                    : "Удалить ярлык"}
              </button>
            </>
          ) : (
            <>
              <button onClick={() => show("add")}>
                <Plus />
                Добавить ярлык
              </button>
              <button
                disabled={groups.length >= 32}
                onClick={() => show("create")}
              >
                <FolderPlus />
                Создать папку
              </button>
              <button onClick={() => launch(12)}>
                <Wallpaper />
                Персонализация
              </button>

              <button
                onClick={() => {
                  u.hide = !u.hide;
                  placeMenu(null);
                  mark([]);
                  update();
                }}
              >
                {u.hide ? "Показать значки" : "Скрыть значки"}
              </button>
              <button onClick={() => launch(16)}>
                <Cpu />
                Майнинг · {p.rig.running ? "вкл" : "выкл"}
              </button>
              <button
                onClick={() => {
                  desk.slots = {};
                  placeMenu(null);
                  update();
                }}
              >
                Выровнять значки
              </button>
            </>
          )}{" "}
        </div>
      )}
      {menu && (
        <div
          className="launcher"
          onKeyDown={(e) => {
            const target = e.target as HTMLElement;
            if (
              target.tagName !== "BUTTON" ||
              !["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(
                e.key,
              )
            )
              return;
            e.preventDefault();
            e.stopPropagation();
            const buttons = Array.from(
              e.currentTarget.querySelectorAll("button"),
            );
            const j =
              buttons.indexOf(target as HTMLButtonElement) +
              ({ ArrowDown: 2, ArrowUp: -2, ArrowLeft: -1, ArrowRight: 1 }[
                e.key
              ] || 0);
            if (j < 0) e.currentTarget.querySelector("input")?.focus();
            else buttons[Math.min(j, buttons.length - 1)]?.focus();
          }}
        >
          <b>
            {p.name} · LVL {level}
          </b>
          <input
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                toggle(false);
                search("");
                e.stopPropagation();
              }
              if (e.key === "Enter" || e.key === "ArrowDown") {
                const first =
                  e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(
                    "button",
                  );
                if (e.key === "Enter") first?.click();
                else first?.focus();
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            className="system-search"
            aria-label="Поиск приложений"
            placeholder="Поиск приложений…"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="os-sections">
            {["Все", "Избранное", "Недавние"].map((v) => (
              <label key={v} className={recent === v ? "chosen" : ""}>
                <input
                  type="radio"
                  name="section"
                  checked={recent === v}
                  onChange={() => section(v)}
                />
                {v}
              </label>
            ))}
          </div>
          <small className="empty-start">
            {query
              ? "Приложения не найдены"
              : recent === "Избранное"
                ? "Закрепите приложение правой кнопкой мыши"
                : "Пока здесь пусто"}
          </small>
          {(query || recent === "Все"
            ? [37, 38, 39, ...titles.map((_, i) => i)]
            : recent === "Избранное"
              ? pins
              : (u.recent as number[])
          )
            .map((i: number) => [title(i), i] as const)

            .filter(
              ([v, i]) =>
                i !== 17 &&
                (
                  v +
                  (i === 38
                    ? " дом квартира биржа инвентарь торговля"
                    : i === 39
                      ? " музыка радио эфир"
                      : i === 37
                        ? " чат арена дуэли друзья сообщения"
                        : i === 6
                          ? " группировка фракция чат рекорды"
                          : "") +
                  (i === 12
                    ? " обои темы виджеты аватар фон оформление курсор панель задач"
                    : "")
                )
                  .toLowerCase()
                  .includes(query.trim().toLowerCase()),
            )
            .map(([v, i]) => {
              let Icon = icon(i);
              return (
                <button
                  key={i}
                  title={
                    pins.includes(i) ? "ПКМ · Открепить" : "ПКМ · Закрепить"
                  }
                  onContextMenu={(e) => {
                    e.preventDefault();
                    pin(i);
                  }}
                  onClick={() =>
                    launch(
                      i,
                      i === 6
                        ? Number(/груп|фрак|чат|рекорд/i.test(query))
                        : i === 12
                          ? /обои|фон/i.test(query)
                            ? 1
                            : /проф|аватар/i.test(query)
                              ? 2
                              : /курсор|панель/i.test(query)
                                ? 3
                                : /виджет/i.test(query)
                                  ? 4
                                  : 0
                          : undefined,
                    )
                  }
                >
                  <Icon />
                  {pins.includes(i) && <Pin />}
                  {v}
                </button>
              );
            })}
        </div>
      )}
      {(!p.tour || ["skipped", "done"].includes(p.tour)) &&
        !p.quiet &&
        !locked &&
        !menu &&
        active < 0 &&
        !popup &&
        !context &&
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
      {preview >= 0 && openFrames.some((v) => v.key === preview) && (
        <div className="os-preview" aria-hidden="true">
          <div ref={thumb} />
          {title(preview)}
        </div>
      )}
      {popup && (
        <div className="os-popup">
          {popup === "space" ? (
            <>
              <h3>Рабочие столы</h3>
              {[0, 1, 2].map((i) => (
                <button
                  key={i}
                  className={space === i ? "active" : ""}
                  onClick={() => switchDesk(i)}
                >
                  Стол {i + 1} · окон{" "}
                  {wm.frames.filter((f) => f.space === i).length}
                </button>
              ))}
              <p>Ctrl + Alt + ← / →</p>
            </>
          ) : popup === "calendar" ? (
            <>
              <Calendar {...{ p, clock }} />
              <p>Подчёркнуты дни с партиями</p>
            </>
          ) : (
            <>
              <h3>Быстрые настройки</h3>
              <label>
                Громкость · {p.volume}%
                <input
                  type="range"
                  value={p.volume}
                  onChange={(e) => {
                    p.volume = +e.target.value;
                    update();
                  }}
                />
              </label>
              <button
                onClick={() => {
                  p.rig.running = !p.rig.running;
                  update();
                }}
              >
                Майнинг · {p.rig.running ? "вкл" : "выкл"}
              </button>
              <button onClick={() => launch(12)}>Персонализация</button>
              <button onClick={() => launch(6, 1)}>Группировка</button>
              <button onClick={() => launch(37)}>DARKCHAT</button>
              <button onClick={() => launch(38)}>DARKHOME</button>
              <button onClick={() => launch(39)}>DARKWAVE</button>
              <button onClick={() => launch(7)}>Все настройки</button>
            </>
          )}
        </div>
      )}
      <div className="taskbar" inert={locked || !!mode || !!current}>
        <button
          className="brand"
          onClick={() => {
            pop("");
            search("");
            section("Все");
            toggle(!menu);
          }}
          title="Пуск"
        >
          <PanelsTopLeft /> DARKNET
        </button>
        <button
          title={
            openFrames.some((f) => f.desktopHidden) &&
            openFrames.every((f) => f.min)
              ? "Восстановить окна"
              : "Показать рабочий стол"
          }
          onClick={() => {
            toggle(false);
            pop("");
            peek(-1);
            wm.hide();
            update();
          }}
        >
          <Monitor />
        </button>
        <button
          title="Рабочие столы"
          onClick={() => {
            toggle(false);
            pop(popup === "space" ? "" : "space");
          }}
        >
          <Layers />
          {space + 1}
        </button>
        <div className="tabs">
          {pins.map((k, i) => {
            const Icon = icon(k),
              win = openFrames.find((f) => f.key === k);
            return (
              <button
                key={"pin" + k}
                draggable
                data-tab={win?.key}
                className={"fixed-app" + (active === k ? " active" : "")}
                onMouseEnter={() => {
                  if (win) peek(k);
                }}
                onMouseLeave={() => peek(-1)}
                onAuxClick={(e) => {
                  if (win && e.button === 1) {
                    wm.close(k);
                    peek(-1);
                    update();
                  }
                }}
                title={title(k)}
                onDragStart={(e) => e.dataTransfer.setData("app-pin", "" + i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const from = e.dataTransfer.getData("app-pin");
                  if (from !== "" && pins[+from] !== undefined) {
                    pins.splice(i, 0, ...pins.splice(+from, 1));
                    update();
                  }
                }}
                onClick={() => {
                  peek(-1);
                  if (win && active === k) {
                    win.min = true;
                    toggle(false);
                    update();
                  } else launch(k);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  pin(k);
                }}
              >
                <Icon />
                {win && <span>{title(k)}</span>}
              </button>
            );
          })}
          {openFrames
            .filter((f) => !pins.includes(f.key))
            .map((f) => {
              let Icon = icon(f.key);
              return (
                <button
                  key={f.key}
                  data-tab={f.key}
                  draggable
                  onMouseEnter={() => peek(f.key)}
                  onMouseLeave={() => peek(-1)}
                  onDragStart={(e) =>
                    e.dataTransfer.setData("app-tab", "" + f.key)
                  }
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    let k = e.dataTransfer.getData("app-tab");
                    if (k === "") return;
                    const i = wm.frames.findIndex((v) => v.key === +k);
                    if (i >= 0) {
                      wm.frames.splice(
                        wm.frames.indexOf(f),
                        0,
                        ...wm.frames.splice(i, 1),
                      );
                      render();
                    }
                  }}
                  onAuxClick={(e) => {
                    if (e.button === 1) {
                      wm.close(f.key);
                      peek(-1);
                      update();
                    }
                  }}
                  title={title(f.key)}
                  className={active === f.key ? "active" : ""}
                  onClick={() => {
                    toggle(false);
                    peek(-1);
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
        <MiniWave launch={launch} />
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
        <div className="system-tray">
          <button
            title="Майнинг"
            className={p.rig.running ? "active" : ""}
            onClick={() => launch(16)}
          >
            <Cpu />
          </button>
          <button
            className={p.diskActivity > Date.now() ? "disk-light" : ""}
            title="Дисковод A:"
            onClick={() => launch(15)}
          >
            <Save />
          </button>
          <button title="Сменить аккаунт" onClick={signOut}>
            <LogOut />
            <span>{login}</span>
          </button>
        </div>
        <button title="Полный экран" onClick={fullscreen}>
          <Maximize />
        </button>
        <button title="Уведомления" onClick={() => launch(11)}>
          <Bell />
          {!!unread && <em>{unread}</em>}
        </button>
        <button
          title="Быстрые настройки"
          onClick={() => {
            toggle(false);
            pop(popup === "quick" ? "" : "quick");
          }}
        >
          <Settings2 />
        </button>
        <button
          title="Календарь"
          onClick={() => {
            toggle(false);
            pop(popup === "calendar" ? "" : "calendar");
          }}
        >
          {clock.toLocaleTimeString("ru-RU", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </button>
      </div>
    </>
  );
}
