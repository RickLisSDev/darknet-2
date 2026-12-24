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
const themes = [
  "Matrix",
  "Cyberpunk",
  "Red Alert",
  "Ghost",
  "Toxic",
  "Deep Ocean",
];
const accents = [
  "#45f8bb",
  "#c891ff",
  "#ff5873",
  "#e1e9fa",
  "#d4ff46",
  "#54c6ff",
];
const avatars = ["◈", "☠", "♞", "☢", "★", "♛"];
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
  stars: {},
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
let sound = new Audio("/click.wav"),
  queue = Promise.resolve();
function save() {
  let data = JSON.stringify(p);
  queue = queue
    .then(async () => {
      if (isTauri()) await invoke("save", { data });
      else localStorage.darknet = data;
    })
    .catch(() => {
      error = "Не удалось сохранить прогресс";
    });
}
function day() {
  return clock.toLocaleDateString("sv-SE");
}
function tasks() {
  let k = Math.floor(Date.parse(day()) / 86400000) % 15;
  return [k, (k + 4) % 15, (k + 8) % 15];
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
      ]),
    ),
    ["Hello World", "Первая победа", !!total],
    ["Brain.exe", "Сложное судоку без подсказок", p.clean],
    ["Химик", "50 побед в колбочках", p.stats[1].wins >= 50],
    ["Без права на ошибку", "Сапёр за 30 секунд", p.quick],
    [
      p.night ? "404 Sleep Not Found" : "???",
      p.night ? "Запуск ночью" : "Скрытое достижение",
      p.night,
    ],
    ["Root Access", "Достичь уровня 76", level() >= 76],
    [
      "Системный администратор",
      "Победить во всех играх",
      p.stats.every((v: any) => v.wins),
    ],
  ];
}
function update(id = wm.game) {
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
      s.wins++;
      s.best = s.best ? Math.min(s.best, g.sec || 1) : g.sec || 1;
      if (id === 0 && g.l >= 3 && !g.hints) p.clean = true;
      if (id === 3 && g.sec <= 30) p.quick = true;
      let bonus = 0;
      if (tasks().includes(id)) {
        let d = (p.daily[day()] ??= []);
        if (!d.includes(id)) {
          d.push(id);
          bonus = d.length === 3 ? 100 : 25;
        }
      }
      g.reward = 20 + g.l * 5 + bonus;
      p.credits += g.reward;
      p.xp += 50 + g.l * 10;

      if (id === 1) {
        g.rating = g.hints ? 1 : g.moves <= (g.par ?? g.moves) ? 3 : 2;
        if (g.level)
          p.stars[g.level] = Math.max(p.stars[g.level] || 0, g.rating);
      }
      if (id === mission(day()) && p.quest !== day()) {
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
    p.history.unshift({ id, date: day(), win, sec: g.sec });
    p.history.length = Math.min(100, p.history.length);
  }
  save();
  render();
}
function go(k: number) {
  wm.open(k);
  binding = -1;
  confirming = "";
  update();
}
function start(i: number, l?: number, config?: any) {
  p.last = i;
  if (
    !p.games[i] ||
    l !== undefined ||
    (p.games[i].done && !wm.frames.some((f) => f.key === i + 20))
  ) {
    let c = config ?? p.games[i] ?? {};
    let difficulty =
      i === 1 && c.level
        ? Math.floor((c.level - 1) / 200)
        : i === 0 && c.mode === 3
          ? 2
          : i === 2
            ? Math.min(4, Math.floor((c.size || 0) / 2))
            : (l ?? c.l ?? 0);
    p.games[i] = newRound(i, difficulty, c, day());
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
  let Icon = icons[i],
    s = p.stats[i],
    g = p.games[i];
  return (
    <button
      className="card"
      style={{ "--tone": shades[i % 6] } as any}
      onClick={() => start(i)}
    >
      <span className="art">
        <Icon strokeWidth={1.5} />
      </span>
      <span className="info">
        <small>MOD / {String(i + 1).padStart(2, "0")}</small>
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
  function buy(key: string, cost: number, apply: () => void) {
    if (!p.owned.includes(key)) {
      if (p.credits < cost) {
        error = "Не хватает " + (cost - p.credits) + " DC";
        render();
        return;
      }
      error = "";
      p.credits -= cost;
      p.owned.push(key);
    }
    apply();
    update();
  }
  function price(key: string, cost: number) {
    return p.owned.includes(key) ? "" : " · " + cost + " DC";
  }
  function contents(page: number, menu: boolean) {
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
          <div className="heading">
            <button
              onClick={() => {
                wm.close(page);
                update();
              }}
            >
              <ArrowLeft />
              Назад
            </button>
            <h2>{names[id]}</h2>
            {id > 2 && choices > 1 && (
              <select
                value={g.l}
                onChange={(e) => {
                  confirming = "new" + e.target.value;
                  render();
                }}
              >
                {range(choices).map((k) => (
                  <option key={k} value={k}>
                    {id === 0
                      ? ["Легко", "Обычно", "Средне", "Сложно", "Эксперт"][k]
                      : "Уровень " + (k + 1)}
                  </option>
                ))}
              </select>
            )}
          </div>
          {id <= 2 && (
            <Options
              key={g.uid}
              g={g}
              p={p}
              change={(c: any) => {
                nextConfig = c;
                confirming = "new" + c.l;
                render();
              }}
            />
          )}
          {g.done ? (
            <div className="panel result">
              <Trophy size={64} />
              {g.rating && (
                <h2 style={{ color: "#ffd45c" }}>
                  {"★".repeat(g.rating)}
                  {"☆".repeat(3 - g.rating)}
                </h2>
              )}
              {id === 1 && g.level > 0 && g.level < 1000 && (
                <button onClick={() => start(1, 0, { level: g.level + 1 })}>
                  Следующий уровень
                </button>
              )}
              <h1>{g.status > 0 ? "Модуль пройден" : "Партия завершена"}</h1>
              <p>
                {time(g.sec)}　·　{g.moves} ходов　·　{g.score} очков
              </p>
              {g.reward ? (
                <b>
                  +{50 + g.l * 10} XP　+{g.reward} DC
                </b>
              ) : (
                id === 10 && <p>Код {g.ans}</p>
              )}
              <button className="primary" onClick={() => start(id, g.l)}>
                Ещё раз
              </button>
            </div>
          ) : id === 0 && g.mode !== undefined ? (
            <Sudoku
              g={g}
              refresh={() => update(0)}
              blocked={menu || !!confirming || wm.game !== 0}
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
              blocked={menu || !!confirming || wm.game !== id}
              picture={p.pic}
              setPic={(v: string) => {
                p.pic = v;
                update();
              }}
            />
          )}
        </>
      );
    }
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
                    p.stats.filter((v: any) => v.wins).length +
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
            <b> / 15</b>
            {!page && (
              <button className="link" onClick={() => go(1)}>
                Все игры <ChevronRight />
              </button>
            )}
          </div>
          <div className="cards">
            {(page
              ? range(15)
              : [p.last, ...range(15).filter((i) => i !== p.last)].slice(0, 6)
            ).map((i) => (
              <Card key={i} i={i} />
            ))}
          </div>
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
            {ach.map(([name, detail, on]) => (
              <div
                key={name}
                className="panel"
                style={{ opacity: on ? 1 : 0.6 }}
              >
                <Trophy color={on ? "gold" : "gray"} />
                <h3>{name}</h3>
                {detail}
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
    if (page === 6)
      return (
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
          <div className="row">
            {avatars.map((v, i) => (
              <button
                className={p.avatar === i ? "active" : ""}
                key={i}
                onClick={() => buy("a" + i, i * 15, () => (p.avatar = i))}
              >
                {v}
                {price("a" + i, i * 15)}
              </button>
            ))}
          </div>
          <h3>Оформление карточек</h3>
          <button
            onClick={() => buy("border", 60, () => (p.border = !p.border))}
          >
            {p.border ? "Обычное" : "Неон" + price("border", 60)}
          </button>{" "}
          <button onClick={() => buy("crt", 40, () => (p.crt = !p.crt))}>
            CRT {p.crt ? "✓" : price("crt", 40)}
          </button>
        </div>
      );
    return (
      <div className="panel settings">
        <h2>Оформление</h2>
        <div className="row">
          {themes.map((v, i) => (
            <button
              key={v}
              style={{ color: accents[i] }}
              className={p.theme === i ? "active" : ""}
              onClick={() => buy("t" + i, i < 2 ? 0 : 80, () => (p.theme = i))}
            >
              {v}
              {i > 1 && price("t" + i, 80)}
            </button>
          ))}
        </div>
        {["volume", "glow", "scale"].map((k, i) => (
          <label key={k}>
            {["Громкость", "Свечение", "Масштаб"][i]} {p[k]}%
            <input
              type="range"
              min={i === 2 ? 80 : 0}
              max={i === 2 ? 120 : 100}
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
        "shell " +
        (p.fx ? "" : "still ") +
        (p.crt && p.fx ? "crt " : "") +
        (p.border ? "neon" : "")
      }
      style={
        {
          "--accent": accents[p.theme],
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
          locked: !!confirming,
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
                    p =
                      confirming === "reset"
                        ? fresh()
                        : { ...fresh(), ...pending };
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
function render() {
  root.render(<App />);
}
async function boot() {
  try {
    Object.assign(
      p,
      JSON.parse(
        isTauri() ? await invoke<string>("load") : localStorage.darknet || "{}",
      ),
    );
  } catch {
    document.getElementById("root")!.textContent =
      "Ошибка чтения сохранения. Перезапустите приложение.";
    return;
  }
  for (let g of Object.values<any>(p.games)) g.wait = null;
  greet(p, clock.getHours());
  if (clock.getHours() < 6) p.night = true;
  if (p.fx) {
    let intro = document.createElement("div");
    intro.className = "intro";
    intro.textContent = "> DARKNET 2.0  /  SYSTEM READY_";
    document.body.appendChild(intro);
    setTimeout(() => intro.remove(), 800);
  }
  document.addEventListener("click", (e) => {
    if (p.volume && (e.target as Element).closest("button")) {
      sound.volume = p.volume / 100;
      sound.currentTime = 0;
      sound.play().catch(() => {});
    }
  });
  window.addEventListener("keydown", (e) => {
    if (binding >= 0 && wm.active === 7) {
      e.preventDefault();
      if (!p.keys.includes(e.code) && e.code !== "Escape")
        p.keys[binding] = e.code;
      binding = -1;
      update();
    } else if (e.key === "Escape") {
      if (document.querySelector(".launcher")) {
        document.querySelector<HTMLButtonElement>(".brand")?.click();
        return;
      }
      if (confirming) {
        confirming = "";
        render();
      } else if (wm.active >= 0) {
        wm.close(wm.active);
        update();
      }
    }
  });
  setInterval(() => {
    clock = new Date();
    let id = wm.game;
    let g = p.games[id];
    if (
      g &&
      !g.done &&
      !confirming &&
      !document.querySelector(".launcher") &&
      document.hasFocus() &&
      (![8, 9].includes(id) || g.running)
    ) {
      g.sec++;
      p.stats[id].sec++;
      if (g.sec % 5 === 0) save();
    }
    render();
  }, 1000);
  update();
}
boot();
