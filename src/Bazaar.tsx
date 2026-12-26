import React, { useEffect, useRef, useState } from "react";
import {
  Star,
  ShoppingCart,
  Search,
  HeartPulse,
  ArrowLeft,
  Plus,
  X,
  Check,
  Clock3,
  ShieldCheck,
} from "lucide-react";
import {
  Product,
  archive,
  calendar,
  catalog,
  quote,
  purchase,
  applyItem,
  makers,
  seals,
  rare,
  tones,
} from "./catalog";
import { equipment, rank, Part } from "./economy";
import "./bazaar.css";

export function Art({ pic, wall }: { pic: number; wall?: boolean }) {
  return (
    <div
      aria-hidden
      className="mx-art"
      style={
        wall
          ? {
              backgroundImage: "url(/market-wall-" + pic + ".svg)",
              backgroundSize: "cover",
            }
          : {
              backgroundPosition:
                (pic % 6) * 20 + "% " + Math.floor(pic / 6) * 20 + "%",
            }
      }
    />
  );
}
function Brand({ i }: { i: number }) {
  return (
    <span
      style={{
        color: [
          "#86c2ff",
          "#f6a0cf",
          "#61ebdc",
          "#ffbb78",
          "#ff5a6c",
          "#bfadff",
        ][i],
        fontFamily: [
          "Orbitron",
          "Segoe UI",
          "JetBrains Mono",
          "Orbitron",
          "JetBrains Mono",
          "Segoe UI",
        ][i],
      }}
    >
      {seals[i]} {makers[i]}
    </span>
  );
}
const zones = ["cortex", "pulse", "lens"] as Part[];
export function Doc({ p, go, focus = "" }: any) {
  return (
    <div className={"mx-doc " + (focus ? "scan" : "")}>
      <div className="mx-body">
        <svg viewBox="0 0 220 350">
          <defs>
            <pattern
              id="bio"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M7 0H0V7"
                stroke="#76faf8"
                strokeWidth=".7"
                fill="#125877"
              />
            </pattern>
          </defs>
          <g stroke="#62e9ff" strokeWidth="1.5" fill="url(#bio)">
            <path d="M102 57L91 40Q80 7 110 6Q140 7 129 40L118 57V65L157 78L179 155L193 208L181 216L167 179L143 118L134 161L143 198L133 270L131 326L146 341H114L110 215L106 341H74L89 326L87 270L77 198L86 161L77 118L53 179L39 216L27 208L41 155L63 78L102 65Z" />
            <path
              d="M80 89L110 101L140 89M83 115L110 123L137 115M110 68V175M79 180L110 201L141 180M92 138H128M94 150H126"
              fill="none"
            />
          </g>
          {zones.map((k, i) => (
            <g
              key={k}
              stroke={rank(p.rig, k) ? "#56ffc9" : "#99a5c5"}
              fill={k === focus ? "#ffcd56" : "#0e2939"}
            >
              <circle
                cx={[110, 120, 97][i]}
                cy={[19, 106, 35][i]}
                r="8"
                strokeWidth="3"
              />
              <path d={["M118 19H190", "M128 106H200", "M89 35H20"][i]} />
            </g>
          ))}
        </svg>
      </div>
      <div>
        <h2>CYBERDOC</h2>
        {focus && <b>Установка · {equipment[focus as Part].name}</b>}
        {zones.map((k) => (
          <div key={k} className="mx-zone">
            {equipment[k].name}　{rank(p.rig, k)}/{equipment[k].cost.length}
            <progress value={rank(p.rig, k)} max={equipment[k].cost.length} />
            <small>{equipment[k].effect}</small>
          </div>
        ))}
        {go && <button onClick={() => go(14)}>Открыть магазин</button>}
      </div>
    </div>
  );
}
function Balance({ amount, fx }: any) {
  const [n, set] = useState(amount),
    last = useRef(amount);
  useEffect(() => {
    const a = last.current;
    last.current = amount;
    if (!fx || a <= amount) {
      set(amount);
      return;
    }
    let i = 0;
    const t = setInterval(() => {
      set(Math.round(a + ((amount - a) * ++i) / 16));
      if (i >= 16) clearInterval(t);
    }, 30);
    return () => clearInterval(t);
  }, [amount, fx]);
  return <b>{n} DC</b>;
}
export function Market({
  p,
  update,
  start,
  go,
  names,
  desc,
  gamePrice,
  clock,
  secret = false,
  initial = -1,
}: any) {
  const [tab, set] = useState("Главная"),
    [q, search] = useState(""),
    [detail, show] = useState(initial >= 0 ? "g" + initial : ""),
    [cart, change] = useState<string[]>([]),
    [code, type] = useState(""),
    [error, tell] = useState(""),
    [receipt, read] = useState<any>(),
    [animated, animate] = useState(false),
    [connected, link] = useState(!secret || !p.fx);
  const shop = archive(p),
    all = catalog(p, names, desc, gamePrice, secret, clock),
    find = (id: string) => all.find((i) => i.id === id),
    { deal, end } = calendar(clock);
  const sale = find(deal),
    seconds = Math.max(0, Math.floor((end - clock.getTime()) / 1000)),
    timer = [
      Math.floor(seconds / 3600),
      Math.floor(seconds / 60) % 60,
      seconds % 60,
    ]
      .map((i) => String(i).padStart(2, "0"))
      .join(":");
  const current = find(detail),
    inCart = cart.map(find).filter((i): i is Product => !!i && i.level < i.max);
  const promo =
    !secret &&
    !shop.used &&
    code.trim().toUpperCase() === "NEXUS10" &&
    quote(p, inCart, false, clock).total > 0;
  const bill = quote(p, inCart, promo, clock);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => link(true), 750);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [tab, detail, receipt, q]);
  function browse(v: string) {
    show("");
    read(undefined);
    animate(false);
    set(v);
    search("");
    tell("");
  }
  function open(i: Product) {
    show(i.id);
    shop.seen = [i.id, ...shop.seen.filter((v: string) => v !== i.id)].slice(
      0,
      40,
    );
    update();
  }
  function toggle(i: Product) {
    shop.stars = shop.stars.includes(i.id)
      ? shop.stars.filter((v: string) => v !== i.id)
      : [...shop.stars, i.id];
    update();
  }
  function add(items: Product[], checkout: boolean) {
    change([
      ...new Set([
        ...inCart.map((i) => i.id),
        ...items.filter((i) => i.level < i.max).map((i) => i.id),
      ]),
    ]);
    if (checkout) browse("Корзина");
  }
  function pay() {
    const now = new Date(),
      fresh = catalog(p, names, desc, gamePrice, secret, now).filter((i) =>
        cart.includes(i.id),
      );
    const ordered = inCart
      .map((i) => fresh.find((v) => v.id === i.id)!)
      .filter(Boolean);
    if (
      ordered.length !== cart.length ||
      JSON.stringify(quote(p, ordered, promo, now)) !== JSON.stringify(bill)
    ) {
      tell("Предложение изменилось. Проверьте сумму или очистите корзину.");
      return;
    }
    const r = purchase(p, ordered, promo, now, secret);
    if (!r) {
      tell("Проверьте баланс и состав корзины");
      return;
    }
    read(r);
    animate(true);
    type("");
    change([]);
    tell("");
    update();
  }
  function favorite(i: Product) {
    const liked = shop.stars.includes(i.id);
    return (
      <button
        className="mx-star"
        title={liked ? "Из избранного" : "В избранное"}
        onClick={() => toggle(i)}
      >
        <Star fill={liked ? "currentColor" : "none"} />
      </button>
    );
  }
  function action(i: Product) {
    const cost = quote(p, [i], false, clock).total;
    return i.level >= i.max ? (
      i.cat === "Игры" ? (
        <button onClick={() => start(i.n)}>Открыть</button>
      ) : ["Аватары", "Обои", "Дискеты"].includes(i.cat) ? (
        <button
          onClick={() => {
            applyItem(p, i);
            update();
            if (i.cat === "Дискеты") go(15);
            else go(12, i.cat === "Обои" ? 1 : 2);
          }}
        >
          Применить
        </button>
      ) : (
        <button disabled>Установлено</button>
      )
    ) : (
      <div className="mx-actions">
        <button disabled={cost > p.credits} onClick={() => add([i], true)}>
          {i.level ? "Улучшить" : "Купить"} · {cost} DC
        </button>
        <button
          title="Добавить в корзину"
          disabled={cart.includes(i.id)}
          onClick={() => add([i], false)}
        >
          {cart.includes(i.id) ? <Check /> : <Plus />}
        </button>
      </div>
    );
  }
  const tabs = secret
    ? ["Контрабанда"]
    : [
        "Главная",
        "Игры",
        "Импланты",
        "Железо",
        "Обои",
        "Аватары",
        "Дискеты",
        "Наборы",
      ];
  const listed: Product[] =
    tab === "Недавние"
      ? shop.seen.map(find).filter(Boolean)
      : all.filter((i) =>
          tab === "Избранное"
            ? shop.stars.includes(i.id)
            : tab === "Главная"
              ? true
              : i.cat === tab,
        );
  const matches = (q ? all : listed).filter((i) =>
    (i.name + " " + i.cat + " " + i.info + " " + makers[i.maker])
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const focus = receipt?.lines.find((l: any) => zones.includes(l.id))?.id;
  const hero = receipt && find(receipt.lines[0].id);
  const legendary = receipt?.lines.some((l: any) => find(l.id)?.tier === 4);
  const card = (i: Product) => (
    <section
      className={"panel mx-card r" + i.tier}
      key={i.id}
      style={{ "--tone": tones[i.tier] } as any}
    >
      <button
        className="mx-cover"
        onClick={() => open(i)}
        aria-label={"Подробнее · " + i.name}
      >
        <Art pic={i.pic} wall={i.cat === "Обои"} />
        <small>{rare[i.tier]}</small>
      </button>
      {favorite(i)}
      <div className="mx-label">
        <Brand i={i.maker} />
      </div>
      <h3 onClick={() => open(i)}>{i.name}</h3>
      {secret ? (
        <div className="mx-seller">
          <Art pic={27 + (i.n % 6)} />{" "}
          {["NULL_77", "WRAITH", "HEX", "VANTA"][i.n % 4]}
        </div>
      ) : (
        <small>
          {i.cat === "Игры" ? i.info : i.cat}{" "}
          {i.max > 1 && " · " + i.level + "/" + i.max}
        </small>
      )}
      {action(i)}
    </section>
  );
  return (
    <div className={"mx " + (secret ? "null-mx" : "")}>
      <div className="mx-head">
        <strong>
          {secret ? "NULL" : "NEXUS"} <span>MARKET</span>
        </strong>
        <label>
          <Search />
          <input
            placeholder="Поиск товаров"
            value={q}
            onChange={(e) => {
              browse(tabs[0]);
              search(e.target.value);
            }}
          />
        </label>
        <Balance amount={p.credits} fx={p.fx} />
        <button title="Корзина магазина" onClick={() => browse("Корзина")}>
          <ShoppingCart />
          {cart.length}
        </button>
      </div>
      <div className="mx-side">
        {[...tabs, "Избранное", "Недавние", "Покупки"].map((v) => (
          <button
            key={v}
            className={
              (v === tab ||
                (secret && v === "Контрабанда" && tab === "Главная")) &&
              !q
                ? "on"
                : ""
            }
            onClick={() => browse(v)}
          >
            {v}
          </button>
        ))}
        {!secret && (
          <>
            <button onClick={() => go(19)}>
              <HeartPulse /> CYBERDOC
            </button>
            <button onClick={() => go(16)}>Майнинг</button>
          </>
        )}
      </div>
      <div className="mx-main" ref={body}>
        {receipt ? (
          <div
            className={
              "mx-bill " +
              (animated ? "appear " : "") +
              (legendary ? "gold" : "")
            }
          >
            {animated && focus ? (
              <Doc {...{ p, focus }} />
            ) : (
              hero && <Art pic={hero.pic} wall={hero.cat === "Обои"} />
            )}
            <h2>
              <ShieldCheck /> Оплачено · {receipt.total} DC
            </h2>
            <small>
              Чек № {receipt.number}　 {receipt.time}
            </small>
            {receipt.lines.map((l: any) => (
              <div className="mx-line" key={l.id}>
                {l.name}
                {l.level > 1 && " · ур. " + l.level}
                <b>{l.cost} DC</b>
              </div>
            ))}
            <p>
              {receipt.promo && "NEXUS10 · −10%　"}Остаток после покупки ·{" "}
              {receipt.balance} DC
            </p>
            <button onClick={() => browse(tabs[0])}>В каталог</button>{" "}
            <button onClick={() => browse("Покупки")}>Все чеки</button>
          </div>
        ) : current ? (
          <>
            <button onClick={() => show("")}>
              <ArrowLeft /> Назад
            </button>
            <div
              className="mx-detail"
              style={{ "--tone": tones[current.tier] } as any}
            >
              <Art pic={current.pic} wall={current.cat === "Обои"} />
              <div>
                <div className="mx-label">
                  <Brand i={current.maker} />　 /　 {current.id.toUpperCase()}-0
                  {current.max}
                </div>
                <h2>{current.name}</h2>
                <b>
                  {rare[current.tier]} · {current.cat}
                </b>
                <p>{current.story}</p>
                {secret && !current.level ? (
                  <details>
                    <summary>Раскрыть характеристики</summary>
                    {current.info}
                  </details>
                ) : (
                  <p>{current.info}</p>
                )}
                {current.max > 1 && (
                  <>
                    Уровень {current.level} →{" "}
                    {Math.min(current.level + 1, current.max)} из {current.max}
                    <progress max={current.max} value={current.level} />
                    <p>
                      {[20, 5, 10, 1, 10, 15][current.n] * current.level} →{" "}
                      {[20, 5, 10, 1, 10, 15][current.n] *
                        Math.min(current.max, current.level + 1)}{" "}
                      {
                        ["% XP", "DC", "DC", "DC/мин", "с", "с сокращения"][
                          current.n
                        ]
                      }
                    </p>
                  </>
                )}
                {action(current)}
                {favorite(current)}
              </div>
            </div>
          </>
        ) : tab === "Покупки" ? (
          <>
            <h2>История покупок</h2>
            {!shop.receipts.some((r: any) => r.secret === secret) &&
              "Пока нет чеков"}
            {shop.receipts
              .filter((r: any) => r.secret === secret)
              .map((r: any) => (
                <button
                  className="mx-line"
                  key={r.number}
                  onClick={() => {
                    animate(false);
                    read(r);
                  }}
                >
                  {r.time} · {r.lines[0].name} <b>{r.total} DC</b>
                </button>
              ))}
          </>
        ) : tab === "Корзина" ? (
          <>
            <h2>Корзина</h2>
            {inCart.map((i, n) => (
              <div className="mx-line" key={i.id}>
                <Art pic={i.pic} wall={i.cat === "Обои"} />
                {i.name}
                <b>
                  {bill.lines[n].cost !== i.base && <s>{i.base}</s>}{" "}
                  {bill.lines[n].cost} DC
                </b>
                <button
                  title="Убрать"
                  onClick={() => change(cart.filter((v) => v !== i.id))}
                >
                  <X />
                </button>
              </div>
            ))}
            {inCart.length > 0 ? (
              <>
                {bill.bundle && <p>Скидка за комплект · −20%</p>}
                {!secret && !shop.used && (
                  <>
                    <input
                      aria-label="Промокод магазина"
                      placeholder="Промокод"
                      value={code}
                      onChange={(e) => type(e.target.value)}
                    />
                    {code && (
                      <small>
                        {" "}
                        {promo
                          ? "Скидка 10%"
                          : !bill.total
                            ? "Нет платных позиций"
                            : "Код не найден"}
                      </small>
                    )}
                  </>
                )}
                <h2>Итого · {bill.total} DC</h2>
                <button
                  className="mx-buy"
                  disabled={p.credits < bill.total}
                  onClick={pay}
                >
                  Подтвердить
                </button>
                {bill.total > p.credits &&
                  " Не хватает " + (bill.total - p.credits) + " DC"}
              </>
            ) : (
              "Корзина пуста"
            )}{" "}
            {cart.length > 0 && (
              <button onClick={() => change([])}>Очистить</button>
            )}
            <p>{error}</p>
          </>
        ) : tab === "Наборы" ? (
          <>
            <h2>Ферма KAIROS</h2>
            <p>
              Вычислитель и охлаждение со скидкой 20% при совместной покупке.
            </p>
            <button
              disabled={["chip", "coolant"].some(
                (k) => find(k)!.level === find(k)!.max,
              )}
              onClick={() => add([find("chip")!, find("coolant")!], true)}
            >
              Добавить комплект
            </button>
            <div className="mx-grid">
              {card(find("chip")!)}
              {card(find("coolant")!)}
            </div>
            <h2>Портреты CHROMA</h2>
            <p>Мираж и Регент со скидкой 20% при совместной покупке.</p>
            <button
              disabled={["a2", "a5"].some((k) => find(k)!.level === 1)}
              onClick={() => add([find("a2")!, find("a5")!], true)}
            >
              Добавить портреты
            </button>
            <div className="mx-grid">
              {card(find("a2")!)}
              {card(find("a5")!)}
            </div>
          </>
        ) : (
          <>
            {!q && tab === tabs[0] && sale && (
              <button className="mx-banner" onClick={() => open(sale)}>
                <div>
                  <small>{makers[sale.maker]}　 /　 АКЦИЯ ДНЯ</small>
                  <h2>{sale.name}　−35%</h2>
                  <Clock3 /> {timer}　·　Подробнее →
                </div>
                <Art pic={sale.pic} />
              </button>
            )}
            {secret && (
              <div className="mx-alert">
                ◈　Смена редкого корпуса через {timer}　 /　 NIGHT 404
              </div>
            )}
            {!secret && tab === "Главная" && !q && (
              <p>
                {p.starter ? "Любая первая игра за 0 DC. " : ""}
                {!shop.used && "Код NEXUS10 даёт 10% на один заказ."}
              </p>
            )}
            {!q && tab === "Главная" && !secret && <h3>Выбор редакции</h3>}
            <div className="store mx-grid part-list">
              {(!q && tab === "Главная" && !secret
                ? [
                    all[16],
                    all[18],
                    all[8],
                    all[20],
                    ...all.filter((_, i) => ![16, 18, 8, 20].includes(i)),
                  ]
                : matches
              ).map(card)}
            </div>
            {!matches.length && <p>Здесь пока нет товаров</p>}
          </>
        )}
      </div>
      {!connected && (
        <button className="mx-connect" onClick={() => link(true)}>
          NULL MARKET　 /　 Установка соединения…
        </button>
      )}
    </div>
  );
}
