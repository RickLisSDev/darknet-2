import { Art } from "./Bazaar";
import {
  Globe2,
  Orbit,
  Shield,
  Users,
  ArrowLeft,
  SquarePen,
  Search,
  Gamepad2,
  Pin,
  MessagesSquare,
  Paperclip,
  CheckCheck,
  Check,
  MoreHorizontal,
  Reply,
  ChevronDown,
  X,
  Smile,
  Send,
} from "lucide-react";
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
  const [sending, posting] = useState(false);
  const [query, search] = useState(""),
    [tab, filter] = useState(0),
    [find, lookup] = useState(""),
    [finding, showSearch] = useState(false),
    [emoji, pop] = useState(false),
    [menu, actions] = useState(0),
    [bottom, stick] = useState(true),
    [mobile, inside] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null),
    file = useRef<HTMLInputElement>(null);
  const drafts = useRef<Record<string, { text: string; reply: number }>>({});
  const time = (ts: number) =>
    new Date(ts).toLocaleTimeString("ru", {
      hour: "2-digit",
      minute: "2-digit",
    });
  const day = (ts: number) =>
    new Date(ts).toLocaleDateString("ru", { day: "numeric", month: "long" });
  const who = (c: string) =>
    c.includes(":")
      ? person(
          c
            .split(":")
            .map(Number)
            .find((n) => n !== me)!,
        )
      : null;
  const online = (a: any) => data.now - a.seen < 45000;
  const typing = (c: string) =>
    data.typing
      .filter((a: any) => a.channel === c)
      .map((a: any) => person(a.id).login)
      .join(", ");
  const current = entries.find((x) => x.channel === channel);
  const subset = members.filter(
    (x: any) =>
      channel === "global" ||
      channel === "team" + x.team ||
      (channel.startsWith("pair") && channel.includes(String(x.team))) ||
      current?.ids?.includes(x.id),
  );
  const status = (c: string) =>
    who(c)
      ? online(who(c))
        ? "В сети"
        : "Был в сети " + day(who(c).seen) + " в " + time(who(c).seen)
      : c === "global"
        ? "Общий канал"
        : c.startsWith("pair")
          ? "Переговоры фракций"
          : c.startsWith("team")
            ? "Канал фракции"
            : "Групповой чат";
  const avatar = (c: string, user = who(c)) => {
    const Icon =
      c === "global"
        ? Globe2
        : c.startsWith("pair")
          ? Orbit
          : c.startsWith("team")
            ? Shield
            : Users;
    return (
      <span
        className="dm-avatar"
        style={
          {
            "--tint": user
              ? factions[user.team].color
              : c === "global"
                ? "#59c9fb"
                : c.startsWith("team")
                  ? factions[team].color
                  : c.startsWith("pair")
                    ? "#b69afb"
                    : "#f3a965",
          } as React.CSSProperties
        }
      >
        {user ? (
          <>
            {user.avatar ? (
              <Art pic={27 + user.avatar} />
            ) : (
              user.login.slice(0, 2).toUpperCase()
            )}
            {online(user) && <i />}
          </>
        ) : (
          <Icon size={21} />
        )}
      </span>
    );
  };
  const previews = new Map<string, any>();
  for (const m of messages) previews.set(m.channel, m);
  const shown = entries
    .filter(
      (x) =>
        (!tab || (tab === 1 ? !!who(x.channel) : !!unread(x.channel))) &&
        (x.title + " " + (previews.get(x.channel)?.text || ""))
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        (previews.get(b.channel)?.uid || 0) -
          (previews.get(a.channel)?.uid || 0) ||
        Number(b.channel === "global") - Number(a.channel === "global"),
    );
  const rows = list.filter((v: any) =>
    v.text.toLowerCase().includes(find.trim().toLowerCase()),
  );
  const latest = list.at(-1)?.uid;
  const [visible, visibility] = useState(false);
  const thread = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = thread.current;
    if (!el) return;
    const observer = new ResizeObserver(() => visibility(el.clientWidth > 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, [create, arena]);
  useEffect(() => {
    if (menu && bottom) end();
  }, [menu]);
  const newGroup = useRef<string | null>(null);
  useEffect(() => {
    if (!newGroup.current) return;
    const created = groups.findLast(
      (g: any) => g.title === newGroup.current && g.owner === me,
    );
    if (created) {
      newGroup.current = null;
      choose(created.channel);
    }
  }, [groups, create]);

  const jump = (uid: number) => {
    lookup("");
    requestAnimationFrame(() =>
      feed.current
        ?.querySelector('[data-id="' + uid + '"]')
        ?.scrollIntoView({ block: "center", behavior: "smooth" }),
    );
  };
  const end = () => {
    const el = feed.current;
    if (el) el.scrollTop = el.scrollHeight;
    stick(true);
  };
  useEffect(() => {
    if (!arena && !create && active && visible && bottom && !find) end();
  }, [latest, channel, arena, create, active, visible, find, bottom]);
  useEffect(() => {
    if (
      !arena &&
      !create &&
      active &&
      visible &&
      bottom &&
      !find &&
      !busy &&
      unread(channel)
    )
      refresh({ type: "chat", op: "read", channel });
  }, [latest, channel, arena, create, active, visible, find, bottom, busy]);
  const choose = (c: string) => {
    if (c !== channel) {
      drafts.current[channel] = { text: draft, reply };
      go(c);
      type(drafts.current[c]?.text || "");
      quote(drafts.current[c]?.reply || 0);
    }
    inside(true);
    open(false);
    toggle(false);
    fail("");
    actions(0);
    pop(false);
    lookup("");
    showSearch(false);
    stick(true);
  };
  const chat = (op: string, uid: number, e?: string) => {
    actions(0);
    refresh({ type: "chat", op, uid, emoji: e, channel });
  };
  const send = async (disk?: any) => {
    if (busy || (!disk && !draft.trim())) return;
    const text = disk ? "Дискета · " + (disk.name || disk.author) : draft;
    posting(true);
    const accepted = await refresh({
      type: "send",
      channel,
      text,
      reply,
      disk,
    });
    posting(false);
    if (accepted) {
      if (!disk) type("");
      quote(0);
      pop(false);
      fail("");
      lookup("");
      stick(true);
      requestAnimationFrame(() => input.current?.focus());
    }
  };
  const back = (
    <button
      className="dm-back"
      onClick={() => inside(false)}
      aria-label="К диалогам"
    >
      <ArrowLeft size={18} />
    </button>
  );
  return (
    <div
      className={"dc" + (mobile ? " in-thread" : "")}
      onClick={() => {
        actions(0);
        pop(false);
      }}
    >
      <aside>
        <div className="dm-head">
          <b>Сообщения</b>
          <button
            title="Новая группа"
            onClick={() => {
              toggle(true);
              open(false);
              inside(true);
            }}
          >
            <SquarePen size={18} />
          </button>
        </div>
        <label className="dm-search">
          <Search size={16} />
          <input
            aria-label="Поиск диалогов"
            placeholder="Поиск диалогов"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="dm-tabs">
          {["Все", "Личные", "Новые"].map((x, i) => (
            <button key={i} aria-pressed={tab === i} onClick={() => filter(i)}>
              {x}
            </button>
          ))}
        </div>
        <div className="dm-list">
          {shown.map((x) => {
            const c = x.channel,
              v = previews.get(c),
              n = unread(c),
              t = typing(c),
              saved = c !== channel && drafts.current[c]?.text;
            return (
              <button
                key={c}
                disabled={sending}
                className="dialog"
                aria-pressed={!arena && !create && channel === c}
                onClick={() => choose(c)}
              >
                {avatar(c)}
                <span className="dialog-text">
                  <b>{x.title}</b>
                  <small>
                    {t
                      ? t + " печатает…"
                      : saved
                        ? "Черновик · " + saved
                        : v
                          ? (v.id === me
                              ? "Вы: "
                              : who(c)
                                ? ""
                                : person(v.id).login + ": ") + v.text
                          : status(c)}
                  </small>
                </span>
                <span className="stamp">
                  {v &&
                    (day(v.time) === day(data.now)
                      ? time(v.time)
                      : day(v.time))}
                  {n > 0 && <b>{n}</b>}
                </span>
              </button>
            );
          })}
          {!shown.length && (
            <p>{tab === 2 ? "Всё прочитано" : "Диалоги не найдены"}</p>
          )}
        </div>
        <button
          className="dm-arena"
          aria-pressed={arena}
          onClick={() => {
            open(true);
            toggle(false);
            inside(true);
          }}
        >
          <Gamepad2 size={20} />
          Арена{" "}
          <small>
            {rooms.some((v: any) => !v.end && v.players.includes(me))
              ? "● Комната"
              : "Играть"}
          </small>
        </button>
      </aside>
      {arena ? (
        <div className="dm-view">
          {back}
          <Arena {...{ data, refresh, busy, person, peer }} />
        </div>
      ) : create ? (
        <section className="dm-view">
          {back}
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
              <label className="dm-member" key={v.id}>
                {avatar("", v)}
                {v.login} #{v.id}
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
              </label>
            ))}
          <button
            className="primary"
            disabled={busy || !ids.length || !title.trim()}
            onClick={async () => {
              if (await refresh({ type: "group", ids, title })) {
                newGroup.current = title.trim();
                toggle(false);
                add([]);
                name("");
                search("");
                filter(0);
                inside(false);
              }
            }}
          >
            Создать
          </button>
        </section>
      ) : (
        <section className="dm-thread" ref={thread}>
          <header>
            {back}
            {avatar(channel)}
            <div>
              <b>{current?.title}</b>
              <small>
                {typing(channel)
                  ? typing(channel) + " печатает…"
                  : peer
                    ? status(channel)
                    : subset.length +
                      " участников · в сети " +
                      subset.filter(online).length}
              </small>
            </div>
            {peer && (
              <button title="Вызвать на дуэль" onClick={() => open(true)}>
                <Gamepad2 size={20} />
              </button>
            )}
            <button
              title="Поиск в переписке"
              onClick={() => {
                showSearch(!finding);
                lookup("");
              }}
            >
              <Search size={19} />
            </button>
          </header>
          {finding && (
            <label className="dm-search">
              <Search size={16} />
              <input
                autoFocus
                placeholder="Найти сообщение"
                value={find}
                onChange={(e) => lookup(e.target.value)}
              />
              <small>{rows.length}</small>
            </label>
          )}
          {pin && (
            <button className="dm-pin" onClick={() => jump(pin.uid)}>
              <Pin size={16} />
              <span>{pin.text}</span>
            </button>
          )}
          <div
            className="dc-feed"
            ref={feed}
            onScroll={(e) => {
              const el = e.currentTarget;
              stick(el.scrollHeight - el.scrollTop - el.clientHeight < 48);
            }}
          >
            {!rows.length && (
              <div className="dm-empty">
                <MessagesSquare size={34} />
                <b>{find ? "Совпадений нет" : "Начните разговор"}</b>
                <small>
                  {!find &&
                    (peer
                      ? "Сообщения видны только вам двоим"
                      : "Напишите первое сообщение в этот канал")}
                </small>
              </div>
            )}
            {rows.map((v: any, i: number) => {
              const self = v.id === me,
                prev = rows[i - 1],
                newDay = !prev || day(prev.time) !== day(v.time),
                first =
                  newDay || prev.id !== v.id || v.time - prev.time > 180000;
              return (
                <React.Fragment key={v.uid}>
                  {newDay && (
                    <div className="dm-date">
                      {day(v.time) === day(data.now) ? "Сегодня" : day(v.time)}
                    </div>
                  )}
                  <div
                    data-id={v.uid}
                    className={
                      "dm-line" +
                      (self ? " mine" : "") +
                      (first ? " separate" : "")
                    }
                  >
                    {!self &&
                      !peer &&
                      (first ? (
                        avatar("", person(v.id))
                      ) : (
                        <span className="dm-space" />
                      ))}
                    <article
                      onContextMenu={(e) => {
                        e.preventDefault();
                        actions(v.uid);
                      }}
                    >
                      {!self && !peer && first && (
                        <b style={{ color: factions[person(v.id).team].color }}>
                          {person(v.id).login} #{v.id}
                        </b>
                      )}
                      {v.reply && (
                        <blockquote
                          onClick={() => v.replyId && jump(v.replyId)}
                        >
                          {v.reply}
                        </blockquote>
                      )}
                      <div className="dm-copy">{v.text}</div>
                      {v.disk && (
                        <button
                          onClick={async () => {
                            try {
                              unpack(v.disk);
                              await download(
                                v.disk,
                                "darknet-" + v.uid + ".dndisk",
                              );
                            } catch (e) {
                              fail(String(e));
                            }
                          }}
                        >
                          <Paperclip size={15} /> Сохранить дискету
                        </button>
                      )}
                      <div className="dm-meta">
                        {reactions.map((e) => {
                          const n = Object.values(v.reactions || {}).filter(
                            (x) => x === e,
                          ).length;
                          return n ? (
                            <button
                              key={e}
                              aria-pressed={v.reactions?.[me] === e}
                              onClick={() => chat("react", v.uid, e)}
                            >
                              {e} {n}
                            </button>
                          ) : null;
                        })}
                        <time>
                          {time(v.time)}{" "}
                          {self &&
                            (peer && data.seen?.[channel] >= v.uid ? (
                              <CheckCheck size={16} aria-label="Прочитано" />
                            ) : (
                              <Check size={14} aria-label="Отправлено" />
                            ))}
                        </time>
                      </div>
                    </article>
                    <button
                      className="dm-more"
                      aria-label="Действия с сообщением"
                      onClick={(e) => {
                        e.stopPropagation();
                        actions(menu === v.uid ? 0 : v.uid);
                        pop(false);
                      }}
                    >
                      <MoreHorizontal size={17} />
                    </button>
                  </div>
                  {menu === v.uid && (
                    <div className="dm-actions">
                      {reactions.map((e) => (
                        <button key={e} onClick={() => chat("react", v.uid, e)}>
                          {e}
                        </button>
                      ))}
                      <button
                        onClick={() => {
                          quote(v.uid);
                          input.current?.focus();
                        }}
                      >
                        <Reply size={14} /> Ответить
                      </button>
                      <button onClick={() => chat("pin", v.uid)}>
                        {v.pin ? "Открепить" : "Закрепить"}
                      </button>
                      <button
                        onClick={() =>
                          navigator.clipboard
                            .writeText(v.text)
                            .catch(() => fail("Не удалось скопировать"))
                        }
                      >
                        Копировать
                      </button>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
          {!bottom && !find && (
            <button
              className="dm-down"
              title="К последним сообщениям"
              onClick={end}
            >
              <ChevronDown size={18} />
              {unread(channel) || ""}
            </button>
          )}
          {error && <p role="alert">{error}</p>}
          {reply > 0 && (
            <button className="dm-pin" onClick={() => quote(0)}>
              <Reply size={16} />
              <span>
                {list.find((x: any) => x.uid === reply)?.text.slice(0, 90)}
              </span>
              <X size={15} />
            </button>
          )}
          <form
            className="dm-write"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            {peer && (
              <>
                <button
                  type="button"
                  title="Прикрепить дискету до 180 КБ"
                  onClick={() => file.current?.click()}
                >
                  <Paperclip size={19} />
                </button>
                <input
                  hidden
                  ref={file}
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
              </>
            )}
            <textarea
              ref={input}
              rows={1}
              placeholder="Написать сообщение…"
              aria-label="Текст сообщения"
              readOnly={sending}
              maxLength={400}
              value={draft}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send();
                }
              }}
              onChange={(e) => {
                type(e.target.value);
                if (Date.now() - last.current > 2200) {
                  last.current = Date.now();
                  refresh({ type: "chat", op: "typing", channel });
                }
              }}
            />
            {draft.length > 350 && <small>{400 - draft.length}</small>}
            <button
              type="button"
              title="Эмодзи"
              onClick={(e) => {
                e.stopPropagation();
                pop(!emoji);
              }}
            >
              <Smile size={19} />
            </button>
            {emoji && (
              <div className="dm-emoji">
                {[
                  ...reactions,
                  "🔥",
                  "🚀",
                  "🎮",
                  "🥳",
                  "👋",
                  "😎",
                  "💡",
                  "🤝",
                  "🤔",
                  "💜",
                  "💯",
                  "🏆",
                ].map((x) => (
                  <button
                    key={x}
                    type="button"
                    onClick={() => {
                      if (draft.length + x.length <= 400) type(draft + x);
                      input.current?.focus();
                    }}
                  >
                    {x}
                  </button>
                ))}
              </div>
            )}
            <button className="dm-send" disabled={busy || !draft.trim()}>
              <Send size={17} />
              <span>Отправить</span>
            </button>
          </form>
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
