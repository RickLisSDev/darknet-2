import React from "react";
import { goods } from "./life.mjs";
import room from "./loft.png";
import atlas from "./props.png";

// Individual viewports keep transparent margins of neighbouring sprites out of the picture.
const cuts = [
  [10, 36, 300, 266],
  [335, 9, 270, 300],
  [652, 14, 266, 296],
  [951, 16, 294, 294],
  [46, 320, 228, 300],
  [358, 312, 226, 317],
  [655, 317, 251, 308],
  [1006, 318, 191, 305],
  [10, 637, 301, 298],
  [364, 633, 213, 303],
  [646, 642, 270, 276],
  [940, 635, 309, 288],
  [7, 941, 304, 308],
  [357, 967, 211, 274],
  [633, 929, 275, 321],
  [939, 958, 314, 285],
];
export function Piece({ k, width = 80 }: any) {
  const [x, y, w, h] = cuts[k],
    height = (width * h) / w;
  return (
    <svg
      x={-width / 2}
      y={-height}
      width={width}
      height={height}
      viewBox={[x, y, w, h].join(" ")}
      overflow="hidden"
    >
      <image href={atlas} width="1254" height="1254" />
    </svg>
  );
}
const widths = [294, 151, 192, 218, 101, 176, 154, 109, 166, 108, 95];
export function Loft({ owner, selected, place, own }: any) {
  const { flat } = owner,
    n = 5 + flat.level;
  const cells = Array.from({ length: n * n }, (_, i) => {
    const a = i % n,
      b = Math.floor(i / n),
      u = (a + 0.5) / n,
      v = (b + 0.5) / n;
    const x = 770 + 710 * (u - v),
      y = 440 + 239 * (u + v) + 81 * u * v;
    return { i, x, y, item: flat.items.find((v: any) => v.pos === i) };
  }).sort((a, b) => a.y - b.y);
  const label = flat.items.some((x: any) => x.kind === 7)
    ? flat.sign
    : "APT / " + String(owner.id).padStart(3, "0");
  const night = new Date().getHours() < 7 || new Date().getHours() > 18;
  return (
    <svg className="loft" viewBox="0 0 1536 1024" aria-label="Квартира">
      <image
        width="1536"
        height="1024"
        href={room}
        style={{ filter: night ? "brightness(.82) hue-rotate(10deg)" : "none" }}
      />
      <text
        transform="translate(1110 372) skewY(18.5)"
        textAnchor="middle"
        fill="#ffb5f6"
        fontSize={Math.min(49, 488 / Math.max(1, label.length))}
        fontFamily="monospace"
        fontWeight="bold"
        style={{ filter: "drop-shadow(0 0 10px #fa4af7)" }}
      >
        {label}
      </text>
      {cells.map(({ x, y, i, item }) => {
        const w = 710 / n,
          h = (240 + (80 * (y - 440)) / 550) / n,
          chosen = selected && item?.id === selected.id;
        return (
          <g
            key={i}
            role={own ? "button" : undefined}
            aria-label={item ? goods[item.kind][0] : "Место " + (i + 1)}
            tabIndex={own ? 0 : undefined}
            onClick={() => own && place(i, item)}
            onKeyDown={(e) => {
              if (own && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                place(i, item);
              }
            }}
            transform={"translate(" + x + " " + y + ")"}
          >
            <path
              className="tile-base"
              d={`M0 ${-h} L${w} 0 0 ${h} ${-w} 0Z`}
              fill={chosen ? "#4dffe740" : "transparent"}
              stroke={
                chosen ? "#60ffe8" : selected ? "#9acdfb77" : "transparent"
              }
              strokeWidth={chosen ? 5 : 2}
            />
          </g>
        );
      })}
      {cells
        .filter((c) => c.item)
        .map(({ x, y, item, i }) => {
          const width = (widths[item.kind] * 5) / n,
            selectedItem = item.id === selected?.id;
          return (
            <g
              key={item.id}
              aria-hidden="true"
              onClick={() => own && place(i, item)}
              onKeyDown={(e) => {
                if (own && e.key === "Enter") place(i, item);
              }}
              transform={`translate(${x} ${y + width * 0.21})`}
              className={"decor" + (selectedItem ? " selected" : "")}
              style={{ cursor: own ? "pointer" : "default" }}
            >
              <title>{goods[item.kind][0]}</title>
              <Piece k={item.kind} width={width} />
              <rect
                x={-width * 0.45}
                y={((-width * cuts[item.kind][3]) / cuts[item.kind][2]) * 0.94}
                width={width * 0.9}
                height={
                  ((width * cuts[item.kind][3]) / cuts[item.kind][2]) * 0.94
                }
                fill="transparent"
                pointerEvents={selected ? "none" : "all"}
              />
              {item.kind === 6 && (
                <text
                  textAnchor="middle"
                  y={-width * 0.13}
                  fill="white"
                  fontSize="18"
                  stroke="#151328"
                  strokeWidth="5"
                  paintOrder="stroke"
                >
                  ★ {owner.badges || 0}
                </text>
              )}
            </g>
          );
        })}
    </svg>
  );
}
