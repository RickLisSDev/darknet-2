import React, { useEffect, useState } from "react";
import { ChevronsRight, Terminal } from "lucide-react";
import "./startup.css";

const tests = [
  [180, "Processor", "DN-64 / 8 cores @ 3.80 GHz"],
  [400, "Memory", ""],
  [1100, "Video adapter", "ORBIT GX / 8192 MB"],
  [1320, "Keyboard & mouse", "USB HID"],
  [1530, "Drive A", "3.5 in / 1.44 MB"],
  [1710, "Storage", "NVMe / 512 GB"],
  [1910, "Boot volume", "DARKNET OS 3.0"],
] as const;

function Bios({ ms }: { ms: number }) {
  const ram = Math.min(32768, Math.max(0, Math.floor((ms - 400) / 20) * 1024));
  return (
    <div className="dn-post">
      <div className="post-head">
        <div className="post-glyph">DN</div>
        <div>
          <b>DARKNET SYSTEMS</b>
          <br />
          Virtual BIOS v3.07　 /　 POST
        </div>
        <span>DN-03 / REV. 1.4</span>
      </div>
      <div className="post-caption">Power-On Self-Test</div>
      {tests.map(
        ([time, name, result]) =>
          ms >= time && (
            <div className="post-test" key={name}>
              <span>{name}</span>
              <span>{result || ram.toString().padStart(5, "0") + " MB"}</span>
              <b>{!result && ram < 32768 ? "···" : "[ OK ]"}</b>
            </div>
          ),
      )}
      {ms >= 2110 && <div className="post-ready">Booting from NVMe0…</div>}
      <i className="post-caret" />
      <div className="post-footer">DARKNET SYSTEMS　 /　 VIRTUAL HARDWARE</div>
    </div>
  );
}
const steps = [
  "Инициализация ядра",
  "Подключение модулей",
  "Загрузка профиля",
  "Подготовка рабочего стола",
  "Система готова",
];
function SystemLoad({ ms, login }: { ms: number; login: string }) {
  const value = Math.min(100, Math.floor(ms / 22));
  return (
    <div className="dn-load">
      <div className="load-grid" />
      <div className="load-top">
        <Terminal /> DN / SYSTEM <span>LOCAL　●</span>
      </div>
      <div className="load-core">
        <svg
          className="load-seal"
          viewBox="-120 -120 240 240"
          aria-hidden="true"
        >
          <circle r="111" fill="none" stroke="#719ac955" />
          <circle
            r="102"
            fill="none"
            stroke="#719ac9a0"
            strokeWidth="5"
            strokeDasharray="1 5.409"
          />
          <circle
            className="load-orbit"
            r="89"
            fill="none"
            stroke="#9786ff"
            strokeWidth="2"
            strokeDasharray="85 18 2 7 2 166"
          />
          <circle r="76" fill="#071328" stroke="#4fefcc50" />
          <circle
            transform="rotate(-90)"
            r="111"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            pathLength="100"
            strokeDasharray={value + " 100"}
          />
          <g className="load-symbol">
            <path
              fill="currentColor"
              fillRule="evenodd"
              d="M-50 -31H-14L9 -8V9L-14 32H-50V-10H-35V17H-20L-6 3V-2L-20 -16H-50Z"
            />
            <path fill="#f3faff" d="M-3 -31H16L38 4V-31H53V32H37L-3 -31Z" />
          </g>
        </svg>
        <div className="load-word">
          DARKNET <span>OS</span>
        </div>
        <div className="load-user">3.0　 /　 {login}</div>
        <div className="load-meter">
          <div style={{ width: value + "%" }} />
        </div>
        <div className="load-status">
          <span>{steps[value === 100 ? 4 : Math.floor(value / 25)]}</span>
          <b>{value}%</b>
        </div>
      </div>
    </div>
  );
}
export function Startup({
  phase,
  login,
  finish,
}: {
  phase: "bios" | "os";
  login: string;
  finish: () => void;
}) {
  const [ms, set] = useState(0);
  useEffect(() => {
    const start = performance.now(),
      duration = phase === "bios" ? 2600 : 2490;
    let frame = 0;
    function tick(now: number) {
      const elapsed = now - start;
      if (elapsed >= duration) {
        finish();
        return;
      }
      set(Math.floor(elapsed / 20) * 20);
      frame = requestAnimationFrame(tick);
    }
    function skip(e: KeyboardEvent) {
      if (["Space", "Enter", "Escape"].includes(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) finish();
      }
    }
    window.addEventListener("keydown", skip, true);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", skip, true);
    };
  }, [phase, finish]);
  return (
    <div
      className={"dn-start dn-" + phase}
      aria-label={phase === "bios" ? "Запуск BIOS" : "Загрузка DARKNET OS"}
    >
      {phase === "bios" ? (
        <Bios ms={ms} />
      ) : (
        <SystemLoad ms={ms} login={login} />
      )}
      <button type="button" className="skip-start" onClick={finish}>
        Пропустить <kbd>Space</kbd>
        <ChevronsRight />
      </button>
    </div>
  );
}
