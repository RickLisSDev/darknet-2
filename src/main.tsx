import { listen } from "@tauri-apps/api/event";
import { audioState, broadcast } from "./Wave";
import { modules } from "./economy";
import { setPeriod } from "./economy";
import { eventTitle } from "./DarkChat";
import { upload } from "./Vault";
import { available } from "./FactionPanel";
import { FactionPanel, syncFaction } from "./FactionPanel";
import { FirstGame, FirstMove, Guide, guided, step, skip } from "./Tour";
import { stageGame } from "./stages";
import { LevelPicker } from "./LevelPicker";
import "./arcade.css";
import { systemState } from "./virtual";
import { Darkfox } from "./Darkfox";
import { Cad } from "./Cad";

import { Market, Doc, Art } from "./Bazaar";
import { Miner } from "./Market";
import { initialRig, rank, tick } from "./economy";
import { Startup } from "./Startup";
import { Login } from "./Login";
import { Exchange } from "./FileManager";
import { LogicBoard } from "./LogicBoard";
import { GAME_COUNT } from "./logic-games";
import { browserSignIn, browserSave } from "./browser-accounts";
import { Crown, SunMoon } from "lucide-react";
import "./system.css";
import { newRound } from "./variants";
import { Options, Sudoku, Puzzle as Jigsaw } from "./Extras";
import { speak, greet, mission } from "./Nexus";
import "./extras.css";
import { Desktop, wm, desktopState, notify, chapter } from "./Desktop";
import { validate } from "./profile";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  House,
  Gamepad2,
  Map,
  Target,
  Trophy,
  ChartColumn,
  Settings,
  User,
  ChevronRight,
  ArrowLeft,
  Play,
  Check,
  Grid3x3,
  FlaskConical,
  Puzzle,
  Bomb,
  Copy,
  Network,
  LayoutGrid,
  Layers,
  Route,
  Blocks,
  KeyRound,
  ScanLine,
  Box,
  Workflow,
  Sun,
  Radio,
} from "lucide-react";
import "@fontsource/jetbrains-mono/cyrillic-400.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/orbitron/latin-900.css";
import "./style.css";
import "./desktop.css";
import "./network.css";
import "./cad.css";
import "./sites.css";
import "./os.css";
import "./motion.css";
import { styles, accents, normalizeAppearance } from "./appearance";
import { defaults } from "./Workbench";
import { art } from "./art";
import { Board, time } from "./Play";
import { game, range } from "./engine";
const names = [
  "Neural Grid",
  "Biohazard",
  "Fragment",
  "Minefield",
  "Memory Leak",
  "Network",
  "Data Shift",
  "Overflow",
  "Serpent",
  "Block Drop",
  "Cipher",
  "Laser Core",
  "Firewall",
  "Spectrum",
  "Blackout",
  "Танго",
  "Ферзи",
];
const desc = [
  "Судоку",
  "Колбочки",
  "Пазлы",
  "Сапёр",
  "Поиск пар",
  "Сеть",
  "Пятнашки",
  "Слияние чисел",
  "Змейка",
  "Падающие блоки",
  "Кодовый замок",
  "Лазеры",
  "Ящики",
  "Цветные линии",
  "Выключатели",
  "Солнца и луны",
  "Ферзи по цветным областям",
];
const icons = [
  Grid3x3,
  FlaskConical,
  Puzzle,
  Bomb,
  Copy,
  Network,
  LayoutGrid,
  Layers,
  Route,
  Blocks,
  KeyRound,
  ScanLine,
  Box,
  Workflow,
  Sun,
  SunMoon,
  Crown,
];
const labels = [
  "Главная",
  "Все игры",
  "Кампания",
  "Задания",
  "Достижения",
  "Статистика",
  "Профиль",
  "Настройки",
];
const nav = [House, Gamepad2, Map, Target, Trophy, ChartColumn, User, Settings];
const shades = [
  "#46f8be",
  "#bd8aff",
  "#51cfff",
  "#ff6d93",
  "#ffb96a",
  "#6d98ff",
];
const story = [
  "В эфире старого порта появился сигнал. Восстановите три фрагмента передачи.",
  "Сигнал ведёт в архив. Верните питание и соберите карту тоннелей.",
  "Под городом работает забытая фабрика. Запустите конвейер.",
  "На крыше башни мигает аварийный маяк. Найдите источник помех.",
  "Город готов вернуться в эфир. Подключите последние терминалы.",
];
const sectors = [
  "Нулевой порт",
  "Архив теней",
  "Нижний город",
  "Башня Эхо",
  "Ядро",
];
const fresh = () => ({
  version: 2,
  library: [],
  system: systemState(),
  rig: initialRig(),
  starter: true,
  awards: [],
  friends: Object.create(null),
  stars: {},
  cleared: {} as Record<number, number[]>,
  gallery: [],
  messages: [],
  quest: "",
  desk: desktopState(),
  name: "Operator",
  avatar: 0,
  xp: 0,
  credits: 0,
  owned: [],
  theme: 0,
  glow: 55,
  fx: true,
  scale: 100,
  volume: 22,
  panicKey: "F8",
  keys: ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"],
  games: {},
  stats: names.map(() => ({ wins: 0, loss: 0, best: 0, sec: 0, score: 0 })),
  history: [],
  daily: {},
  pic: "",
  last: 0,
  night: false,
  clean: false,
  quick: false,
});
let p: any = fresh(),
  error = "",
  clock = new Date(),
  confirming = "",
  binding = -1;
let account = "",
  switching = false,
  storeTarget = -1;
let sound = new Audio("/click.wav"),
  queue = Promise.resolve();
let writeGeneration = 0;
function save() {
  if (!account) return;
  const ui = p.desk.ui;
  if (ui) {
    if (ui.last != null && ui.last !== p.credits)
      ui.log = [
        [new Date().toLocaleTimeString("ru-RU"), p.credits - ui.last],
        ...ui.log,
      ].slice(0, 20);
    ui.last = p.credits;
  }
  const login = account,
    data = JSON.stringify(p);
  const generation = ++writeGeneration;
  queue = queue
    .catch(() => {})
    .then(async () => {
      if (generation !== writeGeneration) return;
      if (isTauri()) await invoke("save", { data, login });
      else browserSave(login, data);
    })
    .catch(() => {
      error = "Не удалось сохранить прогресс";
      render();
      throw Error(error);
    });
  void queue.catch(() => {});
}
function day() {
  return clock.toLocaleDateString("sv-SE");
}
function tasks() {
  const targets = [...p.library].sort((a, b) => a - b);
  if (!targets.length) return [];
  let k = Math.floor(Date.parse(day()) / 86400000);
  return targets
    .slice(0, Math.min(3, targets.length))
    .map((_, i) => targets[(k + i) % targets.length]);
}
function level() {
  return Math.min(100, 1 + Math.floor(p.xp / 150));
}
function badges() {
  let total = p.stats.reduce((s: number, v: any) => s + v.wins, 0);
  return [
    ...names.flatMap((name, i) =>
      [1, 5, 20].map((v) => [
        name + " × " + v,
        "Победы в игре «" + desc[i] + "»",
        p.stats[i].wins >= v,
        v === 1 ? 0 : v === 5 ? 1 : 2,
      ]),
    ),
    ["Hello World", "Первая победа", !!total, 0],
    ["Brain.exe", "Сложное судоку без подсказок", p.clean, 2],
    ["Химик", "50 побед в колбочках", p.stats[1].wins >= 50, 3],
    ["Без права на ошибку", "Сапёр за 30 секунд", p.quick, 1],
    [
      p.night ? "404 Sleep Not Found" : "???",
      p.night ? "Запуск ночью" : "Скрытое достижение",
      p.night,
      1,
      "night",
    ],
    ["Root Access", "Достичь уровня 76", level() >= 76, 3],
    [
      "Системный администратор",
      "Победить во всех играх",
      p.stats.every((v: any) => v.wins),
      3,
    ],
  ];
}
const rarities = [
  ["Обычное", "#bac6d8", 15],
  ["Редкое", "#6dbfff", 45],
  ["Эпическое", "#c993ff", 120],
  ["Легендарное", "#ffd77d", 300],
] as const;
const gamePrice = (id: number) =>
  [120, 160, 200][id % 3] * (p.rig.levels.broker ? 0.75 : 1);
function update(id = wm.game) {
  if (!account || switching) return;
  const balanceBefore = p.credits;
  let g = p.games[id];
  if (g?.status && !g.done) {
    let previous = chapter(p),
      oldLevel = level();
    let record = p.stats[id].best;
    g.done = true;
    let s = p.stats[id],
      win = g.status > 0;
    s.score = Math.max(s.score, g.score);
    if (win) {
      if (p.tour === "play" && p.tourGame === id) {
        step(p, "reward");
        p.tourWinner = id;
      }
      s.wins++;
      if (g.stage) {
        const done = (p.cleared[id] ??= []);
        if (!done.includes(g.stage)) done.push(g.stage);
      }
      s.best = s.best ? Math.min(s.best, g.sec || 1) : g.sec || 1;
      if (id === 0 && g.l >= 3 && !g.hints) p.clean = true;
      if (id === 3 && g.sec <= 30) p.quick = true;
      let bonus = 0;
      if (tasks().includes(id)) {
        let d = (p.daily[day()] ??= []);
        if (!d.includes(id)) {
          d.push(id);
          bonus =
            tasks().length === 3 && tasks().every((i) => d.includes(i))
              ? 100
              : 25;
        }
      }
      g.reward =
        20 +
        g.l * 5 +
        bonus +
        5 * rank(p.rig, "pulse") +
        (bonus ? 10 * rank(p.rig, "lens") : 0) +
        (!g.hints ? 20 * rank(p.rig, "bounty") : 0);
      p.credits += g.reward;
      g.xpReward = Math.round(
        (50 + g.l * 10) * (1 + 0.2 * rank(p.rig, "cortex")),
      );
      p.xp += g.xpReward;

      if (id === 1) {
        g.rating = g.hints ? 1 : g.moves <= (g.par ?? g.moves) ? 3 : 2;
        if (g.level)
          p.stars[g.level] = Math.max(p.stars[g.level] || 0, g.rating);
      }
      if (id === mission(day(), p.library) && p.quest !== day()) {
        p.quest = day();
        p.credits += 60;
        g.reward += 60;
      }
    } else s.loss++;
    speak(
      p,
      win
        ? (record && g.sec < record
            ? "Новый рекорд! " + time(g.sec) + " вместо " + time(record) + ". "
            : "Отличная работа! ") +
            names[id] +
            " · +" +
            g.reward +
            " DC." +
            (chapter(p) > previous
              ? " Сектор восстановлен. Проверь почту."
              : "")
        : "Не вышло в " + names[id] + ". Система цела, попробуем ещё?",
    );

    notify(
      p,
      names[id] +
        (win ? " · Победа! +" + g.reward + " DC" : " · Партия завершена"),
      5,
    );
    if (level() > oldLevel) notify(p, "Новый уровень " + level(), 6);
    if (chapter(p) > previous) notify(p, "Новое письмо · сектор пройден", 9);
    if (win && p.faction != null)
      void pulse({ type: "win", game: id, clean: !g.hints });
    p.history.unshift({ id, date: day(), win, sec: g.sec });
    p.history.length = Math.min(100, p.history.length);
  }
  for (const [name, , earned, rarity, code] of badges()) {
    const key = String(code ?? name);
    if (!earned || p.awards.includes(key)) continue;
    p.awards.push(key);
    const reward = rarities[Number(rarity)][2];
    p.credits += reward;
    notify(p, "Достижение «" + name + "» · +" + reward + " DC", 4);
  }
  if (
    p.tour === "reward" &&
    id === p.tourWinner &&
    g?.status > 0 &&
    p.credits > balanceBefore
  )
    g.tourIncome = p.credits - balanceBefore;
  save();
  render();
}
let panic = false;
function go(k: number, lookTab?: number) {
  if (p.tour === "welcome") step(p, "skipped");
  if (guided(p)) {
    if (k === 14 && p.starter && p.tour !== "play") step(p, "shop");
    if (k >= 20 && p.library.includes(k - 20)) {
      step(p, "play");
      p.tourGame = k - 20;
    }
  }
  wm.open(k, lookTab);
  binding = -1;
  confirming = "";
  update();
}
function start(i: number, l?: number, config?: any) {
  if (!names[i]) return;
  if (!p.library.includes(i)) {
    storeTarget = i;
    go(14);
    return;
  }
  if (p.tour === "reward") step(p, "done");
  if (p.tour === "shop" && !p.starter) wm.close(14);
  p.last = i;
  if (
    !p.games[i] ||
    l !== undefined ||
    (p.games[i].done &&
      !p.games[i].diskAuthor &&
      !wm.frames.some((f) => f.key === i + 20))
  ) {
    let c = config ?? p.games[i] ?? {};
    let difficulty =
      i === 1 && c.level
        ? Math.min(4, Math.floor(c.level / 200))
        : i === 0 && c.mode === 3
          ? 2
          : i === 2
            ? Math.min(4, Math.floor((c.size || 0) / 2))
            : (l ?? c.l ?? 0);
    const stage =
      config !== undefined
        ? i === 1
          ? config.level
          : config.stage
        : !p.games[i]
          ? 1
          : c.stage
            ? Math.min(1000, c.stage + Number(l === undefined && c.status > 0))
            : 0;
    p.games[i] = stage
      ? stageGame(i, stage)
      : newRound(i, difficulty, c, day());
    p.games[i].uid = Date.now();
  }
  go(20 + i);
}
function fullscreen() {
  if (isTauri()) {
    let w = getCurrentWindow();
    w.isFullscreen().then((f) => w.setFullscreen(!f));
  } else if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}
function Card({ i }: any) {
  let s = p.stats[i],
    g = p.games[i];
  return (
    <button
      className="card"
      style={{ "--tone": shades[i % 6] } as any}
      onClick={() => start(i)}
    >
      <Art pic={i} />
      <span className="info">
        <small>{p.cleared[i]?.length ?? 0} / 1000</small>
        <strong>{names[i]}</strong>
        <span>{desc[i]}</span>
      </span>
      <ChevronRight className="chev" />
      <footer>
        {g && !g.done
          ? "В игре · " + time(g.sec)
          : s.wins
            ? "Рекорд " + time(s.best)
            : "Новая игра"}
        <span>{s.wins} ★</span>
      </footer>
    </button>
  );
}
function App() {
  const ui = (p.desk.ui ??= defaults());
  const lvl = level(),
    rank = [
      "Guest",
      "User",
      "Operator",
      "Netrunner",
      "Ghost",
      "Architect",
      "Root",
      "Darknet Legend",
    ][[6, 11, 21, 36, 51, 76, 100, 101].findIndex((x) => lvl < x)];
  let id = wm.game,
    done = (i: number) => p.stats[i].wins > 0,
    sector = sectors.findIndex(
      (_, j) => !range(3).every((k) => done(j * 3 + k)),
    ),
    daily = p.daily[day()] || [],
    ach = badges();
  function contents(page: number, menu: boolean) {
    if (page >= 37 && page <= 39) {
      const current = p;
      return (
        <FactionPanel
          messenger={page}
          {...{
            p,
            login: account,
            update,
            names,
            active: wm.active === page && !panic,
            receive: (d: any, h: string) => {
              if (current === p) receive(d, h);
            },
          }}
        />
      );
    }
    let id = page - 20,
      g = p.games[id];
    if (g) {
      let choices = [0, 1, 2, 3, 5, 6, 8, 9, 11, 13, 14].includes(id)
        ? 5
        : id === 12
          ? 3
          : 1;
      return (
        <>
          <div className="heading stage-heading">
            <button
              onClick={() => {
                wm.close(page);
                update();
              }}
            >
              <ArrowLeft />
              Назад
            </button>
            <h2>
              {names[id]}
              <small className="game-progress">
                {desc[id]} · пройдено {p.cleared[id]?.length || 0} из 1000
              </small>
            </h2>
            {p.tour === "play" &&
              p.tourGame === id &&
              (g.moves > 0 || g.done) && (
                <button onClick={() => skip(p, update)}>Завершить тур</button>
              )}
            <LevelPicker
              key={g.uid}
              g={g}
              cleared={p.cleared[id] ?? []}
              pick={(n: number) => {
                nextConfig = { stage: n, level: n };
                confirming = "new0";
                render();
              }}
            />
            {id > 2 && choices === 1 && (
              <button
                onClick={() => {
                  nextConfig = {};
                  confirming = "new0";
                  render();
                }}
              >
                Свободная игра
              </button>
            )}
            {id > 2 && choices > 1 && (
              <select
                aria-label="Свободная игра"
                value={g.stage ? -1 : g.l}
                onChange={(e) => {
                  nextConfig = {};
                  confirming = "new" + e.target.value;
                  render();
                }}
              >
                <option disabled value={-1}>
                  Свободная игра
                </option>
                {range(choices).map((k) => (
                  <option key={k} value={k}>
                    {choices === 5
                      ? [
                          "Очень легко",
                          "Легко",
                          "Нормально",
                          "Сложно",
                          "Очень сложно",
                        ][k]
                      : "Сложность " + (k + 1)}
                  </option>
                ))}
              </select>
            )}
          </div>
          {(id === 0 || id === 2 || id >= 15) && (
            <FirstMove {...{ g, p, update }} />
          )}
          {id <= 2 && (
            <Options
              key={"options-" + g.uid}
              g={g}
              p={p}
              change={(c: any) => {
                nextConfig = c;
                confirming = "new" + c.l;
                render();
              }}
            />
          )}
          {g.diskAuthor && <p>Партия с дискеты · {g.diskAuthor}</p>}
          {g.done ? (
            <div className="panel result">
              <Trophy size={64} />
              {g.rating && (
                <h2 style={{ color: "#ffd45c" }}>
                  {"★".repeat(g.rating)}
                  {"☆".repeat(3 - g.rating)}
                </h2>
              )}
              {g.status > 0 && g.stage && g.stage < 1000 && (
                <button
                  onClick={() =>
                    start(id, 0, { stage: g.stage + 1, level: g.stage + 1 })
                  }
                >
                  Следующий уровень
                </button>
              )}
              <h1>
                {g.status > 0
                  ? g.stage
                    ? "Уровень " + g.stage + " пройден"
                    : "Модуль пройден"
                  : "Партия завершена"}
              </h1>
              <p>
                {time(g.sec)}　·　{g.moves} ходов　·　{g.score} очков
              </p>
              {g.reward ? (
                <b>
                  +{g.xpReward ?? 50 + g.l * 10} XP　+{g.reward} DC
                </b>
              ) : (
                id === 10 && <p>Код {g.ans}</p>
              )}
              {p.tour === "reward" && p.tourWinner === id && (
                <>
                  <p>
                    Всего за победу и достижения +{g.tourIncome ?? g.reward} DC
                    · Баланс {p.credits} DC
                  </p>
                  <button
                    onClick={() => {
                      wm.hide();
                      update();
                    }}
                  >
                    На рабочий стол
                  </button>
                </>
              )}{" "}
              <button className="primary" onClick={() => start(id, g.l)}>
                Ещё раз
              </button>
            </div>
          ) : id >= 15 ? (
            <LogicBoard
              key={g.uid}
              g={g}
              refresh={() => update(id)}
              restart={() => {
                nextConfig = undefined;
                confirming = "new0";
                render();
              }}
            />
          ) : id === 0 && g.mode !== undefined ? (
            <Sudoku
              key={"sudoku-" + g.uid}
              g={g}
              refresh={() => update(0)}
              blocked={panic || menu || !!confirming || wm.game !== 0}
            />
          ) : id === 2 && g.rows ? (
            <Jigsaw key={g.uid} g={g} p={p} refresh={() => update(2)} />
          ) : (
            <Board
              key={id + "-" + g.l + "-" + (g.uid ?? 0)}
              g={g}
              refresh={() => update(id)}
              restart={(l: number) => {
                nextConfig = undefined;
                confirming = "new" + l;
                render();
              }}
              keys={p.keys}
              firstMove={<FirstMove {...{ g, p, update }} />}
              guiding={p.tour === "play" && p.tourGame === id}
              blocked={panic || menu || !!confirming || wm.game !== id}
              picture={g.diskPicture ?? p.pic}
              setPic={(v: string) => {
                delete g.diskPicture;
                p.pic = v;
                update();
              }}
            />
          )}
        </>
      );
    }
    if (page === 18)
      return (
        <Darkfox
          {...{ p, icons, gamePrice, names, go, start, update, clock }}
          day={day()}
        />
      );
    if (page === 16) return <Miner {...{ p, update, go }} />;
    if (page === 19) return <Doc {...{ p, go }} />;
    if (page === 14 && p.tour === "shop" && p.starter)
      return (
        <FirstGame {...{ p, names, desc, gamePrice, start, update, Art }} />
      );
    if (page === 14 || page === 17)
      return (
        <Market
          key={page + "-" + (page === 14 ? storeTarget : -1)}
          initial={page === 14 ? storeTarget : -1}
          secret={page === 17}
          {...{ p, go, update, names, desc, start, gamePrice, clock }}
        />
      );
    if (page === 15)
      return (
        <Exchange
          {...{ p, names, update }}
          login={account}
          importDisk={(disk: any, preserve: boolean) => {
            const i = disk.game;
            if (!p.library.includes(i)) p.library.push(i);
            if (disk.save && !(preserve && p.games[i])) {
              wm.close(i + 20);
              p.games[i] = disk.save;
            }
            notify(p, "Установлено с дискеты · " + names[i], 1);
          }}
        />
      );
    if (page <= 1)
      return (
        <>
          {page === 0 && (
            <div
              className="hero"
              style={{
                backgroundImage:
                  "linear-gradient(90deg,#090f1d 0%,#090f1de0 24%,transparent 68%),url(" +
                  art[Math.max(0, sector) % 3] +
                  ")",
              }}
            >
              <small>
                <Radio size={16} /> СЮЖЕТНАЯ КАМПАНИЯ
              </small>
              <h1>{sectors[sector] || "Город в эфире"}</h1>
              <p>
                {sector < 0
                  ? "Все районы подключены"
                  : "Сектор 0" +
                    (sector + 1) +
                    " / 05　·　" +
                    p.stats.slice(0, 15).filter((v: any) => v.wins).length +
                    " из 15 модулей"}
              </p>
              <button className="primary" onClick={() => go(2)}>
                <Play size={16} fill="currentColor" />
                {p.history.length ? "Продолжить" : "Начать кампанию"}
              </button>
            </div>
          )}
          <div className="heading">
            <h2>{page ? "Все игры" : "Игровые модули"}</h2>
            <b> / {p.library.length}</b>
            {!page && (
              <button className="link" onClick={() => go(1)}>
                Все игры <ChevronRight />
              </button>
            )}
          </div>
          {page === 1 && guided(p) && (
            <Guide {...{ p, update }}>
              {p.tour === "play" && p.library.includes(p.tourGame) ? (
                <button onClick={() => start(p.tourGame)}>
                  Продолжить · {names[p.tourGame]}
                </button>
              ) : p.starter ? (
                "Выберите первую игру в магазине. За победы вы заработаете монеты DC."
              ) : (
                "Откройте любую установленную игру. За победы вы заработаете монеты DC."
              )}
            </Guide>
          )}
          <div className="cards">
            {(page
              ? p.library
              : [...p.library]
                  .sort((a, b) => Number(b === p.last) - Number(a === p.last))
                  .slice(0, 6)
            ).map((i: number) => (
              <Card key={i} i={i} />
            ))}
          </div>
          {!p.library.length && !guided(p) && (
            <p>
              Библиотека пуста. Выберите первую игру в магазине или установите
              игру с дискеты.
            </p>
          )}
          <button
            className="primary shop-link"
            onClick={() => {
              storeTarget = -1;
              go(14);
            }}
          >
            {guided(p) && p.starter
              ? "Выбрать первую игру бесплатно"
              : "МАГАЗИН"}
          </button>
        </>
      );
    if (page === 2)
      return sectors.map((v, j) => (
        <div key={j} className="panel">
          <b>СЕКТОР 0{j + 1}</b>
          <h2>{v}</h2>
          {sector >= 0 && j > sector ? (
            "Закрыто до прохождения предыдущего сектора"
          ) : (
            <>
              <p>{story[j]}</p>
              <div className="row">
                {range(3).map((k) => {
                  let i = j * 3 + k;
                  return (
                    <button key={i} onClick={() => start(i)}>
                      {done(i) && <Check />}
                      {names[i]}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      ));
    if (page === 3)
      return (
        <div className="panel">
          <h2>Задания на {day()}</h2>
          <p>
            За каждую победу в списке +25 DC. За последнюю +100 DC. Обновление в
            полночь.
          </p>
          {tasks().map((i) => (
            <button className="wide" key={i} onClick={() => start(i)}>
              {daily.includes(i) ? <Check /> : <Target />} Победить в {names[i]}{" "}
              <ChevronRight />
            </button>
          ))}
        </div>
      );
    if (page === 4)
      return (
        <>
          <h2>
            Получено {ach.filter((a) => a[2]).length} / {ach.length}
          </h2>
          <div className="cards">
            {ach.map(([name, detail, on, rarity]) => (
              <div
                key={name}
                className="panel"
                style={{ opacity: on ? 1 : 0.6 }}
              >
                <Trophy color={on ? "gold" : "gray"} />
                <h3>{name}</h3>
                {detail}
                <small
                  className="ach-rarity"
                  style={
                    {
                      "--rarity": rarities[Number(rarity)][1],
                    } as React.CSSProperties
                  }
                >
                  {rarities[Number(rarity)][0]} · +{rarities[Number(rarity)][2]}{" "}
                  DC
                </small>
              </div>
            ))}
          </div>
        </>
      );
    if (page === 5)
      return (
        <>
          <div className="panel">
            <h2>
              В игре {time(p.stats.reduce((s: number, v: any) => s + v.sec, 0))}
            </h2>
            <p>
              Любимая игра ·{" "}
              {p.stats.some((s: any) => s.sec)
                ? names[
                    p.stats
                      .map((s: any) => s.sec)
                      .indexOf(Math.max(...p.stats.map((s: any) => s.sec)))
                  ]
                : "—"}
            </p>
            <table>
              <thead>
                <tr>
                  {[
                    "Модуль",
                    "Активность",
                    "Победы",
                    "Поражения",
                    "Время игры",
                    "Лучшее",
                    "Очки",
                  ].map((v) => (
                    <th key={v}>{v}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {names.map((v, i) => {
                  let s = p.stats[i];
                  return (
                    <tr key={v}>
                      <td>{v}</td>
                      <td>
                        <progress
                          value={s.sec}
                          max={Math.max(1, ...p.stats.map((v: any) => v.sec))}
                        />
                      </td>
                      <td>{s.wins}</td>
                      <td>{s.loss}</td>
                      <td>{time(s.sec)}</td>
                      <td>{s.best ? time(s.best) : "—"}</td>
                      <td>{s.score}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="panel">
            <h2>Последние партии</h2>
            {p.history.map((v: any, i: number) => (
              <p key={i}>
                {v.date}　{names[v.id]}　{time(v.sec)}　
                {v.win ? "Победа" : "Поражение"}
              </p>
            ))}
          </div>
        </>
      );
    if (page === 6) {
      const profile = wm.frames.find((f) => f.key === 6)!;
      const team = profile.lookTab === 1,
        profileLogin = account;
      return (
        <>
          <div className="f-tabs">
            <button aria-pressed={!team} onClick={() => go(6, 0)}>
              Профиль
            </button>
            <button aria-pressed={team} onClick={() => go(6, 1)}>
              Группировка
            </button>
          </div>
          {team ? (
            <FactionPanel
              p={p}
              login={account}
              update={update}
              names={names}
              receive={(d: any, h: string) => {
                if (account === profileLogin) receive(d, h);
              }}
              apply={(value: any) => {
                wm.frames = [];
                wm.space = 0;
                p = restore(value);
                void pulse();
                save();
                go(0);
              }}
              active={wm.active === 6 && !panic}
            />
          ) : (
            <div className="panel">
              <h2>
                {rank} / {p.xp} XP
              </h2>
              <label>
                Позывной{" "}
                <input
                  value={p.name}
                  maxLength={16}
                  onChange={(e) => {
                    p.name = e.target.value;
                    update();
                  }}
                />
              </label>
              <h3>Аватар</h3>
              <div style={{ width: 110 }}>
                <Art pic={27 + p.avatar} />
              </div>
              <button onClick={() => go(12, 2)}>Персонализация</button>
            </div>
          )}{" "}
        </>
      );
    }
    return (
      <div className="panel settings system-settings">
        <h2>Система</h2>
        <button
          onClick={() => {
            step(p, "library");
            wm.hide();
            update();
          }}
        >
          Знакомство с системой
        </button>{" "}
        <button onClick={() => go(12, 0)}>Персонализация</button>
        {["volume", "scale"].map((k, i) => (
          <label key={k}>
            {["Громкость", "Масштаб"][i]} {p[k]}%
            <input
              type="range"
              min={i === 1 ? 80 : 0}
              max={i === 1 ? 120 : 100}
              value={p[k]}
              onChange={(e) => {
                p[k] = +e.target.value;
                update();
              }}
            />
          </label>
        ))}
        <label>
          Анимации
          <input
            type="checkbox"
            checked={p.fx}
            onChange={() => {
              p.fx = !p.fx;
              update();
            }}
          />
        </label>
        <h3>Управление</h3>
        <div className="row">
          {p.keys.map((v: string, i: number) => (
            <button
              key={i}
              onClick={() => {
                binding = i;
                render();
              }}
            >
              {"↑→↓←"[i]} {binding === i ? "Нажмите клавишу" : v}
            </button>
          ))}
        </div>
        <button
          onClick={() => {
            binding = 4;
            render();
          }}
        >
          Аварийная кнопка · {binding === 4 ? "Нажмите клавишу" : p.panicKey}
        </button>
        <p>
          Открывает макет Siemens NX 10. Повторное нажатие возвращает в игру.
          Esc отменяет назначение.
        </p>
        <h3>Сохранения</h3>
        <div className="row">
          <button
            onClick={() => {
              let a = document.createElement("a");
              a.href = URL.createObjectURL(
                new Blob([JSON.stringify(p)], { type: "application/json" }),
              );
              a.download = "Darknet-" + day() + ".json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 10000);
            }}
          >
            Экспорт
          </button>
          <button onClick={() => document.getElementById("imp")?.click()}>
            Импорт
          </button>
          <input
            hidden
            id="imp"
            type="file"
            accept=".json"
            onChange={async (e) => {
              let f = e.target.files?.[0];
              if (!f) return;
              try {
                let v = JSON.parse(await f.text());
                pending = validate(v);
                confirming = "import";
              } catch {
                error = "Неверный формат сохранения";
              }
              render();
            }}
          />
          <button
            onClick={() => {
              confirming = "reset";
              render();
            }}
          >
            Сбросить прогресс
          </button>
        </div>
      </div>
    );
  }
  return (
    <div
      className={
        "shell skin" +
        ui.skin +
        (ui.top ? " bar-top " : " ") +
        (ui.auto ? " auto-bar " : " ") +
        (p.fx ? "" : "still ") +
        (p.crt && p.fx ? "crt " : "") +
        (p.border ? "neon" : "")
      }
      style={
        {
          "--accent":
            ui.tint ||
            (p.theme ? accents[p.theme] : styles[ui.skin]?.[1] || accents[0]),
          "--surface": styles[ui.skin]?.[2] || "#0b1222",
          "--glass": ui.glass + "%",
          "--cursor": ui.cursor,
          "--shine": p.glow / 100,
          zoom: p.scale / 100,
          height: 10000 / p.scale + "vh",
        } as any
      }
    >
      <Desktop
        {...{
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
          tasks: tasks(),
          level: lvl,
          locked: panic || !!confirming,
          login: account,
          signOut,
        }}
      />
      {confirming && (
        <div className="overlay">
          <div className="panel">
            <h3>
              {confirming.startsWith("new")
                ? "Заменить текущую партию?"
                : confirming === "reset"
                  ? "Удалить весь прогресс?"
                  : "Заменить данные из файла?"}
            </h3>
            <div className="row">
              <button
                onClick={() => {
                  confirming = "";
                  nextConfig = undefined;
                  render();
                }}
              >
                Отмена
              </button>
              <button
                className="primary"
                onClick={() => {
                  if (confirming.startsWith("new")) {
                    let l = +confirming.slice(3);
                    start(id, l, nextConfig);
                    nextConfig = undefined;
                    p.games[id].uid = Date.now();
                    update();
                  } else {
                    wm.frames = [];
                    wm.space = 0;
                    const membership = p.faction,
                      paid = p.contractPaid || {};
                    p =
                      confirming === "reset"
                        ? {
                            ...fresh(),
                            library: p.library,
                            starter: p.starter,
                            system: {
                              ...systemState(),
                            },
                          }
                        : restore(pending);
                    p.faction = membership;
                    for (const [key, value] of Object.entries<number>(paid)) {
                      p.contractPaid ??= {};
                      p.contractPaid[key] = Math.max(
                        p.contractPaid[key] || 0,
                        value,
                      );
                    }
                    if (
                      !guided(p) &&
                      p.tour !== "welcome" &&
                      p.tour !== "reward"
                    )
                      greet(p, clock.getHours());
                    p.desk ??= desktopState();
                    go(0);
                  }
                }}
              >
                Подтвердить
              </button>
            </div>
          </div>
        </div>
      )}
      {error && (
        <button
          className="error"
          onClick={() => {
            error = "";
            render();
          }}
        >
          {error} ×
        </button>
      )}
    </div>
  );
}
let pending: any, nextConfig: any;
const root = createRoot(document.getElementById("root")!);
const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
let startup: "bios" | "os" | null = reducedMotion() ? null : "bios";
function finishStartup() {
  if (startup === "os") {
    if (!guided(p) && p.tour !== "welcome" && p.tour !== "reward")
      greet(p, clock.getHours());
    save();
  }
  startup = null;
  render();
}
function render() {
  audioState(account && !switching ? p : null, panic);
  if (!account || switching) delete document.body.dataset.equip;
  root.render(
    startup && !panic ? (
      <Startup phase={startup} login={account} finish={finishStartup} />
    ) : account && !switching ? (
      <>
        <div
          inert={panic}
          style={{
            display: "contents",
            visibility: panic ? "hidden" : "visible",
          }}
        >
          <App key={account} />
        </div>
        {panic && <Cad exit={toggleCad} />}
      </>
    ) : (
      <Login enter={enter} />
    ),
  );
}
function restore(data: any) {
  const next = { ...fresh(), ...data };
  if (!data.cleared)
    next.cleared[1] = Object.keys(next.stars)
      .map(Number)
      .filter((n) => n > 0 && n <= 1000);
  next.stats = Array.from(
    { length: GAME_COUNT },
    (_, i) => data.stats?.[i] ?? freshStats(),
  );
  if (!Array.isArray(data.library) && data.version === 2) {
    next.library = range(15);
    next.starter = false;
  }
  if (!data.system) {
    next.system.pins = next.library.filter((i: number) => i < 3);
  }
  if (next.keys.includes(next.panicKey))
    next.panicKey = ["F8", "F7", "F6", "F4", "F2"].find(
      (k) => !next.keys.includes(k),
    )!;
  next.friends = Object.assign(Object.create(null), next.friends);
  for (const g of Object.values<any>(next.games)) {
    g.wait = null;
    g.running = false;
  }
  next.desk ??= desktopState();
  next.desk.ui ??= defaults();
  normalizeAppearance(next);
  return next;
}
function freshStats() {
  return { wins: 0, loss: 0, best: 0, sec: 0, score: 0 };
}
async function enter(login: string, create: boolean, faction: number) {
  if (switching) throw Error("Подождите завершения выхода");
  const raw = isTauri()
    ? await invoke<string>("sign_in", { login, create })
    : await browserSignIn(login, create);
  try {
    const data = JSON.parse(raw);
    p = restore(data);
    if (Object.keys(data).length === 0) {
      p.faction = faction;
      step(p, "welcome");
      p.desk.layout = { apps: [1, 14, 18, 12], groups: [], names: {} };
      p.desk.ui.tiles = p.desk.ui.tiles.filter((t: any) => t.id === 0);
    }
  } catch (e) {
    if (isTauri()) await invoke("sign_out");
    throw Error("Не удалось прочитать профиль");
  }
  try {
    localStorage.setItem("darknet.lastProfile", login);
  } catch {}

  account = login;
  if (p.faction != null) void pulse();
  storeTarget = -1;
  if (p.name === "Operator") p.name = login.slice(0, 16);
  if (p.fx && !reducedMotion()) startup = "os";
  else if (!guided(p) && p.tour !== "welcome" && p.tour !== "reward")
    greet(p, clock.getHours());
  if (clock.getHours() < 6) p.night = true;
  update();
}
async function signOut() {
  if (switching) return;
  switching = true;
  save();
  try {
    await queue;
    if (isTauri()) await invoke("sign_out");
    account = "";
    wm.frames = [];
    wm.space = 0;
    confirming = "";
    binding = -1;
    error = "";
    nextConfig = undefined;
    p = fresh();
  } catch {
    error = "Выход отменён: не удалось сохранить профиль";
  } finally {
    switching = false;
    render();
  }
}
function toggleCad() {
  panic = !panic;
  if (panic) {
    sound.pause();
    document.querySelectorAll("audio").forEach((a) => a.pause());
    (document.activeElement as HTMLElement)?.blur();
  }
  if (isTauri())
    void getCurrentWindow()
      .setTitle(
        panic ? "NX 10.0 — Моделирование — Фланец_021.prt" : "DARKNET 2.0",
      )
      .catch(() => {});
  render();
}
function receive(d: any, host: string) {
  if (
    !account ||
    switching ||
    host !== (localStorage.getItem("darknet.factionServer") || "")
  )
    return;
  broadcast(d, host);
  const equipped =
    d.home?.items.filter((x: any) => x.equipped).map((x: any) => x.kind) || [];
  document.body.dataset.equip = equipped.join(" ");
  if (equipped.includes(11)) modules.add(p.rig);
  else modules.delete(p.rig);
  const id = host + "/" + d.me;
  const paid = (p.contractPaid ??= {});
  let changed = false;
  if (d.rewards > (paid[id] || 0)) {
    const sum = d.rewards - (paid[id] || 0);
    p.credits += sum;
    paid[id] = d.rewards;
    notify(p, "Контракты · +" + sum + " DC", 6);
    changed = true;
  }
  setPeriod(p.rig, d.event, d.now);
  if (d.event && p.eventSeen !== d.event.end) {
    p.eventSeen = d.event.end;
    notify(p, eventTitle(d.event), 6);
    changed = true;
  }
  const release = available(d);
  if (release && p.lastRelease !== release.version) {
    p.lastRelease = release.version;
    notify(
      p,
      "Доступна версия " + release.version + " · Группировка → Подключение",
      6,
    );
    changed = true;
  }
  if (d.news?.length && p.lastNews !== id + d.news[0]) {
    p.lastNews = id + d.news[0];
    notify(p, d.news[0], /DARKCHAT|Личное сообщение/.test(d.news[0]) ? 37 : 6);
    changed = true;
  }
  if (changed) {
    save();
    render();
  }
}
async function pulse(action?: any) {
  const profile = p,
    host = localStorage.getItem("darknet.factionServer") || "";
  try {
    const d = await syncFaction(profile, account, action, host, true);
    if (profile === p) receive(d, host);
  } catch {}
}
function boot() {
  // Closing a native window must wait for the last local transaction.
  if (isTauri()) {
    const win = getCurrentWindow();
    let closing = false;
    void listen("save-before-close", async () => {
      if (!account && !switching) return win.destroy();
      if (closing || switching) return;
      closing = true;
      switching = true;
      try {
        save();
        await queue;
        await win.destroy();
      } catch {
        closing = false;
        switching = false;
        error =
          "Окно осталось открытым. Проверьте свободное место и повторите сохранение.";
        render();
      }
    }).catch(() => {});
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && account && !switching) save();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) render();
  });
  window.addEventListener("online", () => {
    if (account && !switching && p.faction != null) void pulse();
  });
  window.addEventListener("wave-ended", () => {
    if (account && !switching && p.faction != null) void pulse();
  });
  setInterval(() => {
    if (account && !switching && p.faction != null) void pulse();
  }, 10000);
  setInterval(() => {
    if (account && !switching && p.faction != null)
      void upload(p, account).catch((e) => {
        notify(p, "Серверная копия · " + String(e), 6);
      });
  }, 60000);
  window.addEventListener(
    "keydown",
    (e) => {
      if (!account || switching) return;
      if (!panic && binding >= 0 && wm.active === 7 && !confirming) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat || /^(Control|Alt|Shift|Meta)/.test(e.code)) return;
        if (e.code !== "Escape" && e.code && !p.keys.includes(e.code)) {
          if (binding === 4) p.panicKey = e.code;
          else if (e.code !== p.panicKey) p.keys[binding] = e.code;
        }
        binding = -1;
        update();
        return;
      }
      if (e.code === p.panicKey || panic) {
        e.stopImmediatePropagation();
        if (e.code === p.panicKey) {
          e.preventDefault();
          if (!e.repeat) {
            binding = -1;
            toggleCad();
          }
        }
      }
    },
    true,
  );
  render();
  document.addEventListener("click", (e) => {
    if (
      !startup &&
      !panic &&
      p.volume &&
      (e.target as Element).closest("button")
    ) {
      sound.volume = p.volume / 100;
      sound.currentTime = 0;
      sound.play().catch(() => {});
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (document.querySelector(".launcher")) {
        document.querySelector<HTMLButtonElement>(".brand")?.click();
        return;
      }
      if (confirming) {
        confirming = "";
        nextConfig = undefined;
        render();
      } else if (wm.active >= 0) {
        wm.close(wm.active);
        update();
      }
    }
  });
  setInterval(() => {
    clock = new Date();
    if (account && !startup && !switching && p.rig.running) {
      const income = tick(p.rig);
      p.credits += income;
      if (income || clock.getSeconds() % 15 === 0) save();
    }
    let id = wm.game;
    let g = p.games[id];
    if (
      account &&
      !switching &&
      g &&
      !g.done &&
      !panic &&
      !confirming &&
      !document.querySelector(".launcher,.desk-box,.desk-menu,.os-popup") &&
      document.hasFocus() &&
      (![8, 9].includes(id) || g.running)
    ) {
      g.sec++;
      p.stats[id].sec++;
      if (g.sec % 5 === 0) save();
    }
    if (!document.hidden) render();
  }, 1000);
}
boot();
