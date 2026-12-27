import React from "react";
export function Skyline({ x, y, j, color, rank, flash }: any) {
  return (
    <g className="tower" transform={"translate(" + x + " " + y + ")"}>
      {Array.from({ length: 12 }, (_, k) => {
        const side = k % 2 ? 1 : -1,
          u = side * (43 + ((k >> 1) % 3) * 15),
          v = -7 + Math.floor(k / 6) * 28 + ((k >> 1) % 3) * 4,
          h = k === 1 && rank ? 25 + rank * 7 : 9 + ((k * 17 + j * 31) % 22);
        return (
          <g key={k} transform={"translate(" + u + " " + v + ")"}>
            <path
              d={"M-7 0V-" + h + "l7 -4 7 4V0L0 4Z"}
              fill="#101c37"
              stroke={color}
              strokeWidth=".45"
            />
            <path d={"M0 4v-" + h + "l7 -4V0Z"} fill={color} opacity=".35" />
            <path
              d={"M-7 -" + h + "l7 -4 7 4-7 4Z"}
              fill={color}
              opacity=".7"
            />
            {Array.from({ length: Math.floor(h / 5) }, (_, n) => (
              <path
                key={n}
                d={"M-5 -" + (n * 5 + 2) + "l3 2"}
                stroke={n % 2 ? "#72cfff" : color}
                strokeWidth="1.5"
              />
            ))}
            {k === 1 && (
              <text
                className="sign"
                y={-h - 5}
                fill={rank ? "#ffd974" : "#8affec"}
              >
                {rank
                  ? "LV " + rank
                  : ["PORT", "N-01", "CORE", "IRON", "DATA", "FM"][j]}
              </text>
            )}
          </g>
        );
      })}
      {flash && (
        <circle className="traffic" r="20" stroke={flash} fill="none">
          <animate
            attributeName="r"
            values="10;60"
            dur="1.5s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="1;0"
            dur="1.5s"
            repeatCount="indefinite"
          />
        </circle>
      )}
    </g>
  );
}
