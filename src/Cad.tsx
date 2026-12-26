import React, { useState } from "react";
import {
  Box,
  Layers,
  Axis3d,
  PenLine,
  Cylinder,
  CircleDot,
  Boxes,
  Rotate3d,
  Scan,
  Ruler,
  Save,
  Undo2,
  Redo2,
  FolderOpen,
  Search,
  X,
  Cuboid,
  Grid3x3,
  Slice,
  Compass,
  Copy,
  Move3d,
  Hexagon,
} from "lucide-react";

const tabs = [
  "Главная",
  "Кривая",
  "Поверхность",
  "Сборки",
  "Анализ",
  "Вид",
  "Инструменты",
  "Приложение",
];
const tools = [
  PenLine,
  Cuboid,
  Rotate3d,
  CircleDot,
  Cylinder,
  Slice,
  Boxes,
  Layers,
  Copy,
  Move3d,
  Axis3d,
  Ruler,
  Scan,
  Box,
];
const names = [
  "Эскиз",
  "Вытягивание",
  "Вращение",
  "Отверстие",
  "Цилиндр",
  "Фаска",
  "Объединить",
  "Вычитание",
  "Массив",
  "Переместить",
  "Плоскость",
  "Измерить",
  "Вписать",
  "Изометрия",
];
const tree = [
  "Базовая система координат",
  "Эскиз (1)",
  "Вращение (2)",
  "Эскиз (3)",
  "Вытягивание (4)",
  "Отверстие (5)",
  "Круговой массив (6)",
  "Скругление (7)",
  "Фаска (8)",
];
function Part({ angle, tilt, zoom, highlight }: any) {
  const ring = (r: number, h: number, y: number) => (
    <g transform={"translate(0 " + y + ")"}>
      <path
        d={`M${-r} 0v${h} a${r} ${r * tilt} 0 0 0 ${2 * r} 0v${-h}Z`}
        fill="url(#metal)"
      />
      <ellipse
        rx={r}
        ry={r * tilt}
        fill={highlight ? "#f6c279" : "url(#topFace)"}
      />
    </g>
  );
  return (
    <g
      transform={`translate(405 330) scale(${zoom})`}
      stroke="#242b33"
      strokeWidth="1.25"
    >
      <defs>
        {[
          ["metal", "#5b646e", "#afb6c0", "#eef2f8", "#858e9a", "#545c69"],
          ["topFace", "#bbc2cb", "#c5cdd7", "#d5dde5", "#e2e7ec", "#c4ccd5"],
          ["bore", "#949eaa", "#616b75", "#434b55", "#656f7a", "#929baa"],
        ].map(([id, ...colors]) => (
          <linearGradient id={id} key={id}>
            {colors.map((c, i) => (
              <stop key={c} offset={i / 4} stopColor={c} />
            ))}
          </linearGradient>
        ))}
      </defs>
      {ring(142, 48, 28)}
      {ring(208, 8, 35)}
      {ring(214, 40, -5)}
      {ring(210, 5, -10)}
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5 + angle;
        return (
          <g
            key={i}
            transform={`translate(${171 * Math.cos(a)} ${171 * tilt * Math.sin(a) - 10}) scale(1 ${tilt})`}
          >
            <circle r="19" fill="#969fab" />
            <circle r="16" fill="url(#bore)" />
            <path d="M-15 5Q0 -5 15 5" fill="none" />
          </g>
        );
      })}
      {ring(124, 10, -20)}
      {ring(110, 88, -108)}
      {ring(104, 6, -114)}
      <ellipse cy="-114" rx="72" ry={72 * tilt} fill="#9098a0" />
      <ellipse cy="-114" rx="67" ry={67 * tilt} fill="url(#bore)" />
      <path
        d={`M-62 ${-114 + 24 * tilt} Q0 ${-125 - 30 * tilt} 62 ${-114 + 24 * tilt}`}
        fill="none"
      />
    </g>
  );
}
export function Cad({ exit }: { exit: () => void }) {
  const [tab, set] = useState(0),
    [choice, pick] = useState(""),
    [angle, turn] = useState(0.22),
    [tilt, pitch] = useState(0.55),
    [zoom, scale] = useState(1);
  function reset() {
    turn(0.22);
    pitch(0.55);
    scale(1);
    pick("");
  }
  return (
    <div className="nx">
      <div className="nx-top">
        <strong>NX</strong>
        <FolderOpen />
        <Save />
        <Undo2 />
        <Redo2 />
        <span>Моделирование　—　Фланец_021.prt</span>
        <b>SIEMENS</b>
        <button title="Закрыть NX" onClick={exit}>
          <X />
        </button>
      </div>
      <div className="nx-tabs">
        <b>Файл</b>
        {tabs.map((t, i) => (
          <button
            className={tab === i ? "sel" : ""}
            key={t}
            onClick={() => set(i)}
          >
            {t}
          </button>
        ))}
        <span>Поиск команд　⌕</span>
      </div>
      <div className="nx-tools">
        {names.map((_, j) => {
          const i = (j + tab * 2) % names.length,
            I = tools[i];
          return (
            <button
              key={i}
              onClick={() => (i >= 12 ? reset() : pick(names[i]))}
            >
              <I />
              {names[i]}
            </button>
          );
        })}
      </div>
      <div className="nx-filter">
        ☰　 Меню ▾　　　▣　 Без фильтра　　　　　　　 ▾　 │　 Рабочая деталь　
        ▾　　　◈　 Выбор объекта
      </div>
      <div className="nx-main">
        <div className="nx-rail">
          {[Boxes, Layers, Grid3x3, Compass, FolderOpen, Search, Hexagon].map(
            (I, i) => (
              <I key={i} />
            ),
          )}
        </div>
        <div className="nx-tree">
          <strong>Навигатор детали　　　　⌖</strong>
          <p>Имя　　　　　　　　Состояние</p>⊞　Виды модели
          <br />
          ⊞　Камеры
          <br />
          ⊞　Системы координат
          <br />
          ⊟　История модели
          {tree.map((n, i) => (
            <button
              key={i}
              className={choice === n ? "sel" : ""}
              onClick={() => pick(n)}
            >
              └ <span>☑</span>
              {i % 2 ? <PenLine /> : <Box />}
              {n}
            </button>
          ))}
        </div>
        <div className="nx-view">
          <div>　◈　 Фланец_021.prt　　 ×</div>
          <svg
            viewBox="0 0 810 590"
            onWheel={(e) =>
              scale(Math.max(0.45, Math.min(2, zoom - e.deltaY * 0.001)))
            }
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              pick("");
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                turn((a) => a + e.movementX * 0.012);
                pitch((t) =>
                  Math.max(0.32, Math.min(0.78, t - e.movementY * 0.004)),
                );
              }
            }}
            onDoubleClick={reset}
          >
            <Part
              {...{ angle, tilt, zoom }}
              highlight={tree.includes(choice)}
            />
            <g transform="translate(63 525)" strokeWidth="2">
              <path d="M0 0V-56" stroke="blue" />
              <path d="M0 0l48 22" stroke="red" />
              <path d="M0 0l-40 24" stroke="green" />
              <text y="-60">Z</text>
              <text x="52" y="24">
                X
              </text>
              <text x="-49" y="35">
                Y
              </text>
            </g>
          </svg>
        </div>
      </div>
      <div className="nx-filter">
        {choice || "Выберите объект"}　　 │　　 Абсолютная
        СК　　　Миллиметры　　　Масштаб {Math.round(zoom * 100)} %
      </div>
    </div>
  );
}
