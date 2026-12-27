import { Skyline } from "./Skyline";
import { eventTitle } from "./DarkChat";
import React, { useState } from "react";
import { districts, factions, level } from "./factions.mjs";
import { Art } from "./Bazaar";
const shapes = [
  "0,0 210,0 186,88 0,126",
  "222,0 417,0 380,106 200,88",
  "431,0 620,0 620,129 394,106",
  "0,140 182,103 208,250 0,250",
  "197,103 375,121 406,250 222,250",
  "390,120 620,143 620,250 420,250",
];
const centers = [
  [100, 53],
  [305, 48],
  [508, 61],
  [98, 185],
  [299, 183],
  [510, 190],
];
export function Operations({
  tab,
  data,
  refresh,
  busy,
  names,
  p,
  update,
}: any) {
  const [id, select] = useState(0),
    [text, type] = useState(""),
    [only, filter] = useState(false);
  const [zoom, scale] = useState(1),
    [pan, move] = useState([0, 0]),
    drag = React.useRef<any>(null);
  const { city: c, tasks, members, me, contacts } = data;
  if (!c) return <p>Установите новую версию сервера.</p>;
  const self = members.find((a: any) => a.id === me);
  if (tab === 5) {
    const i = self.district;
    return (
      <>
        <div className="f-item">
          <h3>Контроль районов</h3>
          <span>
            До{" "}
            {new Date(((c.week + 1) * 7 - 3) * 86400000).toLocaleString("ru")}
          </span>
        </div>
        {data.event && (
          <div className="ops-event">
            {eventTitle(data.event)} ·{" "}
            {Math.ceil((data.event.end - data.now) / 60000)} мин.
          </div>
        )}
        <div className="f-item">
          <button onClick={() => scale(Math.min(3, zoom + 0.5))}>＋</button>
          <button
            onClick={() => {
              scale(1);
              move([0, 0]);
            }}
          >
            Обзор
          </button>
          <button
            onClick={() => {
              scale(Math.max(1, zoom - 0.5));
              move([0, 0]);
            }}
          >
            −
          </button>
          <small>{zoom * 100}% · Потяните карту при увеличении</small>
        </div>
        <svg
          className="districts"
          viewBox={pan[0] + " " + pan[1] + " " + 620 / zoom + " " + 250 / zoom}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY, pan, down: true };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d?.down || zoom === 1) return;
            const x = d.x - e.clientX,
              y = d.y - e.clientY;
            if (Math.abs(x) + Math.abs(y) < 4) return;
            d.moved = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            const r = e.currentTarget.getBoundingClientRect();
            const factor = Math.max(620 / r.width, 250 / r.height) / zoom;
            move([
              Math.max(0, Math.min(620 - 620 / zoom, d.pan[0] + x * factor)),
              Math.max(0, Math.min(250 - 250 / zoom, d.pan[1] + y * factor)),
            ]);
          }}
          onPointerUp={() => {
            if (drag.current) drag.current.down = false;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          aria-label="Карта районов"
        >
          <defs>
            <pattern
              id="blocks"
              width="31"
              height="22"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-12)"
            >
              <path
                d="M1 1H30V20H1Z M11 1V20 M11 10H30"
                fill="none"
                stroke="#fff"
                opacity=".12"
              />
            </pattern>
          </defs>
          {districts.map(([name], j) => {
            const color = factions[c.owners[j]]?.color || "#8496aa",
              [x, y] = centers[j];
            const choose = () =>
              !busy && refresh({ type: "district", index: j });
            return (
              <g
                key={j}
                tabIndex={0}
                role="button"
                aria-label={name}
                onKeyDown={(e) => e.key === "Enter" && choose()}
                onClick={() => {
                  if (!drag.current?.moved) choose();
                }}
              >
                <polygon
                  points={shapes[j]}
                  fill={color}
                  fillOpacity={j === i ? 0.41 : 0.15}
                  stroke={j === i ? "white" : color}
                  strokeWidth={j === i ? 3 : 1}
                />
                <polygon points={shapes[j]} fill="url(#blocks)" />
                <Skyline
                  {...{ x, y, j, color }}
                  rank={c.buildings?.[j]?.[c.owners[j]]}
                  flash={
                    c.flash?.zone === j && data.now - c.flash.time < 6000
                      ? factions[c.flash.team].color
                      : null
                  }
                />
                <text x={x} y={y} fill="white">
                  {j === i ? "◆ " : ""}
                  {name}
                </text>
                <text x={x} y={y + 19} fill={color} fontSize={12}>
                  {factions[c.owners[j]]?.name || "Нейтральный"}
                </text>
              </g>
            );
          })}
          {[
            "M0 133L193 95 388 113 620 136",
            "M216 0L191 95 215 250",
            "M424 0L384 113 413 250",
          ].map((path, k) => (
            <g key={k} className="traffic" pointerEvents="none">
              <path
                d={path}
                fill="none"
                stroke="#5282ae"
                strokeWidth="1"
                strokeDasharray="4 5"
              />
              {[0, 1, 2].map((n) => (
                <rect
                  key={n}
                  width="6"
                  height="2"
                  fill={k === 1 ? "#ff789a" : "#70ecff"}
                >
                  <animateMotion
                    rotate="auto"
                    path={path}
                    begin={-n * 3 + "s"}
                    dur={k ? "8s" : "11s"}
                    repeatCount="indefinite"
                  />
                </rect>
              ))}
            </g>
          ))}
        </svg>
        <h3>
          {districts[i][0]} · {districts[i][1]}
        </h3>
        <div className="f-item">
          {factions.map((f, j) => (
            <b key={j} style={{ color: f.color }}>
              {f.name} · {c.points[i][j]}
            </b>
          ))}
        </div>
        <p>
          {c.buildings && (
            <>
              Башня района · {c.buildings[i][self.team]}/3 · +4 в казну за
              уровень при победах здесь до конца недели.{" "}
              {c.owners[i] === self.team && c.buildings[i][self.team] < 3 && (
                <button
                  disabled={busy}
                  onClick={() =>
                    refresh({ type: "build", rank: c.buildings[i][self.team] })
                  }
                >
                  Улучшить · {40 * (1 + c.buildings[i][self.team])} кр.
                </button>
              )}
              <br />
            </>
          )}
          Выберите район на карте. Каждая новая победа даёт ему одно очко вашей
          фракции. Лидер получает бонус и 2 кредита в казну в час. При ничьей
          район нейтрален.
        </p>
        <p>
          В понедельник в 00:00 UTC карта сбрасывается. За большинство районов —
          250 кредитов. Прошлая неделя ·{" "}
          {factions[c.winner]?.name || "нет победителя"}
        </p>
      </>
    );
  }
  if (tab === 6)
    return (
      <>
        <p>
          Награды выдаются автоматически. Новый день начинается в 00:00 UTC,
          неделя — в понедельник.
        </p>
        <div className="ops grid">
          {tasks.map((v: any, i: number) => (
            <article key={i}>
              <small>
                {
                  [
                    "Сегодня",
                    "Сегодня",
                    "Сегодня",
                    "Неделя",
                    "Фракция • неделя",
                    "Секрет • сегодня",
                  ][i]
                }{" "}
                · +{v.reward} {i === 4 ? "в казну" : "DC"}
              </small>
              <h3>{v.label}</h3>
              <progress max={v.goal} value={v.count} />
              {v.done ? "Выполнено" : v.count + " / " + v.goal}
            </article>
          ))}
        </div>
      </>
    );
  const a = members.find((m: any) => m.id === id) || self;
  const channel = [a.id, me].sort((a, b) => a - b).join(":");
  return (
    <div className="ops people">
      <article>
        <button onClick={() => filter(!only)}>
          {only ? "Все игроки" : "Друзья · " + contacts.length}
        </button>
        {members
          .filter((m: any) => !only || contacts.includes(m.id))
          .map((m: any) => (
            <button
              key={m.id}
              aria-pressed={a.id === m.id}
              onClick={() => {
                select(m.id);
                type("");
              }}
            >
              <span
                style={{
                  color: data.now - m.seen < 45000 ? "#65efad" : "#8593a6",
                }}
              >
                ●
              </span>{" "}
              {m.login} #{m.id}
            </button>
          ))}
      </article>
      <article>
        <div className="f-item">
          <div
            className={
              "portrait " +
              (a.flat?.items.some((x: any) => x.kind === 14 && x.equipped)
                ? "holo"
                : "")
            }
            style={{
              borderColor: a.flat?.items.some(
                (x: any) => x.kind === 12 && x.equipped,
              )
                ? "#ff8555"
                : ["#657690", "#e2b660", "#ba97ff"][a.frame || 0],
            }}
          >
            <Art pic={27 + (a.avatar || 0)} />
          </div>
          <div>
            <h3>
              {a.login} · {factions[a.team].name}
            </h3>
            {data.now - a.seen < 45000 ? "В сети" : "Не в сети"} · Ур.{" "}
            {level(a.xp, 100)} · {a.wins} побед · {a.badges || 0} достижений
          </div>
        </div>
        {a.showcase?.length > 0 && (
          <div className="f-item">
            {a.showcase.map((badge: string, i: number) => (
              <small key={i}>
                ★ {badge === "night" ? "404 Sleep Not Found" : badge}
              </small>
            ))}
          </div>
        )}
        <p>
          {a.stats
            .map((s: any, i: number) =>
              s.wins ? names[i] + " × " + s.wins : "",
            )
            .filter(Boolean)
            .join(" · ") || "Пока нет побед"}
        </p>
        {a.id === me ? (
          <>
            <button
              onClick={() => {
                if (!p.framesOwned) {
                  if (p.credits < 50) return;
                  p.credits -= 50;
                  p.framesOwned = true;
                }
                p.frame = ((p.frame || 0) + 1) % 3;
                update();
                refresh();
              }}
              disabled={!p.framesOwned && p.credits < 50}
            >
              {p.framesOwned ? "Сменить рамку" : "Купить рамки · 50 DC"}
            </button>
            <h3>Уведомления</h3>
            {data.news.map((v: string, i: number) => (
              <p key={i}>{v}</p>
            ))}
          </>
        ) : (
          <>
            <button
              disabled={busy}
              onClick={() =>
                refresh({ type: "friend", id, add: !contacts.includes(id) })
              }
            >
              {contacts.includes(id) ? "Убрать из друзей" : "Добавить в друзья"}
            </button>
            <h3>Личные сообщения</h3>
            <div className="f-feed">
              {data.messages
                .filter((v: any) => v.channel === channel)
                .slice()
                .reverse()
                .map((v: any, i: number) => (
                  <p key={i}>
                    <b>{v.id === me ? "Вы" : a.login}</b> · {v.text}
                  </p>
                ))}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (await refresh({ type: "dm", id, text })) type("");
              }}
            >
              <input
                placeholder="Личное сообщение"
                value={text}
                maxLength={400}
                onChange={(e) => type(e.target.value)}
              />
              <button disabled={busy || !text.trim()}>Отправить</button>
            </form>
          </>
        )}
      </article>
    </div>
  );
}
