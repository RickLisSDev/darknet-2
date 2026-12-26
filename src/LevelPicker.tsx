import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Layers } from "lucide-react";
const tiers = ["Очень легко", "Легко", "Нормально", "Сложно", "Очень сложно"];
export function LevelPicker({ g, cleared, pick }: any) {
  const [visible, toggle] = useState(false),
    [page, set] = useState(Math.min(19, Math.floor((g.stage || 1) / 50))),
    [number, type] = useState(String(g.stage || 1));
  const first = (i: number) => 50 * i || 1,
    last = (i: number) => (i === 19 ? 1000 : i * 50 + 49);
  const done = new Set(cleared as number[]);
  function choose(n: number) {
    if (n < 1 || n > 1000 || !Number.isInteger(n)) return;
    toggle(false);
    pick(n);
  }
  return (
    <div className="route-picker">
      <button title="Выбрать уровень" onClick={() => toggle(!visible)}>
        <Layers />
        {g.stage && (
          <small aria-hidden="true">
            {tiers[Math.min(4, Math.floor(g.stage / 200))]}
          </small>
        )}
        {g.stage ? "Уровень " + g.stage + " / 1000" : "Выбрать уровень"}
      </button>
      {visible && (
        <div className="route-map">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              choose(+number);
            }}
          >
            <b>Пройдено {done.size} / 1000</b>
            <input
              type="number"
              aria-label="Перейти на уровень"
              min="1"
              max="1000"
              required
              value={number}
              onChange={(e) => type(e.target.value)}
            />
            <button>Перейти</button>
            <button type="button" onClick={() => toggle(false)}>
              ×
            </button>
          </form>
          <progress max={1000} value={done.size} />
          <div className="chapters">
            {tiers.map((t, i) => (
              <button
                type="button"
                key={t}
                className={Math.floor(page / 4) === i ? "active" : ""}
                onClick={() => {
                  set(i * 4);
                  type(String(i * 200 || 1));
                }}
              >
                {t}
                <br />
                {i * 200 || 1}–{i === 4 ? 1000 : i * 200 + 199}
              </button>
            ))}
          </div>
          <div className="route-pages">
            <button disabled={!page} onClick={() => set(page - 1)}>
              <ChevronLeft />
            </button>
            <select
              value={page}
              aria-label="Диапазон уровней"
              onChange={(e) => set(+e.target.value)}
            >
              {Array.from({ length: 20 }, (_, i) => (
                <option value={i} key={i}>
                  {first(i)} – {last(i)}
                </option>
              ))}
            </select>
            <button disabled={page === 19} onClick={() => set(page + 1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="route-levels">
            {Array.from({ length: last(page) - first(page) + 1 }, (_, j) => {
              const i = first(page) + j;
              return (
                <button
                  key={i}
                  className={
                    (done.has(i) ? "cleared " : "") +
                    (i === g.stage ? "active" : "")
                  }
                  onClick={() => choose(i)}
                >
                  {i}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
