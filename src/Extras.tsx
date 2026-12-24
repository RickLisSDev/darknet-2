import React, { useEffect, useRef, useState } from "react";
import { range } from "./engine";
import { kinds, sizes, hint } from "./variants";
import { time } from "./Play";
import { art } from "./art";
export function Options({ g, change, p }: any) {
  let [c, set] = useState<any>({
    mode: g.mode || 0,
    n: g.n,
    level: g.level ?? 1,
    size: g.size || 0,
    rotate: g.rotate,
    l: g.l,
    scene: g.scene,
  });
  function pick(k: string, v: any) {
    set({ ...c, [k]: v });
  }
  return (
    <details className="options">
      <summary>Режим и новая партия</summary>
      <div className="row">
        {g.id === 0 ? (
          <>
            <select
              aria-label="Режим судоку"
              value={c.mode}
              onChange={(e) => pick("mode", +e.target.value)}
            >
              {kinds.map((s, i) => (
                <option key={i} value={i}>
                  {s}
                </option>
              ))}
            </select>
            {[0, 2].includes(c.mode) && (
              <select
                aria-label="Размер"
                value={c.n}
                onChange={(e) => pick("n", +e.target.value)}
              >
                {[6, 9, 16].map((n) => (
                  <option key={n} value={n}>
                    {n}×{n}
                  </option>
                ))}
              </select>
            )}
          </>
        ) : g.id === 1 ? (
          <>
            <select
              aria-label="Номер уровня"
              value={c.level}
              onChange={(e) => pick("level", +e.target.value)}
            >
              <option value="0">Бесконечный</option>
              {range(1000).map((i) => (
                <option key={i} value={i + 1}>
                  Уровень {i + 1} {"★".repeat(p.stars[i + 1] || 0)}
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <select
              aria-label="Детали"
              value={c.size}
              onChange={(e) => pick("size", +e.target.value)}
            >
              {sizes.map(([w, h], i) => (
                <option key={i} value={i}>
                  {w * h} деталей
                </option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                checked={!!c.rotate}
                onChange={(e) => pick("rotate", e.target.checked)}
              />{" "}
              Вращение
            </label>
          </>
        )}
        {((g.id === 0 && c.mode !== 3) || (g.id === 1 && !c.level)) && (
          <select
            aria-label="Сложность"
            value={c.l}
            onChange={(e) => pick("l", +e.target.value)}
          >
            {["Легко", "Обычно", "Средне", "Сложно", "Эксперт"].map((v, i) => (
              <option key={i} value={i}>
                {v}
              </option>
            ))}
          </select>
        )}
        <button className="primary" onClick={() => change(c)}>
          Начать
        </button>
      </div>
    </details>
  );
}
export function Sudoku({ g, refresh, blocked }: any) {
  const { a, n, sel, ans, fixed, notes, mode } = g,
    w = n === 6 ? 3 : Math.sqrt(n),
    h = n / w;
  function enter(v: number) {
    if (sel < 0 || fixed[sel]) return;
    g.undo.push({ a: a.slice(), notes: notes.slice() });
    if (g.undo.length > 80) g.undo.shift();
    if (g.pencil && v) notes[sel] ^= 1 << v;
    else {
      a[sel] = v;
      notes[sel] = 0;
    }
    g.explain = "";
    g.moves++;
    if (a.every((x: number, i: number) => x === ans[i])) g.status = 1;
    refresh();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        blocked ||
        e.ctrlKey ||
        e.altKey ||
        (e.target as Element)?.matches?.("input,select")
      )
        return;
      if (/^[0-9a-g]$/i.test(e.key)) {
        let v = parseInt(e.key, 17);
        if (v <= n) enter(v);
      }
      if (e.key === "Backspace") enter(0);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <div className="game">
      <section className="arena">
        <div
          className={"grid sudoku n" + n}
          style={{ gridTemplateColumns: "repeat(" + n + ",1fr)" }}
        >
          {a.map((v: number, i: number) => {
            let x = i % n,
              y = Math.floor(i / n),
              c = g.cages.find((c: any) => c.cells.includes(i));
            return (
              <button
                key={i}
                onClick={() => {
                  g.sel = i;
                  refresh();
                }}
                className={
                  sel === i
                    ? "selected"
                    : mode === 1 && (x === y || x + y === n - 1)
                      ? "diag"
                      : sel >= 0 &&
                          (sel % n === x ||
                            Math.floor(sel / n) === y ||
                            (v && v === a[sel]))
                        ? "related"
                        : ""
                }
                style={{
                  color: fixed[i]
                    ? ""
                    : v && v !== ans[i]
                      ? "#ff648a"
                      : "var(--accent)",
                  borderRight: (x + 1) % w === 0 ? "2px solid #7789a4" : "",
                  borderBottom: (y + 1) % h === 0 ? "2px solid #7789a4" : "",
                  backgroundColor:
                    c && g.cages.indexOf(c) % 2 ? "#383053" : undefined,
                }}
              >
                {c && c.cells[0] === i && <sup>{c.sum}</sup>}
                {v || (
                  <small>
                    {range(n)
                      .filter((j) => notes[i] & (2 << j))
                      .map((j) => j + 1)
                      .join(" ")}
                  </small>
                )}
              </button>
            );
          })}
        </div>
      </section>
      <aside className="panel tools">
        <b>
          {kinds[mode]} · {time(g.sec)}
        </b>
        <p>
          {mode === 3
            ? g.date
            : mode === 2
              ? "От левой метки до следующей метки или конца строки сумма чисел равна метке."
              : mode === 1
                ? "Обе диагонали тоже должны содержать цифры 1–9 без повторов."
                : "Заполните строки, столбцы и блоки без повторов."}
        </p>
        <div
          className="digits"
          style={{ gridTemplateColumns: n === 16 ? "repeat(4,1fr)" : "" }}
        >
          {range(n).map((i) => (
            <button key={i} onClick={() => enter(i + 1)}>
              {i + 1}
            </button>
          ))}
          <button onClick={() => enter(0)}>⌫</button>
        </div>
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
          onClick={() => {
            [g.sel, g.explain] = hint(g);
            g.hints++;
            refresh();
          }}
        >
          Объяснить ход
        </button>
        {g.explain && <p>{g.explain}</p>}
        <button
          disabled={!g.undo.length}
          onClick={() => {
            Object.assign(g, g.undo.pop());
            g.explain = "";
            refresh();
          }}
        >
          Отменить ход
        </button>
      </aside>
    </div>
  );
}
function outline(v: number, w: number, h: number) {
  let path = new Path2D(),
    x = v % w,
    y = Math.floor(v / w);
  path.moveTo(0, 0);
  const edges = [y ? 1 : 0, x < w - 1 ? 1 : 0, y < h - 1 ? -1 : 0, x ? -1 : 0];
  edges.forEach((s, i) => {
    const dot = (u: number, t: number) =>
      [
        [u, -t],
        [1 + t, u],
        [1 - u, 1 + t],
        [-t, 1 - u],
      ][i];
    for (let [u, t] of [
      [0.35, 0],
      [0.35, 0.04],
      [0.3, 0.1],
      [0.32, 0.18],
      [0.4, 0.22],
      [0.6, 0.22],
      [0.68, 0.18],
      [0.7, 0.1],
      [0.65, 0.04],
      [0.65, 0],
      [1, 0],
    ]) {
      let [a, b] = dot(u, t * s);
      path.lineTo(a, b);
    }
  });
  path.closePath();
  return path;
}
export function Puzzle({ g, p, refresh }: any) {
  let { a, n, rows, turns, sel } = g;
  let [zoom, scale] = useState(1),
    [preview, peek] = useState(false),
    [img, set] = useState<HTMLImageElement>(),
    [error, warn] = useState("");
  let canvas = useRef<HTMLCanvasElement>(null),
    drag = useRef(-1);
  let url = p.pic || art[g.scene || 0];
  useEffect(() => {
    let im = new Image();
    im.onload = () => set(im);
    im.src = url;
    return () => {
      im.onload = null;
    };
  }, [url]);
  const right = (i: number) => a[i] === i && !turns[i];
  function finish() {
    g.moves++;
    g.sel = -1;
    if (a.every((_: any, i: number) => right(i))) g.status = 1;
    refresh();
  }
  function backup() {
    g.undo.push({ a: a.slice(), turns: turns.slice() });
    if (g.undo.length > 30) g.undo.shift();
  }
  function rotate(i: number) {
    if (!g.rotate || i < 0 || right(i)) return;
    backup();
    turns[i] = (turns[i] + 1) % 4;
    finish();
  }
  function choose(i: number, j = sel) {
    if (right(i)) return;
    if (j < 0 || i === j) {
      g.sel = i;
      refresh();
      return;
    }
    if (right(j)) return;
    backup();
    [a[i], a[j]] = [a[j], a[i]];
    [turns[i], turns[j]] = [turns[j], turns[i]];
    finish();
  }
  useEffect(() => {
    let c = canvas.current;
    if (!c || !img) return;
    let ctx = c.getContext("2d")!,
      unit = Math.min(250, Math.floor(3600 / n));
    c.width = unit * n;
    c.height = unit * rows;
    ctx.scale(unit, unit);
    for (let i of range(a.length)) {
      let v = a[i],
        fit = right(i);
      ctx.save();
      ctx.translate((i % n) + 0.5, Math.floor(i / n) + 0.5);
      ctx.rotate((turns[i] * Math.PI) / 2);
      if (!fit) ctx.scale(0.67, 0.67);
      ctx.translate(-0.5, -0.5);
      let path = outline(v, n, rows);
      ctx.save();
      ctx.clip();
      ctx.drawImage(img, -(v % n), -Math.floor(v / n), n, rows);
      ctx.restore();
      ctx.strokeStyle = i === sel ? "#46ffc3" : fit ? "#ffffff33" : "#ffffff88";
      ctx.lineWidth = i === sel ? 0.05 : 0.012;
      ctx.stroke(path);
      ctx.restore();
    }
  }, [img, g.moves, sel, preview, a]);
  function index(e: any) {
    let b = e.currentTarget.getBoundingClientRect();
    return (
      Math.floor(((e.clientX - b.left) * n) / b.width) +
      n * Math.floor(((e.clientY - b.top) * rows) / b.height)
    );
  }
  return (
    <div className="game">
      <section className="arena puzzle">
        <div style={{ width: zoom * 100 + "%" }}>
          {preview ? (
            <img src={url} width="100%" />
          ) : (
            <canvas
              ref={canvas}
              style={{ width: "100%" }}
              onContextMenu={(e) => {
                e.preventDefault();
                rotate(index(e));
              }}
              onPointerDown={(e) => {
                if (!e.button) drag.current = index(e);
              }}
              onPointerUp={(e) => {
                if (e.button) return;
                let i = index(e);
                choose(i, drag.current === i ? sel : drag.current);
                drag.current = -1;
              }}
            />
          )}
        </div>
      </section>
      <aside className="panel tools">
        <b>
          {a.filter((_: any, i: number) => right(i)).length} / {a.length} ·{" "}
          {time(g.sec)}
        </b>
        <p>
          Перетащите деталь или выберите две для обмена.{" "}
          {g.rotate && "Правая кнопка вращает деталь."}
        </p>
        <label>
          Масштаб {zoom * 100}%
          <input
            type="range"
            min="1"
            max="8"
            step=".5"
            value={zoom}
            onChange={(e) => scale(+e.target.value)}
          />
        </label>
        {g.rotate && (
          <button disabled={sel < 0} onClick={() => rotate(sel)}>
            Повернуть ↻
          </button>
        )}
        <button onClick={() => peek(!preview)}>
          {preview ? "К игре" : "Оригинал"}
        </button>
        <button
          onClick={() => {
            backup();
            const edge = (v: number) =>
              v < n || v >= a.length - n || v % n === 0 || v % n === n - 1;
            let free = range(a.length).filter((i) => !right(i)),
              pool = free
                .map((i) => [a[i], turns[i]])
                .sort((a, b) => +edge(b[0]) - +edge(a[0]));
            free
              .sort((a, b) => +edge(b) - +edge(a))
              .forEach((i, j) => {
                [a[i], turns[i]] = pool[j];
              });
            finish();
          }}
        >
          Края по периметру
        </button>
        <button
          disabled={!g.undo.length}
          onClick={() => {
            Object.assign(g, g.undo.pop());
            g.sel = -1;
            refresh();
          }}
        >
          Отменить ход
        </button>
        <h3>Галерея</h3>
        <div className="gallery">
          {[...art, ...p.gallery].map((v, i) => (
            <button
              key={i}
              onClick={() => {
                p.pic = i < 3 ? "" : v;
                g.scene = i < 3 ? i : 0;
                refresh();
              }}
            >
              <img width="58" src={v} />
            </button>
          ))}
        </div>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            let f = e.target.files?.[0];
            if (!f) return;
            let im = new Image(),
              src = URL.createObjectURL(f);
            im.onerror = () => {
              warn("Не удалось открыть изображение");
              URL.revokeObjectURL(src);
            };
            im.onload = () => {
              URL.revokeObjectURL(src);
              let c = document.createElement("canvas"),
                s = Math.min(1, 1400 / Math.max(im.width, im.height));
              c.width = Math.max(1, im.width * s);
              c.height = Math.max(1, im.height * s);
              c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
              p.pic = c.toDataURL("image/jpeg", 0.84);
              p.gallery = [
                p.pic,
                ...p.gallery.filter((v: string) => v !== p.pic),
              ].slice(0, 8);
              warn("");
              refresh();
            };
            im.src = src;
          }}
        />
        {error}
        {p.pic && (
          <button
            onClick={() => {
              p.gallery = p.gallery.filter((v: string) => v !== p.pic);
              p.pic = "";
              refresh();
            }}
          >
            Убрать из галереи
          </button>
        )}
      </aside>
    </div>
  );
}
