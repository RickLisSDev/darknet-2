import React from "react";
import { Fan, Cpu } from "lucide-react";
import { rate, power } from "./economy";
import "./market.css";
export function Miner({ p, update, go }: any) {
  const r = p.rig;
  return (
    <div className="miner panel">
      <h2>
        <Cpu /> Виртуальная ферма
      </h2>
      <div className="rig-display">
        <div className="fans">
          {[0, 1, 2].map((n) => (
            <Fan
              key={n}
              className={r.running ? "spinning" : ""}
              style={{ animationDuration: r.boost ? ".45s" : "1.8s" }}
            />
          ))}
        </div>
        <strong>{r.running ? rate(r) : 0} DC/мин</strong>
      </div>
      <progress max={60} value={r.progress} />
      <p>
        До следующего DC · {Math.ceil((60 - r.progress) / rate(r))} с　|　Добыто{" "}
        {r.total} DC
      </p>
      <div className="row">
        <button
          className="primary"
          onClick={() => {
            r.running = !r.running;
            update();
          }}
        >
          {r.running ? "Остановить" : "Запустить"}
        </button>
        <button
          disabled={!r.running || !!r.cooldown}
          onClick={() => {
            power(r);
            update();
          }}
        >
          {r.boost
            ? "Разгон · " + r.boost + " с"
            : r.cooldown
              ? "Охлаждение · " + r.cooldown + " с"
              : "Разгон ×2"}
        </button>
        <button onClick={() => go(14)}>Магазин</button>
      </div>
      <p>
        Добыча продолжается при закрытом окне фермы до выхода из аккаунта.
        Валюта зачисляется автоматически.
      </p>
      <small>Диагностика · частота 404 · канал NIGHT</small>
    </div>
  );
}
