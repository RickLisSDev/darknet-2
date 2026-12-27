import { Snake, NodeTile, Lines, Lock } from "./Arcade";
import React, { useEffect, useState } from "react";
import { liquid } from "./liquid";
import {
  range,
  near,
  mine,
  move,
  beam,
  connected,
  rot,
  lights,
  sorted,
  pour,
} from "./engine";
import { art } from "./art";
import {
  Box,
  Bot,
  Flag,
  Bomb,
  CircleDot,
  Pause,
  Play as Start,
  Undo2,
  Lightbulb,
  RotateCcw,
} from "lucide-react";
const colors = [
  "transparent",
  "#41f9bf",
  "#ff5483",
  "#65baff",
  "#ffd45c",
  "#ac7aff",
  "#ff8848",
  "#47efff",
  "#f4acff",
];
const tips = [
  "Заполните строки, столбцы и квадраты 3×3 числами от 1 до 9 без повторов.",
  "Соберите каждый цвет в отдельной колбе. Выберите источник и приёмник.",
  "Перетащите фрагмент на другой, чтобы поменять их местами. Верные фрагменты закрепятся.",
  "Откройте все безопасные клетки. Правая кнопка ставит флажок.",
  "Открывайте по две карточки и найдите все пары.",
  "Нажимайте на плитки, чтобы поворачивать провода. От молнии идёт питание. Красный штекер означает разрыв. Зажгите все узлы.",
  "Передвигайте плитки в пустую ячейку и соберите числа по порядку.",
  "Стрелками сдвигайте поле. Объединяйте равные плитки, пока не получите 2048.",
  "Соберите 15 маяков. Стрелки, WASD или свайп. Пробел — пауза. Не касайтесь стен и хвоста.",
  "Заполните 10 рядов. ↑ вращает фигуру, ↓ ускоряет падение.",
  "Угадайте 4 разные цифры за 10 попыток. Зелёный счётчик показывает точные совпадения. Жёлтый — сколько цифр есть в коде, но стоят в другом месте. Например, 2 и 1 означают, что вы угадали три цифры, две из них на своих местах.",
  "Луч входит слева в верхнюю левую клетку. Вращайте зеркала, направляя его в правый нижний угол.",
  "Стрелками толкайте ящики на отмеченные площадки.",
  "Соедините одинаковые номера без пересечений. Тяните линию или нажимайте по клеткам. Ведите назад, чтобы стереть. Заполните всё поле.",
  "Погасите все клетки. Нажатие переключает клетку и её соседей по вертикали и горизонтали.",
];
export const time = (s: number) =>
  [Math.floor(s / 60), s % 60].map((x) => String(x).padStart(2, "0")).join(":");
export function Board({
  g,
  refresh,
  restart,
  keys,
  blocked,
  picture,
  setPic,
  guiding,
  firstMove,
}: any) {
  let { id, a, n, sel, status } = g;
  let [run, setRun] = useState(false),
    [preview, peek] = useState(false),
    [drag, setDrag] = useState(-1),
    [anim, animate] = useState<any>(null);
  const queue = React.useRef<number[]>([]),
    [pace, setPace] = useState(1),
    ms = (315 - g.l * 38) * pace;
  g.running = run && !blocked;
  useEffect(() => {
    if (blocked) {
      setRun(false);
      queue.current = [];
    }
  }, [blocked]);
  const realtime = id === 8 || id === 9;
  function backup() {
    let { undo, ...state } = g;
    undo.push(structuredClone(state));
    if (undo.length > 80) undo.shift();
  }
  function undo() {
    if (g.undo.length) {
      let s = g.sec,
        h = g.hints;
      Object.assign(g, g.undo.pop(), { sec: s, hints: h, sel: -1 });
      refresh();
    }
  }
  function direction(d: number) {
    if (g.status) return;
    if (id === 8) {
      const dir = queue.current.at(-1) ?? g.dir;
      if ((d + 2) % 4 === dir) return;
      if (dir !== d && queue.current.length < 2) queue.current.push(d);
      setRun(true);
    } else {
      if (id === 12) backup();
      if (id === 9) setRun(true);
      move(g, d);
    }
    refresh();
  }
  useEffect(() => {
    if (blocked || !run || status || !realtime) return;
    let timer = setInterval(
      () => {
        if (!g.status) {
          move(g, id === 9 ? 2 : (queue.current.shift() ?? g.dir));
          refresh();
        }
      },
      id === 9 ? 520 - g.l * 65 : ms,
    );
    return () => clearInterval(timer);
  }, [run, status, g, blocked, ms]);
  useEffect(() => {
    function lose() {
      queue.current = [];
      setRun(false);
    }
    window.addEventListener("blur", lose);
    return () => window.removeEventListener("blur", lose);
  }, []);
  function number(v: number, hint = false) {
    if (id === 10) {
      if (v < 0) g.input = g.input.slice(0, -1);
      else if (g.input.length < 4 && !g.input.includes(String(v))) g.input += v;
    }
    if (id === 0 && sel >= 0 && !g.fixed[sel]) {
      backup();
      if (g.pencil && v && !hint) g.notes[sel] ^= 1 << v;
      else {
        a[sel] = v;
        g.notes[sel] = 0;
      }
      if (hint) g.hints++;
      g.moves++;
      if (a.join() == g.ans.join()) g.status = 1;
    }
    refresh();
  }
  function guess() {
    if (g.status || g.input.length !== 4) return;
    let v = [...g.input],
      exact = v.filter((c, i) => c === g.ans[i]).length;
    a.push([g.input, exact, v.filter((c) => g.ans.includes(c)).length - exact]);
    g.input = "";
    g.moves++;
    if (exact === 4) g.status = 1;
    else if (a.length === 10) g.status = -1;
    refresh();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        blocked ||
        status ||
        (e.repeat && id === 8) ||
        e.ctrlKey ||
        e.altKey ||
        (e.target instanceof Element &&
          e.target.matches("input,select,textarea"))
      )
        return;
      let d = keys.indexOf(e.code);
      if (id === 8 && d < 0)
        d = ["KeyW", "KeyD", "KeyS", "KeyA"].indexOf(e.code);
      if (d >= 0 && [7, 8, 9, 12].includes(id)) {
        e.preventDefault();
        direction(d);
      }
      if (/^\d$/.test(e.key)) number(+e.key);
      if (e.key === "Backspace") number(id === 0 ? 0 : -1);
      if (e.key === "Enter" && id === 10) {
        e.preventDefault();
        guess();
      }
      if (e.code === "Space" && realtime) {
        if (run) queue.current = [];
        e.preventDefault();
        setRun(!run);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function tube(i: number, j: number) {
    backup();
    const palette = (t: number[]) =>
      t.map((v, k) => (g.hidden && k < t.length - 1 ? "#374559" : colors[v]));
    const before = palette(a[i]);
    let tone = colors[a[i].at(-1)];
    if (!pour(a, i, j)) {
      g.undo.pop();
      g.sel = -1;
      refresh();
      return;
    }

    let nodes = document.querySelectorAll<HTMLElement>(".tubes button");
    let src = nodes[i].getBoundingClientRect(),
      to = nodes[j].getBoundingClientRect(),
      sign = to.x < src.x ? 1 : -1;
    nodes[i].style.setProperty("--dx", to.x - src.x - sign * 66 + "px");
    nodes[i].style.setProperty(
      "--dy",
      to.y - src.y - 124 + (sel === i ? -18 : 0) + "px",
    );
    nodes[i].style.setProperty("--turn", sign * 105 + "deg");
    nodes[j].style.setProperty("--liquid", tone);
    const amount = before.length - a[i].length;
    liquid(nodes[i], before, amount, true);
    liquid(nodes[j], palette(a[j]), amount, false);
    animate([i, j]);
    setTimeout(() => animate(null), 650);
    if (g.path[0]?.join() === [i, j].join()) g.path.shift();
    else g.path = [];
    g.sel = -1;
    g.moves++;
    if (sorted(a)) g.status = 1;
    refresh();
  }
  function click(i: number) {
    if (status) return;
    if (id === 0) {
      g.sel = i;
      refresh();
      return;
    }
    if (id === 1) {
      if (anim || (g.ice === i && g.moves === 0)) return;
      if (sel < 0) {
        if (a[i].length) g.sel = i;
        refresh();
      } else tube(sel, i);
      return;
    }
    if (id === 2 || id === 6) {
      let j = id === 6 ? a.indexOf(a.length - 1) : drag >= 0 ? drag : sel;
      if (id === 2 && a[i] === i) return;
      if (j < 0 || j === i) {
        g.sel = j === i ? -1 : i;
        refresh();
        return;
      }
      if (id === 6 && !near(i, n).includes(j)) return;
      backup();
      [a[i], a[j]] = [a[j], a[i]];
      g.sel = -1;

      if (id === 2) {
        let tiles = document.querySelectorAll<HTMLElement>(".g2 button");
        for (let pos of [i, j])
          if (a[pos] === pos)
            tiles[pos].animate(
              [
                { transform: "scale(.88)", filter: "brightness(2)" },
                { transform: "scale(1)", filter: "brightness(1)" },
              ],
              { duration: document.querySelector(".still") ? 0 : 340 },
            );
      }
      if (a.every((v: number, k: number) => v === k)) g.status = 1;
    }
    if (id === 3) {
      if (g.flag) {
        if (a[i] !== 1) a[i] = a[i] ? 0 : 2;
      } else mine(g, i);
    }
    if (id === 4) {
      if (g.open.includes(i) || sel === i || g.wait) return;
      if (sel < 0) {
        g.sel = i;
        refresh();
        return;
      }
      if (a[sel] === a[i]) {
        g.open.push(i, sel);
        g.sel = -1;
        if (g.open.length === a.length) g.status = 1;
      } else {
        g.wait = [i, sel];
        g.sel = -1;
        setTimeout(
          () => {
            g.wait = null;
            refresh();
          },
          1250 - g.l * 180,
        );
      }
    }
    if (id === 5) {
      backup();
      a[i] = rot(a[i]);
      g.live = connected(a, n);
      if (g.live.length === a.length) g.status = 1;
    }
    if (id === 11 && a[i]) {
      a[i] = 3 - a[i];
      if (beam(g).includes(a.length - 1)) g.status = 1;
    }
    if (id === 14) {
      backup();
      lights(a, i, n);
      if (!a.some(Boolean)) g.status = 1;
    }
    g.moves++;
    refresh();
  }
  let url = picture || art[g.scene || 0],
    ray = id === 11 ? beam(g) : [];
  let guideNode = -1;
  if (id === 5 && guiding && !g.moves) {
    // Prefer a turn that immediately powers another node.
    const candidates = range(a.length).filter(
      (i) => a[i] !== g.ans?.[i] && rot(a[i]) !== a[i],
    );
    guideNode =
      candidates.find((i) => {
        const trial = a.slice();
        trial[i] = rot(a[i]);
        return connected(trial, n).length > g.live.length;
      }) ??
      candidates.find(
        (i) => g.live.includes(i) || near(i, n).some((j) => g.live.includes(j)),
      ) ??
      candidates[0] ??
      -1;
  }
  function cell(v: any, i: number) {
    let label: any = "",
      style: any = {},
      cl = sel === i ? "selected " : "";
    if (id === 0) {
      if (
        sel >= 0 &&
        (i % 9 === sel % 9 ||
          Math.floor(i / 9) === Math.floor(sel / 9) ||
          (v && v === a[sel]))
      )
        cl += " related";
      if (v && !g.fixed[i])
        style.color = v === g.ans[i] ? "var(--accent)" : "#ff6587";
      if (i % 3 === 2 && i % 9 !== 8) style.borderRight = "2px solid #718197";
      if (i % 27 >= 18 && i < 72) style.borderBottom = "2px solid #718197";
      label = v || (
        <small>
          {range(9).map((j) => (g.notes[i] & (2 << j) ? j + 1 : ""))}
        </small>
      );
    }
    if (id === 2) {
      style.backgroundImage = 'url("' + url + '")';
      style.backgroundSize = n * 100 + "% " + n * 100 + "%";
      style.backgroundPosition =
        ((v % n) * 100) / (n - 1) +
        "% " +
        (Math.floor(v / n) * 100) / (n - 1) +
        "%";
      if (v === i) style.outline = "1px solid var(--accent)";
    }
    if (id === 3) {
      if (a[i] === 1 || (status && g.field?.[i] === -1)) {
        let f = g.field[i];
        label = f < 0 ? <Bomb /> : f || "";
        style.background = "#090d17";
        style.color = colors[f] || "#ff5269";
      } else if (v === 2) label = <Flag />;
    }
    if (id === 4) {
      let show = g.open.includes(i) || sel === i || g.wait?.includes(i);
      label = show ? "◆★♠♣☀☂☯☢☣♛♞♟⚡⚙♥▲✿✦"[v] : "?";
      style.color = show ? colors[(v % 8) + 1] : "#596981";
    }
    if (id === 5) {
      label = <NodeTile g={g} i={i} v={v} />;
    }
    if (id === 6) label = v === a.length - 1 ? "" : v + 1;
    if (id === 7 && v) {
      label = v;
      style.background = colors[((Math.log2(v) - 1) % 8) + 1];
      style.color = "#091525";
    }
    if (id === 9)
      style.background =
        colors[
          v ||
            (g.shape.some(([x, y]: number[]) => (y + g.y) * 10 + g.x + x === i)
              ? g.color
              : 0)
        ] || "#111826";
    if (id === 11) {
      if (ray.includes(i)) cl += " lit";
      label = !i
        ? v === 1
          ? "╱"
          : v === 2
            ? "╲"
            : "→"
        : i === a.length - 1
          ? "◎"
          : v === 1
            ? "╱"
            : v === 2
              ? "╲"
              : "";
    }
    if (id === 12) {
      label =
        i === g.pos ? (
          <Bot />
        ) : v === "$" ? (
          <Box />
        ) : g.goals.includes(i) ? (
          <CircleDot />
        ) : (
          ""
        );
      cl += v === "#" ? " brick" : v === "$" ? " crate" : "";
      style.background = v === "#" ? "#394256" : "#101622";
      style.color = g.goals.includes(i) ? colors[1] : colors[4];
    }
    if (id === 11 && ray.includes(i)) {
      const ix = ray.indexOf(i);
      label = (
        <>
          <svg viewBox="0 0 50 50" className="laser-path">
            {[ray[ix - 1], ray[ix + 1]].map((j, b) =>
              j === undefined ? null : (
                <path
                  key={b}
                  d="M25 25V-2"
                  stroke="#ff5068"
                  strokeWidth="3"
                  transform={"rotate(" + 90 * near(i, n).indexOf(j) + " 25 25)"}
                />
              ),
            )}
          </svg>
          <span>{label}</span>
        </>
      );
      cl += " beam-on";
    }
    if (id === 14) {
      label = <span />;
      if (v) cl += " lit";
    }
    if ((id === 7 && v) || (id === 9 && style.background !== "transparent"))
      cl += " block";
    if (id === 4 && label === "?") cl += " reverse";
    if (id === 3 && a[i] !== 1) cl += " closed";
    if (i === guideNode) cl += " tour-node";
    if (id === 5 && g.live.includes(i)) cl += " powered";

    return (
      <button
        key={[3, 4, 6, 7, 12, 14].includes(id) ? i + "-" + v + "-" + cl : i}
        style={style}
        className={cl}
        draggable={id === 2 && v !== i}
        onDragStart={() => setDrag(i)}
        onDragEnd={() => setDrag(-1)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (id === 2 && drag >= 0) click(i);
          setDrag(-1);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          if (id === 3 && !status && v !== 1) {
            a[i] = v ? 0 : 2;
            refresh();
          }
        }}
        onClick={() => click(i)}
      >
        {label}
      </button>
    );
  }
  return (
    <div className="game">
      <section className="arena">
        {id === 1 ? (
          <div className="tubes">
            {a.map((t: number[], i: number) => (
              <button
                key={i}
                className={
                  (g.shape || "") +
                  " " +
                  (g.ice === i && !g.moves ? "frozen " : "") +
                  (sel === i ? "up " : "") +
                  (anim?.[0] === i ? "pour" : anim?.[1] === i ? "fill" : "")
                }
                onClick={() => click(i)}
              >
                {t.map((v, j) => (
                  <i
                    key={j}
                    style={{
                      background:
                        g.hidden && j < t.length - 1 ? "#374559" : colors[v],
                    }}
                  >
                    {g.hidden && j < t.length - 1 ? "?" : ""}
                  </i>
                ))}
              </button>
            ))}
          </div>
        ) : id === 10 ? (
          <Lock {...{ g, number, guess }} />
        ) : id === 8 ? (
          <Snake {...{ g, direction, ms, run }} />
        ) : id === 13 ? (
          <Lines {...{ g, colors, backup, refresh }} />
        ) : preview ? (
          <img src={url} width="100%" />
        ) : (
          <div
            className={"grid g" + id}
            style={{ gridTemplateColumns: "repeat(" + n + ",1fr)" }}
          >
            {a.map(cell)}
          </div>
        )}
      </section>
      <aside className="panel tools">
        <b>
          {time(g.sec)}　/　{g.moves} ходов
        </b>
        {guiding && !g.moves ? (
          firstMove
        ) : (
          <p>
            {id === 7 && g.stage ? "Финал партии. " : ""}
            {tips[id]}
          </p>
        )}
        {[7, 8, 9].includes(id) && (
          <progress
            aria-label="Прогресс партии"
            value={id === 7 ? Math.max(...a) : g.score}
            max={id === 7 ? 2048 : id === 8 ? 1500 : 1000}
          />
        )}
        {id === 1 && (
          <>
            <b>
              {g.level === 0
                ? "Бесконечный"
                : g.level
                  ? "Уровень " + g.level
                  : "Свободная партия"}{" "}
              · ★★★ ≤ {g.par ?? "—"}
            </b>
            <p>
              {g.hidden ? "Нижние цвета скрыты. " : ""}
              {g.ice >= 0 && !g.moves ? "Лёд растает после первого хода." : ""}
            </p>
            <select
              aria-label="Форма колбы"
              value={g.shape || ""}
              onChange={(e) => {
                g.shape = e.target.value;
                refresh();
              }}
            >
              <option value="">Пробирка</option>
              <option value="square">Кювета</option>
              <option value="wide">Стакан</option>
              <option value="slim">Цилиндр</option>
            </select>
          </>
        )}
        {id === 3 && (
          <button
            onClick={() => {
              g.flag = !g.flag;
              refresh();
            }}
          >
            ⚑ {g.bombs - a.filter((x: number) => x === 2).length} ·{" "}
            {g.flag ? "Флажки" : "Раскрытие"}
          </button>
        )}
        {id === 0 && (
          <div className="digits">
            {range(id === 0 ? 9 : 10).map((i) => (
              <button key={i} onClick={() => number(id === 0 ? i + 1 : i)}>
                {id === 0 ? i + 1 : i}
              </button>
            ))}
            <button onClick={() => number(id === 0 ? 0 : -1)}>⌫</button>
          </div>
        )}
        {id === 5 && (
          <>
            <b>
              Питание · {g.live.length} / {a.length}
            </b>
            <progress value={g.live.length} max={a.length} />
          </>
        )}
        {id === 8 && (
          <>
            <b style={{ display: "block", margin: "8px 0" }}>
              Маяки · {g.score / 100} / 15
            </b>
            <label>
              Скорость{" "}
              <select
                value={pace}
                onChange={(e) => {
                  setPace(+e.target.value);
                  e.target.blur();
                }}
              >
                <option value={1.5}>Медленно</option>
                <option value={1}>Обычно</option>
                <option value={0.7}>Быстро</option>
              </select>
            </label>
          </>
        )}
        {id === 13 && (
          <>
            <b>
              Заполнено · {Object.values(g.lines).flat().length} / {a.length}
            </b>
            <button
              onClick={() => {
                backup();
                g.sel = -1;
                g.lines = {};
                refresh();
              }}
            >
              Очистить линии
            </button>
          </>
        )}
        {id === 0 && (
          <>
            <button
              className={g.pencil ? "active" : ""}
              onClick={() => {
                g.pencil = !g.pencil;
                refresh();
              }}
            >
              Заметки
            </button>
            <button
              disabled={sel < 0 || !!g.fixed[sel]}
              onClick={() => number(g.ans[sel], true)}
            >
              <Lightbulb /> Подсказка
            </button>
          </>
        )}
        {id === 1 && (
          <button
            onClick={() => {
              if (anim) return;
              if (g.path.length) {
                g.hints++;
                tube(g.path[0][0], g.path[0][1]);
              } else undo();
            }}
          >
            <Lightbulb /> {g.path.length ? "Показать ход" : "Вернуться на ход"}
          </button>
        )}
        {id === 2 && (
          <>
            <button onClick={() => peek(!preview)}>
              {preview ? "К игре" : "Оригинал"}
            </button>
            <div className="row">
              {art.map((v, i) => (
                <button
                  key={i}
                  onClick={() => {
                    g.scene = i;
                    setPic("");
                  }}
                >
                  <img width="48" src={v} />
                </button>
              ))}
            </div>
            <label>
              Своя картинка
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  let f = e.target.files?.[0];
                  if (!f) return;
                  let im = new Image();
                  im.onload = () => {
                    let c = document.createElement("canvas");
                    c.width = 1200;
                    c.height = (1200 * im.height) / im.width;
                    if (c.height > 1600) {
                      c.width = (1600 * im.width) / im.height;
                      c.height = 1600;
                    }
                    c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
                    setPic(c.toDataURL("image/jpeg", 0.9));
                    URL.revokeObjectURL(im.src);
                  };
                  im.src = URL.createObjectURL(f);
                }}
              />
            </label>
          </>
        )}
        {id === 9 && <b>Ряды · {g.score / 100} / 10</b>}
        {id === 7 && <b>Максимальная плитка · {Math.max(...a)} / 2048</b>}
        {[7, 8, 9].includes(id) && <h3>{g.score} очков</h3>}
        {realtime && (
          <button
            className="primary"
            onClick={() => {
              if (run) queue.current = [];
              setRun(!run);
            }}
          >
            {run ? <Pause /> : <Start />}
            {run ? "Пауза" : "Старт"}
          </button>
        )}
        {[7, 8, 9, 12].includes(id) && (
          <div className="row">
            {["↑", "→", "↓", "←"].map((v, d) => (
              <button key={v} onClick={() => direction(d)}>
                {v}
              </button>
            ))}
          </div>
        )}
        {!!g.undo.length && (
          <button onClick={undo}>
            <Undo2 /> Отменить ход
          </button>
        )}
        <button onClick={() => restart(g.l)}>
          <RotateCcw /> Сначала
        </button>
      </aside>
    </div>
  );
}
