import React from "react";
import { queenConflicts, tangoValid } from "./logic-games";
const colors = [
  "#624076",
  "#275263",
  "#6b5334",
  "#63364a",
  "#374773",
  "#38604b",
  "#66416a",
];
export function LogicBoard({ g, refresh, restart }: any) {
  const tango = g.id === 15;
  const conflicts = tango ? new Set() : queenConflicts(g.a, g.regions, g.n);
  const valid = tango ? tangoValid(g.a, g.edges) : !conflicts.size;
  function change(index: number, backward = false) {
    if (g.done || g.fixed?.[index]) return;
    g.undo.push(g.a.slice());
    if (g.undo.length > 80) g.undo.shift();
    g.a[index] = (g.a[index] + (backward ? 2 : 1)) % 3;
    g.moves++;
    if (
      tango
        ? g.a.every(Boolean) && tangoValid(g.a, g.edges)
        : g.a.filter((v: number) => v === 2).length === g.n &&
          !queenConflicts(g.a, g.regions, g.n).size
    )
      g.status = 1;
    refresh();
  }
  return (
    <div className="game">
      <div className="arena">
        <div
          className="grid logic-grid"
          style={{ gridTemplateColumns: "repeat(" + g.n + ", 1fr)" }}
        >
          {g.a.map((v: number, i: number) => (
            <button
              key={i + "-" + v}
              aria-label={`Строка ${Math.floor(i / g.n) + 1}, столбец ${(i % g.n) + 1}`}
              data-symbol={
                tango ? ["", "sun", "moon"][v] : ["", "cross", "queen"][v]
              }
              className={conflicts.has(i) ? "conflict" : ""}
              style={{
                backgroundColor: tango ? undefined : colors[g.regions[i]],
                color: g.fixed?.[i] ? "#f9d59b" : undefined,
              }}
              disabled={!!g.fixed?.[i]}
              onClick={() => change(i)}
              onContextMenu={(e) => {
                e.preventDefault();
                change(i, true);
              }}
            >
              {tango ? ["", "☀", "☾"][v] : ["", "×", "♛"][v]}
              {tango &&
                g.edges
                  .filter(([a]: number[]) => a === i)
                  .map(([a, b, s]: number[]) => (
                    <span
                      key={b}
                      className={b - a === 1 ? "edge right" : "edge bottom"}
                    >
                      {s ? "=" : "×"}
                    </span>
                  ))}
            </button>
          ))}
        </div>
      </div>
      <aside className="tools panel">
        <p>
          {tango
            ? "Разместите по три солнца и три луны в каждой строке и столбце. Три одинаковых знака подряд запрещены. «=» соединяет одинаковые знаки, «×» — разные."
            : "Поставьте одного ферзя в каждой строке, столбце и цветной области. Ферзи не могут касаться по диагонали. Щелчок меняет пустую клетку на отметку ×, затем на ферзя."}
        </p>
        <p role="status">{valid ? "Противоречий нет" : "Есть конфликт"}</p>
        <p>{g.moves} ходов</p>
        <button
          disabled={!g.undo.length}
          onClick={() => {
            g.a = g.undo.pop();
            refresh();
          }}
        >
          Отменить ход
        </button>
        <button onClick={restart}>
          {g.stage ? "Сначала" : "Новая партия"}
        </button>
      </aside>
    </div>
  );
}
