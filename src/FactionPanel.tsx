import { Life } from "./HomePanel";
import { Wave } from "./Wave";
import { DarkChat } from "./DarkChat";
import { Operations } from "./Operations";
import { Vault } from "./Vault";
import { Map, Target, Contact } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import {
  Orbit,
  RadioTower,
  Mountain,
  Send,
  Users,
  MessagesSquare,
  Trophy,
  ShoppingBag,
  Server,
} from "lucide-react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import {
  channels,
  factions,
  level,
  newWorld,
  transact,
  upgrades,
} from "./factions.mjs";
import "./factions.css";

const symbols = [Orbit, RadioTower, Mountain];
export function FactionChoice({ value, onChange }: any) {
  return (
    <fieldset className="f-pick">
      <legend>Группировка</legend>
      {factions.map((f, i) => {
        const Icon = symbols[i];
        return (
          <button
            type="button"
            key={i}
            style={{ color: f.color }}
            aria-pressed={i === value}
            onClick={() => onChange(i)}
          >
            <Icon />
            <b>{f.name}</b>
          </button>
        );
      })}
      <small>{factions[value].motto} · Выбор закрепится за профилем</small>
    </fieldset>
  );
}
const addressKey = "darknet.factionServer";
function identity(login: string, host: string) {
  const key = "darknet.factionKey." + host + "/" + login;
  let token = localStorage.getItem(key);
  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(key, token);
  }
  return token;
}
export async function syncFaction(
  p: any,
  login: string,
  action?: any,
  host = localStorage.getItem(addressKey) || "",
  brief = false,
) {
  const request = {
    brief,
    login,
    team: p.faction,
    avatar: p.avatar,
    badges: p.awards.length,
    showcase: p.awards.slice(-4),
    frame: p.frame,
    token: identity(login, host),
    stats: p.stats.map((s: any) => ({
      wins: s.wins,
      best: s.best || 0,
      score: s.score || 0,
    })),
    action,
  };
  if (host) {
    const data = JSON.parse(
      await invoke<string>("faction_request", {
        host,
        data: JSON.stringify(request),
      }),
    );
    if (data.error) throw Error(data.error);
    if (
      !data.me ||
      !data.teams?.[request.team]?.levels ||
      !Array.isArray(data.members) ||
      !Array.isArray(data.messages)
    )
      throw Error("Проверьте адрес сервера");
    return data;
  }
  return navigator.locks.request("darknet-factions", () => {
    const key = "darknet.factions.v1",
      raw = localStorage.getItem(key),
      world = raw ? JSON.parse(raw) : newWorld();
    const result = transact(world, request);
    const next = JSON.stringify(world);
    if (next !== raw) localStorage.setItem(key, next);
    return result;
  });
}
const date = (value: number) =>
  new Date(value).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const titles = [
  "Состав",
  "Казна",
  "Рекорды",
  "Чат",
  "Подключение",
  "Город",
  "Контракты",
  "Игроки",
];
const icons = [
  Users,
  ShoppingBag,
  Trophy,
  MessagesSquare,
  Server,
  Map,
  Target,
  Contact,
];
export function FactionPanel({
  p,
  login,
  update,
  names,
  active,
  messenger,
  apply,
  receive,
}: any) {
  const team = p.faction,
    f = factions[team];
  const [choice, choose] = useState(0),
    [tab, show] = useState(0),
    [data, set] = useState<any>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [game, select] = useState(-1),
    [channel, switchTo] = useState(0),
    [draft, type] = useState(""),
    [host, address] = useState(localStorage.getItem(addressKey) || ""),
    [input, edit] = useState(host),
    [offer, confirm] = useState<any>();
  const sequence = useRef(0),
    pending = useRef(false),
    feed = useRef<HTMLDivElement>(null);
  const reading = useRef(false),
    failures = useRef(0);
  async function refresh(action?: any, endpoint = host) {
    if (pending.current || !f) return false;
    const poll = !action && endpoint === host;
    if (poll && reading.current) return false;
    if (poll) reading.current = true;
    const serial = ++sequence.current;
    if ((action && action.op !== "typing") || endpoint !== host) {
      pending.current = true;
      wait(true);
    }

    try {
      const result = await syncFaction(p, login, action, endpoint);
      if (serial !== sequence.current) return false;
      if (host !== endpoint) {
        localStorage.setItem(addressKey, endpoint);
        window.dispatchEvent(new Event("dn-server"));
        address(endpoint);
        edit(endpoint);
        confirm(null);
        type("");
      }
      if (endpoint !== (localStorage.getItem(addressKey) || "")) return false;
      receive(result, endpoint);
      failures.current = 0;
      set(result);
      fail("");
      return true;
    } catch (e) {
      if (serial !== sequence.current) return false;
      failures.current++;
      fail(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      if (poll) reading.current = false;
      if (serial === sequence.current) {
        pending.current = false;
        wait(false);
      }
    }
  }
  useEffect(() => {
    if (!f || !active) return;
    let stop = false,
      timer: number;
    const cycle = async () => {
      if (!document.hidden) await refresh();
      if (!stop)
        timer = window.setTimeout(
          cycle,
          Math.min(
            15000,
            (messenger === 37 ? 1100 : messenger === 39 ? 1600 : 3000) *
              2 ** Math.min(4, failures.current),
          ),
        );
    };
    const online = () => {
      failures.current = 0;
      refresh();
    };
    cycle();
    window.addEventListener("online", online);
    return () => {
      stop = true;
      clearTimeout(timer);
      window.removeEventListener("online", online);
    };
  }, [team, host, active]);
  useEffect(() => {
    const change = () => {
      const h = localStorage.getItem(addressKey) || "";
      if (h !== host && !pending.current) {
        sequence.current++;
        address(h);
        edit(h);
        set(undefined);
        type("");
        confirm(null);
      }
    };
    window.addEventListener("dn-server", change);
    return () => window.removeEventListener("dn-server", change);
  }, [host]);
  const channelsList = channels(team),
    room = channelsList[channel];
  const messages = data?.messages.filter((m: any) => m.channel === room) || [];
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [tab, room, messages.at(-1)?.time]);
  if (!f)
    return (
      <section className="guild join">
        <h2>Выберите группировку</h2>
        <p>Прошлые победы принесут опыт вам и вашей команде.</p>
        <FactionChoice value={choice} onChange={choose} />
        <button
          className="primary"
          onClick={() => {
            p.faction = choice;
            update();
          }}
        >
          Вступить · {factions[choice].name}
        </button>
      </section>
    );
  if (messenger >= 38)
    return (
      <div className="guild">
        {error && (
          <p role="alert">
            {error} · <button onClick={() => refresh()}>Повторить</button>
          </p>
        )}
        {data?.home ? (
          messenger === 38 ? (
            <Life key={host} {...{ data, refresh, busy }} />
          ) : (
            <Wave {...{ data, refresh, busy }} />
          )
        ) : (
          <p>{data ? "Обновите сервер до версии 2.4" : "Подключение…"}</p>
        )}
      </div>
    );
  if (messenger)
    return (
      <div className="guild dm-app">
        {error && <p role="alert">{error}</p>}
        {data?.rooms ? (
          <DarkChat key={host} {...{ data, active, refresh, busy }} />
        ) : (
          <p>{data ? "Обновите сервер" : "Подключение…"}</p>
        )}
      </div>
    );
  const Icon = symbols[team],
    group = data?.teams[team];
  const members: any[] = data?.members || [];
  const member = (id: number) => members.find((m) => m.id === id);
  const myTeam = members
    .filter((m) => m.team === team)
    .sort((a, b) => b.xp - a.xp);
  const ranks = factions
    .map((entry, i) => {
      const players = members.filter((m) => m.team === i);
      const best = players
        .filter((m) => m.stats[game]?.best)
        .sort((a, b) => a.stats[game].best - b.stats[game].best)[0];
      return {
        ...entry,
        i,
        count: players.length,
        wins: players.reduce(
          (s, m) => s + (game < 0 ? m.wins : m.stats[game].wins),
          0,
        ),
        best,
        time: best?.stats[game].best,
        score: Math.max(0, ...players.map((m) => m.stats[game]?.score || 0)),
        xp: data?.teams[i].xp || 0,
      };
    })
    .sort((a, b) =>
      game < 0
        ? b.wins - a.wins
        : (a.time || Infinity) - (b.time || Infinity) || b.wins - a.wins,
    );
  return (
    <section
      className="guild"
      style={{ "--guild": f.color } as React.CSSProperties}
    >
      <div className="f-header">
        <Icon size={42} />
        <div>
          <h2>{f.name}</h2>
          <small>
            {f.motto} · {host || "Этот компьютер"}
          </small>
        </div>
        {group && (
          <>
            <div>
              <small>Уровень фракции</small>
              <b>
                {level(group.xp, 250)} · {group.xp % 250} / 250 XP
                <progress value={group.xp % 250} max={250} />
              </b>
            </div>
            <div>
              <small>Мой уровень</small>
              <b>
                {level(member(data.me).xp, 100)} · {member(data.me).xp % 100} /
                100 XP
                <progress value={member(data.me).xp % 100} max={100} />
              </b>
            </div>
            <div>
              <small>Казна</small>
              <b>{group.fund} кр.</b>
            </div>
          </>
        )}
      </div>
      <div className="f-tabs">
        {titles.map((v, i) => {
          const Glyph = icons[i];
          return (
            <button
              key={v}
              aria-pressed={tab === i}
              onClick={() => {
                show(i);
                confirm(null);
              }}
            >
              <Glyph size={16} />
              {v}
            </button>
          );
        })}
      </div>
      {data?.config?.event && (
        <p>
          {data.config.event} · +{data.config.extra} в казну за победу
        </p>
      )}
      {active && host && data?.config?.track && (
        <div className="f-item">
          {data.config.track}
          <audio
            controls
            preload="none"
            src={
              "http://" +
              host +
              ":4782/music?track=" +
              encodeURIComponent(data.config.track)
            }
          />
        </div>
      )}
      {error && (
        <p role="alert">
          {error} · <button onClick={() => refresh()}>Повторить</button>
        </p>
      )}
      {tab === 4 ? (
        <>
          <h3>Общий сервер</h3>
          <p>
            Локально играют профили этого ПК. Для разных компьютеров укажите
            один IPv4 сервера отдела. У каждого сервера собственная казна и
            переписка. При подключении передаются логин, фракция, оформление
            профиля, последние достижения и статистика побед.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              refresh(undefined, input.trim());
            }}
          >
            <input
              aria-label="IPv4 сервера"
              placeholder="192.168.1.100"
              value={input}
              onChange={(e) => edit(e.target.value)}
            />
            <button disabled={busy || !input.trim()}>Подключиться</button>
            <button
              type="button"
              disabled={busy || !host}
              onClick={() => refresh(undefined, "")}
            >
              Этот ПК
            </button>
          </form>
          <p>
            Порт 4782 · HTTP для доверенной локальной сети. Адрес общий для
            профилей этого компьютера.
          </p>
          {(host || input.trim()) && (
            <Vault
              key={host || input.trim()}
              host={host || input.trim()}
              connected={!!host}
              {...{ p, login, apply }}
              release={available(data)}
            />
          )}
        </>
      ) : !group ? (
        <p>{!error && "Загрузка…"}</p>
      ) : tab >= 5 ? (
        <Operations
          key={tab + host}
          {...{ tab, data, refresh, busy, names, p, update }}
        />
      ) : tab === 0 ? (
        <>
          <h3>Участники · {myTeam.length}</h3>
          <p>
            Победа приносит {10 + group.levels[0] * 5} кр. в казну,{" "}
            {25 + group.levels[1] * 10} XP участнику и{" "}
            {25 + group.levels[2] * 15} XP фракции.
          </p>
          <table>
            <thead>
              <tr>
                <th>Игрок</th>
                <th>Уровень</th>
                <th>Опыт</th>
                <th>Победы</th>
              </tr>
            </thead>
            <tbody>
              {myTeam.map((m) => (
                <tr key={m.id}>
                  <td>
                    {m.login} #{m.id}
                    {m.id === data.me ? " · вы" : ""}
                  </td>
                  <td>{level(m.xp, 100)}</td>
                  <td>{m.xp} XP</td>
                  <td>{m.wins}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : tab === 1 ? (
        <>
          <h3>Общие улучшения</h3>
          <p>
            Любой участник может потратить кредиты казны. Улучшения действуют
            для всей группы со следующей победы.
          </p>
          {upgrades.map((v, i) => {
            const rank = group.levels[i],
              price = v.price * (rank + 1);
            return (
              <div key={i} className="f-item">
                <div>
                  <b>
                    {v.name} · {rank}/3
                  </b>
                  <small>{v.effect} за каждый уровень</small>
                </div>
                <button
                  disabled={busy || rank === 3 || group.fund < price}
                  onClick={() => confirm({ index: i, rank, price })}
                >
                  {rank === 3 ? "Максимум" : "Улучшить · " + price + " кр."}
                </button>
              </div>
            );
          })}
          {offer && (
            <div className="f-item">
              <span>
                {upgrades[offer.index].name} · Потратить {offer.price} кр. из
                казны?
              </span>
              <button onClick={() => confirm(null)}>Отмена</button>
              <button
                disabled={busy}
                className="primary"
                onClick={async () => {
                  if (await refresh({ type: "buy", ...offer })) confirm(null);
                }}
              >
                Подтвердить
              </button>
            </div>
          )}
          <h3>Покупки</h3>
          {!group.history.length && <p>Пока покупок нет</p>}
          {group.history.map((h: any) => (
            <p key={h.index + "-" + h.rank}>
              {date(h.time)} · {member(h.id).login} · {upgrades[h.index].name}{" "}
              {h.rank} · −{h.cost} кр.
            </p>
          ))}
        </>
      ) : tab === 2 ? (
        <>
          <h3>Сравнение группировок</h3>
          <select
            aria-label="Игра для сравнения"
            value={game}
            onChange={(e) => select(+e.target.value)}
          >
            <option value="-1">Все игры</option>
            {names.map((n: string, i: number) => (
              <option key={i} value={i}>
                {n}
              </option>
            ))}
          </select>
          <p>
            {game < 0
              ? "По общему числу побед"
              : "По лучшему времени победы среди всех уровней игры"}
          </p>
          <table>
            <thead>
              <tr>
                <th>Фракция</th>
                <th>Уровень</th>
                <th>Состав</th>
                <th>Победы</th>
                <th>{game < 0 ? "Опыт" : "Рекорд"}</th>
                {[7, 8, 9].includes(game) && <th>Макс. очков</th>}
              </tr>
            </thead>
            <tbody>
              {ranks.map((r) => (
                <tr key={r.i}>
                  <td style={{ color: r.color }}>{r.name}</td>
                  <td>{level(r.xp, 250)}</td>
                  <td>{r.count}</td>
                  <td>{r.wins}</td>
                  <td>
                    {game < 0
                      ? r.xp + " XP"
                      : r.best
                        ? r.time + " с · " + r.best.login
                        : "—"}
                  </td>
                  {[7, 8, 9].includes(game) && <td>{r.score}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <>
          <div className="f-tabs">
            {channelsList.map((key, i) => (
              <button
                key={key}
                disabled={busy}
                aria-pressed={i === channel}
                onClick={() => {
                  switchTo(i);
                  type("");
                }}
              >
                {i === 0
                  ? "Свои"
                  : i === 1
                    ? "Все игроки"
                    : f.name +
                      " + " +
                      factions[Number(key.slice(4).replace(String(team), ""))]
                        .name}
              </button>
            ))}
          </div>
          <div className="f-feed" ref={feed} role="log">
            {!messages.length && <p>Начните разговор</p>}
            {messages.map((m: any, i: number) => {
              const author = member(m.id),
                side = factions[author.team];
              return (
                <div key={i}>
                  <b style={{ color: side.color }}>
                    {author.login} #{m.id} · {side.name}
                  </b>{" "}
                  <small>{date(m.time)}</small>
                  <div>{m.text}</div>
                </div>
              );
            })}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!draft.trim() || busy) return;
              if (await refresh({ type: "send", channel: room, text: draft }))
                type("");
            }}
          >
            <input
              maxLength={400}
              disabled={busy}
              value={draft}
              aria-label="Сообщение"
              placeholder="Написать сообщение"
              onChange={(e) => type(e.target.value)}
            />
            <button className="primary" disabled={busy || !draft.trim()}>
              <Send size={16} /> Отправить
            </button>
          </form>
        </>
      )}
    </section>
  );
}

export function available(data: any) {
  const r = data?.config?.release;
  return r && r.version.localeCompare("2.5.0", "en", { numeric: true }) >= 0
    ? r
    : null;
}
