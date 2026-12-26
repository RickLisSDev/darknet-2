import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  House,
  Star,
  Landmark,
  RadioTower,
  Newspaper,
  BriefcaseBusiness,
  ShoppingBag,
  MessagesSquare,
  ChartCandlestick,
  Compass,
  Search,
} from "lucide-react";
import { backgrounds } from "./wallpapers";
const sites: Record<string, string> = {
  search: "Поиск DARKFOX",
  market: "Магазин приложений",
  forum: "Форум операторов",
  news: "Новости города",
  bank: "Банк DC",
  jobs: "Биржа заданий",
  exchange: "Биржа актива LUX",
  radio: "Радио · музыкальный плеер",
  "404": "Закрытый архив",
};
const marks: Record<string, any> = {
  search: Compass,
  bank: Landmark,
  radio: RadioTower,
  news: Newspaper,
  jobs: BriefcaseBusiness,
  market: ShoppingBag,
  forum: MessagesSquare,
  exchange: ChartCandlestick,
};
const brands: Record<string, string> = {
  search: "Darkfox",
  bank: "Forma Bank",
  radio: "Wave / FM",
  news: "Порт сегодня",
  jobs: "Shift",
  market: "Arcade Store",
  forum: "relay",
  exchange: "Axis Trade",
  "404": "Archive 404",
};
export function Radio() {
  const [tracks, load] = useState<File[]>([]),
    [index, select] = useState(0),
    [src, tune] = useState("");
  useEffect(() => {
    if (!tracks[index]) return;
    const url = URL.createObjectURL(tracks[index]);
    tune(url);
    return () => URL.revokeObjectURL(url);
  }, [tracks, index]);
  return (
    <>
      <label className="file-input">
        Выбрать музыку
        <input
          type="file"
          accept="audio/*"
          multiple
          onChange={(e) => {
            if (e.target.files?.length) {
              load([...e.target.files]);
              select(0);
            }
          }}
        />
      </label>
      {src && (
        <audio
          controls
          src={src}
          onEnded={() => select((index + 1) % tracks.length)}
        />
      )}
      {tracks.map((f, i) => (
        <button
          className={"item " + (index === i ? "active" : "")}
          key={i}
          onClick={() => select(i)}
        >
          {f.name}
        </button>
      ))}
    </>
  );
}
export function Darkfox({
  p,
  icons,
  gamePrice,
  names,
  go,
  start,
  update,
  day,
  clock,
}: any) {
  const [ledger, log] = useState<string[]>([]);
  const s = p.system,
    [history, setHistory] = useState(["search"]),
    [pos, setPos] = useState(0),
    [address, type] = useState("net://search");
  const [query, filter] = useState(""),
    [amount, quantity] = useState(1),
    [post, edit] = useState(""),
    [code, enter] = useState(""),
    [msg, tell] = useState("");
  const site = history[pos],
    access = s.codes.includes("ECHO") && p.stats.some((v: any) => v.wins);
  const period = Math.floor(clock.getTime() / 300000),
    price = (i: number) =>
      20 + Math.floor(10 * Math.sin(i * 1.22) + 4 * Math.cos(i * 0.51)),
    quote = price(period);
  function move(i: number, list = history) {
    setPos(i);
    type("net://" + list[i]);
    tell("");
    filter("");
  }
  function visit(url: string) {
    const slug = url
      .trim()
      .toLowerCase()
      .replace(/^net:\/\//, "")
      .replace(/\/$/, "");
    const list = [...history.slice(0, pos + 1), slug].slice(-50);
    setHistory(list);
    move(list.length - 1, list);
  }
  function trade(buy: boolean) {
    const factor = site === "bank" ? 1 : quote,
      key = site === "bank" ? "bank" : "shares",
      delta = buy ? amount : -amount;
    if (
      !Number.isSafeInteger(amount) ||
      amount < 1 ||
      amount > 1e8 ||
      p.credits < delta * factor ||
      s[key] + delta < 0
    ) {
      tell("Проверьте сумму и остаток");
      return;
    }
    s[key] += delta;
    p.credits -= delta * factor;
    log(
      [
        site +
          " " +
          clock.toLocaleTimeString("ru-RU") +
          "　" +
          (buy ? "−" : "+") +
          amount * factor +
          " DC",
        ...ledger,
      ].slice(0, 20),
    );
    tell("Операция выполнена");
    update();
  }
  function bookmark() {
    s.bookmarks = s.bookmarks.includes(site)
      ? s.bookmarks.filter((v: string) => v !== site)
      : [...s.bookmarks, site];
    update();
  }
  const known = Object.hasOwn(sites, site);
  const ask = () => (
    <div className="row">
      <input
        aria-label="Количество"
        type="number"
        min="1"
        value={amount}
        onChange={(e) => quantity(+e.target.value)}
      />
      <button onClick={() => trade(true)}>
        {site === "bank" ? "Внести" : "Купить"}
      </button>
      <button onClick={() => trade(false)}>
        {site === "bank" ? "Снять" : "Продать"}
      </button>
    </div>
  );
  return (
    <div className="fox">
      <form
        className="address"
        onSubmit={(e) => {
          e.preventDefault();
          visit(address);
        }}
      >
        <button
          type="button"
          title="Назад"
          disabled={!pos}
          onClick={() => move(pos - 1)}
        >
          <ArrowLeft />
        </button>
        <button
          type="button"
          title="Вперёд"
          disabled={pos === history.length - 1}
          onClick={() => move(pos + 1)}
        >
          <ArrowRight />
        </button>
        <button type="button" title="Домой" onClick={() => visit("search")}>
          <House />
        </button>
        <input
          aria-label="Адрес DARKFOX"
          maxLength={100}
          value={address}
          onChange={(e) => type(e.target.value)}
        />
        <button>
          <ArrowRight />
        </button>
        <button
          type="button"
          title="В закладки"
          disabled={!known}
          onClick={bookmark}
        >
          <Star fill={s.bookmarks.includes(site) ? "currentColor" : "none"} />
        </button>
      </form>
      <div className="row bookmarks">
        {s.bookmarks.map((v: string) => (
          <button key={v} onClick={() => visit(v)}>
            {v}
          </button>
        ))}
      </div>
      <div className={"fox-page web-" + (known ? site : "missing")} key={site}>
        <div className="mast">
          <strong>{known ? brands[site] : "404"}</strong>
          {["search", "news", "market", "forum"]
            .filter((k) => k !== site)
            .map((k) => (
              <button key={k} onClick={() => visit(k)}>
                {
                  ["Каталог", "Новости", "Магазин", "Форум"][
                    ["search", "news", "market", "forum"].indexOf(k)
                  ]
                }
              </button>
            ))}
          <span>{p.name}</span>
        </div>
        <div className="web-body">
          {!known && (
            <>
              <h2>Страница не найдена</h2>
              <button onClick={() => visit("search")}>
                Вернуться к поиску
              </button>
            </>
          )}
          {site === "search" && (
            <h1>
              Dark<span>fox</span>
            </h1>
          )}
          {site === "search" && (
            <>
              <label className="row">
                <Search />
                <input
                  placeholder="Найти сайт или игру"
                  value={query}
                  onChange={(e) => filter(e.target.value)}
                />
              </label>
              <div className="directory">
                {Object.entries(sites)
                  .filter(
                    ([id, title]) =>
                      id !== "404" &&
                      id !== "search" &&
                      (id + " " + title)
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                  )
                  .map(([id, title], i) => {
                    const Mark = marks[id];
                    return (
                      <button key={id} onClick={() => visit(id)}>
                        <Mark
                          style={{
                            color: [
                              "#783ddd",
                              "#e04455",
                              "#3768c4",
                              "#038a66",
                              "#d47529",
                              "#3886ab",
                              "#bc3987",
                            ][i],
                          }}
                        />
                        {title}
                        <small>net://{id}</small>
                      </button>
                    );
                  })}
              </div>
              {query &&
                names.map(
                  (name: string, i: number) =>
                    name.toLowerCase().includes(query.toLowerCase()) && (
                      <button key={i} onClick={() => start(i)}>
                        {name}
                      </button>
                    ),
                )}
            </>
          )}
          {site === "market" && (
            <>
              <div
                className="web-promo"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg,#181233,transparent),url(" +
                    backgrounds[5] +
                    ")",
                }}
              >
                <h1>Библиотека аркад</h1>
                {p.starter
                  ? "Первая игра бесплатно"
                  : p.credits + " DC на счету"}
              </div>
              <button className="primary" onClick={() => go(14)}>
                Открыть магазин
              </button>
              <div className="directory">
                {names.map((v: string, i: number) => {
                  const Icon = icons[i];
                  return (
                    <button key={i} onClick={() => start(i)}>
                      <Icon />
                      {v}
                      <small>
                        {p.library.includes(i)
                          ? "Запустить"
                          : p.starter
                            ? "Бесплатно"
                            : gamePrice(i) + " DC"}
                      </small>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {site === "forum" && (
            <>
              <small>Сообщество　/　Общие каналы　/　# порт</small>
              <h2>Секреты и подсказки</h2>
              <div className="thread">
                <b>GHOST</b>　·　Закреплено
                <p>
                  Техники порта оставили код ECHO. Введи его ниже и выиграй
                  партию, чтобы попасть в net://404.
                </p>
                <div className="row">
                  <input
                    placeholder="Промокод"
                    value={code}
                    onChange={(e) => enter(e.target.value)}
                  />
                  <button
                    onClick={() => {
                      if (code.trim().toUpperCase() !== "ECHO") {
                        tell("Код не найден");
                        return;
                      }
                      if (s.codes.includes("ECHO")) {
                        tell("Код уже использован");
                        return;
                      }
                      s.codes.push("ECHO");
                      p.credits += 15;
                      tell("Получено 15 DC");
                      update();
                    }}
                  >
                    Активировать
                  </button>
                </div>
              </div>
              <p className="thread">
                <b>ZERO</b>　Котировки LUX меняются раз в пять минут. Последние
                цены видны на бирже.
              </p>
              <div className="row">
                <input
                  placeholder="Сообщение"
                  maxLength={220}
                  value={post}
                  onChange={(e) => edit(e.target.value)}
                />
                <button
                  disabled={!post.trim()}
                  onClick={() => {
                    s.posts = [post.trim(), ...s.posts].slice(0, 30);
                    edit("");
                    update();
                  }}
                >
                  Ответить
                </button>
              </div>
              {s.posts.map((v: string, i: number) => (
                <p className="thread" key={i}>
                  <b>{p.name}</b>　{v}
                </p>
              ))}
            </>
          )}
          {site === "news" && (
            <>
              <div className="dateline">
                {day}　 •　 ГОРОД　 /　 ЭКОНОМИКА　 /　 ХРОНИКА
              </div>
              <div className="front-story">
                <img src={backgrounds[5]} />
                <h1>Порт возвращается в сеть</h1>
                <p>
                  Операторы вернули в сеть{" "}
                  {p.stats.filter((v: any) => v.wins).length} из 17 модулей. На
                  бирже дают {quote} DC за LUX.
                </p>
              </div>
              <h3>Лента событий</h3>
              {p.desk.alerts.slice(0, 8).map((a: any, i: number) => (
                <button className="item" key={i} onClick={() => go(a.target)}>
                  <b>{a.stamp}</b> {a.msg}
                </button>
              ))}
            </>
          )}
          {site === "bank" && (
            <>
              <h2>Мои счета</h2>
              <div className="balances">
                <div>
                  Основной счёт<h1>{p.credits} DC</h1>••••　4832
                </div>
                <div>
                  Сейф<h1>{s.bank} DC</h1>Накопительный счёт
                </div>
              </div>
              <h3>Перевод между счетами</h3>
              {ask()}
            </>
          )}
          {site === "exchange" && (
            <>
              <h2>
                LUX / DC　　 {quote}{" "}
                <small>
                  {quote >= price(period - 1) ? "▲" : "▼"}{" "}
                  {quote - price(period - 1)} за 5 мин
                </small>
              </h2>
              <p>
                Портфель　 {s.shares} LUX　　 Доступно　 {p.credits} DC
              </p>
              <div className="quotes">
                {Array.from({ length: 24 }, (_, i) => (
                  <i
                    key={i}
                    title={price(period - 23 + i) + " DC"}
                    style={{
                      background:
                        price(period - 23 + i) >= price(period - 24 + i)
                          ? "#19bb95"
                          : "#ef5765",
                      height: price(period - 23 + i) * 2.8 + "%",
                    }}
                  />
                ))}
              </div>
              <p>
                −2 ч　　　　　　　　　　 Интервал 5 мин　　　　　　　　　　
                Сейчас
              </p>
              <h3>Рыночная заявка · {amount * quote} DC</h3>
              {ask()}
            </>
          )}
          {site === "jobs" && (
            <>
              <h1>Контракты на сегодня</h1>
              <b>Удалённо　 •　 Разовая работа　 •　 +40 DC</b>
              <p>
                Выберите игру и одержите ещё одну победу. Награда за заказ — 40
                DC один раз в день.
              </p>
              {s.claims.includes(day) ? (
                "Заказ дня выполнен"
              ) : s.job ? (
                <div className="row">
                  <button onClick={() => start(s.job.game)}>
                    {names[s.job.game]}
                  </button>
                  <button
                    disabled={p.stats[s.job.game].wins < s.job.required}
                    onClick={() => {
                      if (!s.job || s.claims.includes(day)) return;
                      p.credits += 40;
                      s.claims = [day];
                      s.job = null;
                      update();
                    }}
                  >
                    Забрать награду
                  </button>
                  <button
                    onClick={() => {
                      s.job = null;
                      update();
                    }}
                  >
                    Отказаться
                  </button>
                </div>
              ) : p.library.length ? (
                p.library.map((i: number) => (
                  <button
                    key={i}
                    onClick={() => {
                      s.job = { game: i, required: p.stats[i].wins + 1 };
                      update();
                    }}
                  >
                    Взять · {names[i]}
                  </button>
                ))
              ) : (
                <button onClick={() => visit("market")}>Выбрать игру</button>
              )}
            </>
          )}
          {site === "radio" && (
            <>
              <div className="vinyl" />
              <small>STEREO　 /　 LOCAL PLAYER</small>
              <h1>Моя волна</h1>
              <Radio />
            </>
          )}
          {site === "404" && (
            <h2>▸ PORT_04 / {access ? "CONNECTED" : "ACCESS DENIED"}</h2>
          )}
          {site === "404" &&
            (access ? (
              <>
                <p>
                  В журнале маяка сохранилась строка «NIGHT 404». Терминал всё
                  ещё слушает.
                </p>
                <button onClick={() => go(8)}>В терминал</button>
                <button
                  disabled={s.codes.includes("ARCHIVE")}
                  onClick={() => {
                    if (s.codes.includes("ARCHIVE")) return;
                    s.codes.push("ARCHIVE");
                    p.credits += 30;
                    tell("Тайник открыт · +30 DC");
                    update();
                  }}
                >
                  Открыть тайник
                </button>
              </>
            ) : (
              <button onClick={() => visit("forum")}>
                Узнать условия доступа на форуме
              </button>
            ))}
          {msg && <p role="status">{msg}</p>}
          {["bank", "exchange"].includes(site) && (
            <>
              <h3>Операции за сеанс</h3>
              {ledger
                .filter((v) => v.startsWith(site))
                .map((v, i) => (
                  <p key={i}>{v.slice(site.length)}</p>
                ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
