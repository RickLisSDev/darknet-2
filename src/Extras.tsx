import { layout, snap, type Tile } from "./gestures";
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
            {[
              "Очень легко",
              "Легко",
              "Нормально",
              "Сложно",
              "Очень сложно",
            ].map((v, i) => (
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
  const [folder, setFolder] = useState<File[]>([]);
  function readPhoto(f: File) {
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
      delete g.diskPicture;
      p.pic = c.toDataURL("image/jpeg", 0.84);
      p.gallery = [
        p.pic,
        ...p.gallery.filter((v: string) => v !== p.pic),
      ].slice(0, 8);
      warn("");
      refresh();
    };
    im.src = src;
  }
  const { a, n, rows, sel } = g;
  const [zoom, scale] = useState(1),
    [preview, peek] = useState(false),
    [img, set] = useState<HTMLImageElement>(),
    [error, warn] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null),
    drag = useRef<any>(null);
  if (!g.table) {
    g.table = layout(g);
    if (g.moves > 0)
      for (let i = 0; i < a.length; i++) {
        if (a[i] !== i || g.turns[i]) continue;
        g.table[i].x = 1 + (i % n);
        g.table[i].y = (rows * 0.45 + 2) / 2 + 0.5 + Math.floor(i / n);
        snap(g.table, i, n);
      }
    g.undo = [];
    g.sel = -1;
  }
  const tiles: Tile[] = g.table,
    W = n * 2.45 + 3,
    H = rows * 1.45 + 2;
  const paths = React.useMemo(
    () => range(a.length).map((i) => outline(i, n, rows)),
    [n, rows],
  );
  const url = (g.diskPicture ?? p.pic) || art[g.scene || 0];
  useEffect(() => {
    const im = new Image();
    im.onload = () => set(im);
    im.src = url;
    return () => {
      im.onload = null;
    };
  }, [url]);
  const group = (i: number) => tiles.filter((b) => b.group === tiles[i]?.group);
  const counts = new Map<number, number>();
  tiles.forEach((b) => counts.set(b.group, (counts.get(b.group) || 0) + 1));
  const order = range(a.length).sort(
    (i, j) =>
      Number(tiles[i].group === tiles[g.sel]?.group) -
      Number(tiles[j].group === tiles[g.sel]?.group),
  );
  function backup() {
    g.undo.push({ table: structuredClone(tiles) });
    if (g.undo.length > Math.min(25, Math.ceil(3000 / a.length)))
      g.undo.shift();
  }
  function finish(i: number) {
    if (i >= 0 && snap(tiles, i, n)) {
      if (p.fx && !matchMedia("(prefers-reduced-motion: reduce)").matches)
        canvas.current?.animate(
          [{ filter: "brightness(1.2)" }, { filter: "none" }],
          { duration: 270 },
        );
      if (group(i).length === a.length) g.status = 1;
    }
    g.moves++;
    refresh();
  }
  function rotate(i: number) {
    if (!g.rotate || i < 0 || group(i).length !== 1) return;
    backup();
    g.sel = i;
    tiles[i].r = (tiles[i].r + 1) % 4;
    finish(i);
  }
  const unit = Math.min(180, Math.floor(3800 / W));
  function paint() {
    const c = canvas.current;
    if (!c || !img) return;
    const ctx = c.getContext("2d")!;
    const d = drag.current;
    const cache = d?.background;
    if (cache) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(cache, 0, 0);
    }
    ctx.setTransform(unit, 0, 0, unit, 0, 0);
    const scale = Math.max(n / img.width, rows / img.height),
      iw = img.width * scale,
      ih = img.height * scale;
    if (!cache) {
      ctx.clearRect(0, 0, W + 1, H + 1);
      ctx.strokeStyle = "#7397b788";
      ctx.lineWidth = 0.025;
      ctx.setLineDash([0.15, 0.1]);
      ctx.strokeRect(0.5, (H - rows) / 2, n, rows);
      ctx.setLineDash([]);

      ctx.globalAlpha = g.l < 2 ? 0.21 : 0.07;
      ctx.drawImage(
        img,
        (img.width - n / scale) / 2,
        (img.height - rows / scale) / 2,
        n / scale,
        rows / scale,
        0.5,
        (H - rows) / 2,
        n,
        rows,
      );
      ctx.globalAlpha = 1;
    }
    const selected = tiles[g.sel]?.group;
    for (const i of order) {
      const b = tiles[i],
        active = b.group === selected;
      if (cache && !active) continue;
      if (active && d && d.i >= 0 && !d.background) {
        const layer = document.createElement("canvas");
        layer.width = c.width;
        layer.height = c.height;
        layer.getContext("2d")!.drawImage(c, 0, 0);
        d.background = layer;
      }
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate((b.r * Math.PI) / 2);
      ctx.translate(-0.5, -0.5);
      ctx.save();
      ctx.clip(paths[i]);
      ctx.drawImage(
        img,
        (n - iw) / 2 - (i % n),
        (rows - ih) / 2 - Math.floor(i / n),
        iw,
        ih,
      );
      ctx.restore();
      ctx.strokeStyle = active
        ? "#6bffe1"
        : counts.get(b.group)! > 1
          ? "#ffffff33"
          : "#cee3ffbb";
      ctx.lineWidth = active ? 0.042 : 0.018;
      ctx.stroke(paths[i]);
      ctx.restore();
    }
  }
  useEffect(paint, [img, g.moves, sel, preview, tiles]);
  function point(e: any) {
    const b = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - b.left) * W) / b.width,
      ((e.clientY - b.top) * H) / b.height,
    ];
  }
  function hit(x: number, y: number) {
    const ctx = canvas.current!.getContext("2d")!;
    for (let j = order.length - 1; j >= 0; j--) {
      const i = order[j],
        b = tiles[i];
      if (Math.abs(x - b.x) > 0.75 || Math.abs(y - b.y) > 0.75) continue;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, b.x, b.y);
      ctx.rotate((b.r * Math.PI) / 2);
      ctx.translate(-0.5, -0.5);
      const found = ctx.isPointInPath(paths[i], x, y);
      ctx.restore();
      if (found) return i;
    }
    return -1;
  }
  function release() {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) finish(d.i);
  }
  return (
    <div className="game">
      <section className="arena puzzle">
        <div style={{ width: zoom * 100 + "%" }}>
          {preview ? (
            <img
              src={url}
              width="100%"
              style={{ aspectRatio: n + "/" + rows, objectFit: "cover" }}
            />
          ) : (
            <canvas
              ref={canvas}
              width={Math.ceil(W * unit)}
              height={Math.ceil(H * unit)}
              style={{ width: "100%", touchAction: "none" }}
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                if (drag.current) return;
                const [x, y] = point(e),
                  i = hit(x, y);
                if (e.button === 2) {
                  rotate(i);
                  return;
                }
                e.currentTarget.setPointerCapture(e.pointerId);
                const parent = e.currentTarget.parentElement!.parentElement!;
                drag.current = {
                  i,
                  x,
                  y,
                  parent,
                  left: parent.scrollLeft,
                  top: parent.scrollTop,
                  cx: e.clientX,
                  cy: e.clientY,
                };
                g.sel = i;
                refresh();
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) return;
                if (d.i < 0) {
                  d.parent.scrollTo(
                    d.left + d.cx - e.clientX,
                    d.top + d.cy - e.clientY,
                  );
                  return;
                }
                const rect = d.parent.getBoundingClientRect();
                const edgeScroll = (value: number, min: number, max: number) =>
                  value < min + 24 ? -14 : value > max - 24 ? 14 : 0;
                if (zoom > 1)
                  d.parent.scrollBy(
                    edgeScroll(e.clientX, rect.left, rect.right),
                    edgeScroll(e.clientY, rect.top, rect.bottom),
                  );
                const [x, y] = point(e);
                if (!d.moved) {
                  if (Math.hypot(x - d.x, y - d.y) < 0.035) return;
                  backup();
                  d.moved = true;
                }
                const members = group(d.i);
                let dx = x - d.x,
                  dy = y - d.y;
                for (const b of members) {
                  dx = Math.max(0.74 - b.x, Math.min(W - 0.74 - b.x, dx));
                  dy = Math.max(0.74 - b.y, Math.min(H - 0.74 - b.y, dy));
                }
                for (const b of members) {
                  b.x += dx;
                  b.y += dy;
                }
                d.x += dx;
                d.y += dy;
                paint();
              }}
              onPointerUp={release}
              onPointerCancel={release}
              onLostPointerCapture={release}
            />
          )}
        </div>
      </section>
      <aside className="panel tools">
        <b>
          В сборке {Math.max(...counts.values())} / {a.length} · {time(g.sec)}
        </b>
        <p>
          Собирайте в любом месте. Верные соседи соединятся и будут двигаться
          вместе. Тяните фон для прокрутки.{" "}
          {g.rotate && "Правая кнопка вращает деталь. Соединяйте без наклона."}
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
          <button
            disabled={sel < 0 || group(sel).length !== 1}
            onClick={() => rotate(sel)}
          >
            Повернуть ↻
          </button>
        )}
        <button onClick={() => peek(!preview)}>
          {preview ? "К игре" : "Оригинал"}
        </button>
        <button
          onClick={() => {
            backup();
            const sorted = layout(g, true);
            tiles.forEach((b, i) => {
              if (counts.get(b.group) === 1) {
                b.x = sorted[i].x;
                b.y = sorted[i].y;
              }
            });
            finish(-1);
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
        <label className="folder-select">
          Выбрать папку
          <input
            type="file"
            hidden
            multiple
            {...{ webkitdirectory: "" }}
            onChange={(e) => {
              const files = Array.from(e.target.files || [])
                .filter((f) => /\.(jpe?g|png|webp)$/i.test(f.name))
                .sort((a, b) =>
                  a.name.localeCompare(b.name, undefined, { numeric: true }),
                );
              setFolder(files);
              warn(files.length ? "" : "Нет картинок JPG, PNG или WebP");
              if (files.length) readPhoto(files[0]);
            }}
          />
        </label>
        {!!folder.length && (
          <select
            aria-label="Картинки из папки"
            onChange={(e) => readPhoto(folder[+e.target.value])}
          >
            {folder.map((f, i) => (
              <option key={i} value={i}>
                {f.name}
              </option>
            ))}
          </select>
        )}
        <div className="gallery">
          {[...art, ...p.gallery].map((v, i) => (
            <button
              key={i}
              onClick={() => {
                delete g.diskPicture;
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
            readPhoto(f);
          }}
        />
        {error}
        {p.pic && (
          <button
            onClick={() => {
              delete g.diskPicture;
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
