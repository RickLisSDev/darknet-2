import React, { useRef } from "react";
import { near, range } from "./engine";
import { trace } from "./gestures";

export function Snake({ g, direction, ms, run }: any) {
  const swipe = useRef<number[]>([]);
  const pos = (i: number) =>
    "translate(" +
    ((i % 16) * 32 + 16) +
    "px," +
    (Math.floor(i / 16) * 32 + 16) +
    "px)";
  return (
    <div className="serpent">
      <svg
        viewBox="0 0 512 512"
        onPointerDown={(e) => {
          swipe.current = [e.clientX, e.clientY];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const x = e.clientX - swipe.current[0],
            y = e.clientY - swipe.current[1];
          if (Math.max(Math.abs(x), Math.abs(y)) < 17) return;
          direction(
            Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0,
          );
          swipe.current = [e.clientX, e.clientY];
        }}
      >
        <defs>
          <pattern
            id="dots16"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path d="M32 0H0V32" stroke="#24354b" fill="none" />
            <circle cx="16" cy="16" r="1.25" fill="#324760" />
          </pattern>
        </defs>
        <rect width="512" height="512" fill="url(#dots16)" />
        <g style={{ transform: pos(g.food) }}>
          <circle className="ping" r="13" stroke="#ff6289" fill="none" />
          <circle r="9" fill="#ff527c" />
          <circle cx="-3" cy="-3" r="3" fill="white" />
        </g>
        {g.a
          .map((i: number, j: number) => (
            <g
              key={j}
              style={{
                transform: pos(i),
                transition: "transform " + ms * 0.83 + "ms linear",
              }}
            >
              <rect
                x="-14"
                y="-14"
                width="28"
                height="28"
                rx="10"
                fill={j ? "#28efbb" : "#cbfff3"}
                opacity={1 - (0.58 * j) / g.a.length}
              />
              {!j && (
                <g
                  transform={"rotate(" + (g.dir - 1) * 90 + ")"}
                  fill="#092135"
                >
                  <circle cx="5" cy="-6" r="3" />
                  <circle cx="5" cy="6" r="3" />
                </g>
              )}
            </g>
          ))
          .reverse()}
      </svg>
      {!run && (
        <b>{g.moves ? "Пауза · Пробел" : "Старт → · стрелки или WASD"}</b>
      )}
    </div>
  );
}
export function NodeTile({ g, i, v }: any) {
  const powered = g.live.includes(i),
    source = i === Math.floor(g.a.length / 2);
  return (
    <svg
      viewBox="0 0 60 60"
      aria-label={source ? "Источник питания" : "Повернуть узел"}
      style={{ color: powered ? "#55ffd4" : "#8099b9" }}
    >
      <g key={v} className="wires">
        {near(i, g.n).map((j, d) => {
          const match = g.a[j] & (1 << ((d + 2) % 4));
          return v & (1 << d) ? (
            <g key={d} transform={"rotate(" + 90 * d + " 30 30)"}>
              <path d="M30 30V0" stroke="#050d1c" strokeWidth="14" />
              <path d="M30 30V0" stroke="currentColor" strokeWidth="8" />
              <rect
                x="22"
                y="1"
                width="16"
                height="5"
                rx="2"
                fill={match ? "currentColor" : "#ff617f"}
              />
            </g>
          ) : null;
        })}
      </g>
      <circle
        cx="30"
        cy="30"
        r={source ? 15 : 9}
        fill={source ? "#ffdb68" : "#0b172b"}
        stroke={source ? "#fff1c4" : "currentColor"}
        strokeWidth="3"
      />
      {source ? (
        <path d="M32 18L22 32H29L27 42L38 27H31Z" fill="#162233" />
      ) : (
        <circle cx="30" cy="30" r="4" fill="currentColor" />
      )}
    </svg>
  );
}
export function Lines({ g, colors, backup, refresh }: any) {
  const { a, n, lines } = g;
  const last = useRef(-1);
  function draw(i: number, start = false) {
    if (!start && last.current === i) return;
    if (start) backup();
    let changed = false;
    const path = lines[g.sel],
      from = path?.at(-1);
    if (
      !start &&
      from != null &&
      (i % n === from % n || Math.floor(i / n) === Math.floor(from / n))
    ) {
      const step = Math.sign(i - from) * (i % n === from % n ? n : 1);
      for (let j = from; j !== i;) {
        j += step;
        if (!trace(g, j, false)) break;
        changed = true;
      }
    } else changed = trace(g, i, start);
    last.current = i;
    if (changed) {
      g.moves++;
      refresh();
    } else if (start) g.undo.pop();
  }
  return (
    <div
      className="grid g13"
      style={{
        gridTemplateColumns: "repeat(" + n + ",1fr)",
        touchAction: "none",
      }}
      onPointerDown={(e) => {
        const b = (e.target as Element).closest("button");
        if (!b || e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        draw(Number(b.dataset.tile), true);
      }}
      onPointerMove={(e) => {
        const el = e.currentTarget;
        if (!el.hasPointerCapture(e.pointerId)) return;
        const b = el.firstElementChild!.getBoundingClientRect();
        const x = Math.floor((e.clientX - b.left) / b.width),
          y = Math.floor((e.clientY - b.top) / b.height);
        if (x >= 0 && y >= 0 && x < n && y < n) draw(x + y * n);
      }}
    >
      {a.map((v: number, i: number) => {
        const k = Object.keys(lines).find((k) => lines[k].includes(i)),
          path = k ? lines[k] : [],
          j = path.indexOf(i),
          color = colors[v || Number(k)];
        return (
          <button
            key={i}
            data-tile={i}
            onClick={(e) => {
              if (!e.detail) draw(i, true);
            }}
            style={{ color, background: k ? color + "22" : undefined }}
          >
            <svg viewBox="0 0 50 50">
              {[path[j - 1], path[j + 1]].map((h) =>
                h === undefined ? null : (
                  <path
                    key={h}
                    d="M25 25V-1"
                    stroke="currentColor"
                    strokeWidth="11"
                    strokeLinecap="round"
                    transform={
                      "rotate(" + 90 * near(i, n).indexOf(h) + " 25 25)"
                    }
                  />
                ),
              )}
              {!!v && (
                <>
                  <circle cx="25" cy="25" r="15" fill="currentColor" />
                  <text
                    x="25"
                    y="30"
                    fontSize="15"
                    fontWeight="bold"
                    textAnchor="middle"
                    fill="#091325"
                  >
                    {v}
                  </text>
                </>
              )}
              {k && +k === g.sel && i === path.at(-1) && (
                <circle
                  className="ping"
                  cx="25"
                  cy="25"
                  r="18"
                  stroke="white"
                  fill="none"
                />
              )}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
export function Lock({ g, number, guess }: any) {
  return (
    <div className="vault">
      <header>
        КОДОВЫЙ ЗАМОК <span>Попытка {g.a.length + 1} / 10</span>
      </header>
      {g.l < 4 && (
        <p className="intel">
          В коде нет цифр{" "}
          {range(10)
            .filter((i) => !g.ans.includes(String(i)))
            .slice(0, 4 - g.l)
            .join(", ")}
        </p>
      )}
      <div className="slots">
        {range(4).map((i) => (
          <b
            className={i === g.input.length ? "focus" : ""}
            key={i + "-" + g.input[i]}
          >
            {g.input[i] ?? "·"}
          </b>
        ))}
      </div>
      <div className="keypad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((k) => (
          <button
            key={k}
            disabled={g.input.includes(String(k)) || g.input.length === 4}
            onClick={() => number(k)}
          >
            {k}
          </button>
        ))}
        <button disabled={!g.input} onClick={() => number(-1)}>
          ⌫
        </button>
        <button
          className="primary"
          disabled={g.input.length !== 4}
          onClick={guess}
        >
          Проверить
        </button>
      </div>
      <div className="attempt">
        <span>Ваш код</span>
        <strong>На месте</strong>
        <em>В другом месте</em>
      </div>
      {!g.a.length && (
        <p>Введите четыре разные цифры. Ноль может быть первым.</p>
      )}
      {g.a
        .slice()
        .reverse()
        .map(([s, x, y]: any, i: number) => (
          <div className="attempt" key={g.a.length - i}>
            <b>{s}</b>
            <strong>{x}</strong>
            <em>{y}</em>
          </div>
        ))}
    </div>
  );
}
