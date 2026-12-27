import React, { useEffect, useRef, useState } from "react";
import { channels, factions, districts } from "./factions.mjs";
import { unpack } from "./Floppy";
import { download } from "./exchange";
import "./darkchat.css";
const modes: any = { duel: "Отключение", mine: "Сапёр", tiles: "Пазл" };
const reactions = ["⚡", "❤", "👍", "😂"];
function Arena({ data, refresh, busy, person, peer }: any) {
  const { members, me, rooms, now } = data;
  const others = members.filter((x: any) => x.id !== me);
  const [id, pick] = useState(peer || others[0]?.id),
    [mode, choose] = useState("duel"),
    [bet, stake] = useState(0),
    [watch, view] = useState(0),
    [tile, select] = useState<any>(),
    [flag, mark] = useState(false);
  const self = person(me),
    r =
      rooms.find((v: any) => !v.end && v.players.includes(me)) ||
      rooms.find((v: any) => v.id === watch);
  useEffect(() => {
    if (r && !r.end && r.players.includes(me)) view(r.id);
  }, [r?.id]);
  const action = (op: string, fields = {}) =>
    refresh({ type: "arena", op, id: r?.id, ...fields });
  const heading = (v: any) =>
    modes[v.mode] +
    " · " +
    v.players.map((n: number) => person(n).login + " #" + n).join(" / ");
  const live = rooms.filter((v: any) => v.start && !v.end);
  if (r) {
    const player = r.players.includes(me),
      can = player && !r.end && now >= r.start && !busy;
    return (
      <section>
        <h3>
          №{r.id} · {heading(r)}
        </h3>
        <p>
          {r.result ||
            (now < r.start
              ? "Старт через " + Math.ceil((r.start - now) / 1000)
              : "Осталось " +
                Math.max(0, Math.ceil((r.expires - now) / 1000)) +
                " сек.")}{" "}
          · Ставка {r.bet} фишек{" "}
          {r.winner > 0 && (
            <b>
              {" "}
              · Победитель #{r.winner} {r.winner === me ? "(вы)" : ""}
            </b>
          )}
        </p>
        {!r.start && !r.end && (
          <p>
            {me === r.players[1] ? (
              <button
                className="primary"
                disabled={busy}
                onClick={() => action("accept")}
              >
                Принять приглашение
              </button>
            ) : (
              "Ждём подтверждения соперника…"
            )}
          </p>
        )}
        {r.start && (
          <>
            <p>
              {r.mode === "duel"
                ? "Погасите все огни раньше соперника. Клик переключает клетку и соседей по вертикали и горизонтали."
                : r.mode === "mine"
                  ? "Откройте все безопасные клетки. На поле 6 мин. Первый ход безопасен."
                  : "Вместе соберите панораму по порядку от 1 до 16. Нажмите на две части, чтобы поменять их местами."}
            </p>
            {r.mode === "mine" && player && (
              <button aria-pressed={flag} onClick={() => mark(!flag)}>
                {flag ? "Режим флажков" : "Открывать клетки"} · переключить
              </button>
            )}
            <div className="arena-boards">
              {(r.boards || [r.board]).map((b: number[], side: number) => {
                const n = r.mode === "mine" ? 6 : 4,
                  own = can && (!r.boards || r.players[side] === me);
                return (
                  <div key={side}>
                    {r.boards && (
                      <h4>
                        {person(r.players[side]).login} #{r.players[side]}{" "}
                        {r.players[side] === me ? "· вы" : ""}
                      </h4>
                    )}
                    <div
                      className={"arena-board " + r.mode}
                      style={{ gridTemplateColumns: "repeat(" + n + ",1fr)" }}
                    >
                      {b.map((v, i) => (
                        <button
                          key={i}
                          disabled={!own || (n === 6 && v !== -1)}
                          aria-label={"Клетка " + (i + 1)}
                          className={
                            r.boards
                              ? v
                                ? "lit"
                                : ""
                              : n === 6
                                ? v === -1
                                  ? "covered"
                                  : ""
                                : tile?.i === i
                                  ? "picked"
                                  : ""
                          }
                          style={
                            r.mode === "tiles"
                              ? {
                                  backgroundPosition:
                                    ((v % 4) * 100) / 3 +
                                    "% " +
                                    (Math.floor(v / 4) * 100) / 3 +
                                    "%",
                                }
                              : {}
                          }
                          onClick={() => {
                            if (r.mode === "tiles") {
                              if (!tile || tile.rev !== r.rev)
                                return select({ i, rev: r.rev });
                              select(null);
                              if (i !== tile.i)
                                action("move", { i, j: tile.i, rev: r.rev });
                            } else action("move", { i, flag });
                          }}
                        >
                          {r.boards
                            ? v
                              ? "●"
                              : "·"
                            : n === 6
                              ? v === -2
                                ? "✹"
                                : v === -1
                                  ? r.flags.includes(i)
                                    ? "⚑"
                                    : ""
                                  : v || ""
                              : v + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
        {!player || r.end ? (
          <button onClick={() => view(0)}>В лобби</button>
        ) : (
          <button disabled={busy} onClick={() => action("leave")}>
            {r.start ? "Сдаться и выйти" : "Отменить приглашение"}
          </button>
        )}
      </section>
    );
  }
  return (
    <section>
      <h3>
        Арена · {self.rating} Elo · {self.chips} фишек
      </h3>
      <p>
        Дуэль на скорость или общая партия на двоих. За совместную победу каждый
        получит 10 фишек. Фишки используются только на арене.
      </p>
      {others.length ? (
        <div className="f-item">
          <select
            aria-label="Участник"
            value={id || others[0].id}
            onChange={(e) => pick(+e.target.value)}
          >
            {others.map((x: any) => (
              <option key={x.id} value={x.id}>
                {x.login} #{x.id} · {x.rating}
              </option>
            ))}
          </select>
          <select
            aria-label="Режим"
            value={mode}
            onChange={(e) => choose(e.target.value)}
          >
            {Object.entries(modes).map(([k, v]) => (
              <option key={k} value={k}>
                {k === "duel" ? "Дуэль" : "Вместе"} · {String(v)}
              </option>
            ))}
          </select>
          {mode === "duel" && (
            <select
              aria-label="Ставка"
              value={bet}
              onChange={(e) => stake(+e.target.value)}
            >
              {[0, 10, 25].map((n) => (
                <option key={n} value={n}>
                  {n ? n + " фишек" : "Без ставки"}
                </option>
              ))}
            </select>
          )}
          <button
            disabled={busy}
            className="primary"
            onClick={() =>
              action("invite", {
                id: id || others[0].id,
                mode,
                bet: mode === "duel" ? bet : 0,
              })
            }
          >
            Пригласить
          </button>
        </div>
      ) : (
        <p>Для игры вдвоём подключите второго игрока к серверу.</p>
      )}
      <h3>В эфире · {live.length}</h3>
      {live.map((v: any) => (
        <button key={v.id} onClick={() => view(v.id)}>
          Смотреть · {heading(v)}
        </button>
      ))}
      <h3>Рейтинг дуэлей</h3>
      {[...members]
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 10)
        .map((v, i) => (
          <div className="f-item" key={v.id}>
            {i + 1}. {v.login} #{v.id}
            <b>{v.rating}</b>
          </div>
        ))}
      <h3>История матчей</h3>
      {rooms
        .filter((v: any) => v.end && v.start && v.players.includes(me))
        .map((v: any) => (
          <p key={v.id}>
            №{v.id} · {heading(v)} · {v.result}{" "}
            {v.winner ? (v.winner === me ? "+" : "−") + v.bet + " ф." : ""}
          </p>
        ))}
    </section>
  );
}
export function DarkChat({ data, refresh, busy, active }: any) {
  const { members, me, groups, messages, rooms } = data;
  const person = (id: number) => members.find((x: any) => x.id === id);
  const [channel, go] = useState("global"),
    [draft, type] = useState(""),
    [reply, quote] = useState(0),
    [arena, open] = useState(false),
    [create, toggle] = useState(false),
    [title, name] = useState(""),
    [ids, add] = useState<number[]>([]),
    [error, fail] = useState("");
  const feed = useRef<HTMLDivElement>(null),
    last = useRef(0);
  const team = person(me).team;
  const entries = [
    ...channels(team).map((channel, i) => ({
      channel,
      title:
        i === 0
          ? factions[team].name
          : i === 1
            ? "Все игроки"
            : channel
                .slice(4)
                .split("")
                .map((n) => factions[+n].name)
                .join(" + "),
    })),
    ...groups,
    ...members
      .filter((x: any) => x.id !== me)
      .map((x: any) => ({
        channel: [me, x.id].sort((a, b) => a - b).join(":"),
        title: x.login + " #" + x.id,
      })),
  ];
  const peer = channel.includes(":")
    ? channel
        .split(":")
        .map(Number)
        .find((i) => i !== me)
    : null;
  const list = messages.filter((x: any) => x.channel === channel),
    pin = list.find((x: any) => x.pin);
  const unread = (c: string) =>
    messages.filter(
      (v: any) => v.channel === c && v.id !== me && v.uid > (data.read[c] || 0),
    ).length;
  const latest = list.at(-1)?.uid;
  useEffect(() => {
    if (!arena && !create && active) {
      if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
      if (unread(channel) && !busy)
        refresh({ type: "chat", op: "read", channel });
    }
  }, [channel, latest, arena, create, active, busy]);
  const chat = (op: string, uid: number, emoji?: string) =>
    refresh({ type: "chat", op, uid, emoji, channel });
  const send = async (disk?: any) => {
    if (
      await refresh({
        type: "send",
        channel,
        text: disk ? "Дискета · " + (disk.name || disk.author) : draft,
        reply,
        disk,
      })
    ) {
      type("");
      quote(0);
    }
  };
  return (
    <div className="dc">
      <aside>
        <button
          aria-pressed={arena}
          onClick={() => {
            open(true);
            toggle(false);
          }}
        >
          Арена{" "}
          {rooms.some((v: any) => !v.end && v.players.includes(me)) ? "●" : ""}
        </button>
        <button
          onClick={() => {
            toggle(true);
            open(false);
          }}
        >
          ＋ Группа
        </button>
        {entries.map((x) => (
          <button
            key={x.channel}
            aria-pressed={!arena && !create && channel === x.channel}
            onClick={() => {
              open(false);
              toggle(false);
              go(x.channel);
              quote(0);
              type("");
              fail("");
            }}
          >
            {x.title} {unread(x.channel) > 0 && <b>{unread(x.channel)}</b>}
          </button>
        ))}
      </aside>
      {arena ? (
        <Arena {...{ data, refresh, busy, person, peer }} />
      ) : create ? (
        <section>
          <h3>Новая группа</h3>
          <input
            placeholder="Название группы"
            maxLength={32}
            value={title}
            onChange={(e) => name(e.target.value)}
          />
          {members
            .filter((v: any) => v.id !== me)
            .map((v: any) => (
              <p key={v.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={ids.includes(v.id)}
                    onChange={(e) =>
                      add(
                        e.target.checked
                          ? [...ids, v.id]
                          : ids.filter((i) => i !== v.id),
                      )
                    }
                  />
                  {v.login}
                </label>
              </p>
            ))}
          <button
            disabled={busy || !ids.length || !title.trim()}
            onClick={async () => {
              if (await refresh({ type: "group", ids, title })) {
                toggle(false);
                add([]);
                name("");
              }
            }}
          >
            Создать
          </button>
        </section>
      ) : (
        <section>
          <h3>
            {entries.find((x) => x.channel === channel)?.title}{" "}
            {peer && (
              <button onClick={() => open(true)}>Вызвать на дуэль</button>
            )}
          </h3>
          {pin && <p>📌 {pin.text}</p>}
          <div className="dc-feed" ref={feed}>
            {!list.length && <p>Начните разговор</p>}
            {list.map((v: any) => (
              <article key={v.uid}>
                <b style={{ color: factions[person(v.id).team].color }}>
                  {person(v.id).login}
                </b>{" "}
                <small>{new Date(v.time).toLocaleTimeString("ru")}</small>
                {v.reply && <blockquote>{v.reply}</blockquote>}
                <div>{v.text}</div>
                {v.disk && (
                  <button
                    onClick={async () => {
                      try {
                        unpack(v.disk);
                        await download(v.disk, "darknet-" + v.uid + ".dndisk");
                      } catch (e) {
                        fail(String(e));
                      }
                    }}
                  >
                    Сохранить дискету
                  </button>
                )}
                <button onClick={() => quote(v.uid)}>Ответить</button>
                <button onClick={() => chat("pin", v.uid)}>
                  {v.pin ? "Открепить" : "Закрепить"}
                </button>
                {reactions.map((e) => (
                  <button key={e} onClick={() => chat("react", v.uid, e)}>
                    {e}
                    {Object.values(v.reactions || {}).filter((x) => x === e)
                      .length || ""}
                  </button>
                ))}
              </article>
            ))}
          </div>
          <small>
            {data.typing
              .filter((x: any) => x.channel === channel)
              .map((x: any) => person(x.id).login + " печатает… ")
              .join("")}
          </small>
          {reply > 0 && (
            <button onClick={() => quote(0)}>
              ↳ {list.find((x: any) => x.uid === reply)?.text.slice(0, 35)} ×
            </button>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy && draft.trim()) send();
            }}
          >
            <input
              aria-label="Текст сообщения"
              maxLength={400}
              value={draft}
              onChange={(e) => {
                type(e.target.value);
                if (Date.now() - last.current > 2200) {
                  last.current = Date.now();
                  refresh({ type: "chat", op: "typing", channel });
                }
              }}
            />
            <button disabled={busy || !draft.trim()}>Отправить</button>
          </form>
          {reactions.map((x) => (
            <button key={x} onClick={() => type((draft + x).slice(0, 400))}>
              {x}
            </button>
          ))}
          {peer && (
            <label>
              {" "}
              Дискета до 180 КБ{" "}
              <input
                type="file"
                accept=".dndisk"
                disabled={busy}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    if (f.size > 180000) throw Error("Файл слишком большой");
                    const d = JSON.parse(await f.text());
                    unpack(d);
                    await send(d);
                  } catch (e) {
                    fail(String(e));
                  }
                }}
              />
            </label>
          )}
          {error && <p>{error}</p>}
        </section>
      )}
    </div>
  );
}
export const eventTitle = (v: any) =>
  [
    "Приток капитала · +10 в казну за победу",
    "Подготовка агентов · +25 XP за победу",
    "Битва за район " + districts[v.zone][0] + " · двойные очки",
    "Хранилище · 20 побед фракции за неделю и победа во время события дают 150 в казну один раз",
    "Скачок мощности · доход майнинга ×3",
    "Чёрный рынок · скидка 25%",
  ][v.kind];
