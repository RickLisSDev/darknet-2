import React, { useState } from "react";
import { goods } from "./life.mjs";
import { Loft, Piece } from "./Loft";
import "./life.css";
const rarity = ["Обычный", "Редкий", "Эпический", "Легендарный", "Прототип"];
function Item({ kind }: any) {
  const [title, , grade] = goods[kind];
  return (
    <>
      <svg width="76" height="80" viewBox="-42 -81 84 84">
        <Piece
          k={kind}
          width={
            [78, 66, 66, 74, 55, 53, 60, 48, 75, 52, 68, 76, 71, 55, 61, 75][
              kind
            ]
          }
        />
      </svg>
      <span>
        {title}
        <small
          style={{
            color: ["#acbfd2", "#7ec9ff", "#c19aff", "#ffcf69", "#ff849b"][
              grade
            ],
          }}
        >
          {rarity[grade]}
        </small>
      </span>
    </>
  );
}
export function Life({ data, refresh, busy }: any) {
  const { home: h, members, me, market, prices } = data;
  const [tab, go] = useState(0),
    [visit, set] = useState(me),
    [id, select] = useState(0),
    [target, give] = useState(0),
    [amount, price] = useState(50),
    [text, edit] = useState(h.sign),
    [pending, ask] = useState<any>(),
    [kind, chart] = useState(0);
  const user = (i: number) => members.find((a: any) => a.id === i);
  const item = h.items.find((v: any) => v.id === id),
    own = visit === me;
  const act = async (op: string, args = {}) => {
    if (
      await refresh({ type: "life", revision: h.revision, op, id, ...args })
    ) {
      ask(null);
      select(0);
    }
  };
  const offer = (title: string, op: string, args = {}) =>
    ask({ title, op, args, revision: h.revision });
  const history = prices.filter((v: any) => v.kind === kind);
  return (
    <div className="life">
      <header>
        <h2>DARKHOME</h2>
        <strong>{h.coins} кр.</strong>
        <small>+15 за победу · счёт города</small>
      </header>
      <div className="f-tabs">
        {["Квартира", "Магазин", "Инвентарь", "Биржа"].map((x, i) => (
          <button
            key={i}
            aria-pressed={i === tab}
            onClick={() => {
              go(i);
              ask(null);
              select(0);
              set(me);
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {pending && (
        <div className="life-confirm">
          {pending.title}{" "}
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              act(pending.op, { ...pending.args, revision: pending.revision })
            }
          >
            Подтвердить
          </button>
          <button onClick={() => ask(null)}>Отмена</button>
        </div>
      )}
      {tab === 0 ? (
        <div className="loft-layout">
          <Loft
            owner={user(visit)}
            selected={item}
            own={own}
            place={(pos: number, other: any) =>
              other ? select(other.id) : item && act("place", { pos })
            }
          />
          <aside>
            <select
              aria-label="Посетить квартиру"
              value={visit}
              onChange={(e) => {
                set(+e.target.value);
                select(0);
                ask(null);
              }}
            >
              {members.map((m: any) => (
                <option key={m.id} value={m.id}>
                  {me === m.id ? "Моя квартира" : m.login + " #" + m.id}
                </option>
              ))}
            </select>
            <h3>
              {["Студия", "Лофт", "Пентхаус"][user(visit).flat.level]} ·{" "}
              {(5 + user(visit).flat.level) ** 2} мест
            </h3>
            {own ? (
              <>
                {h.level < 2 && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      offer(
                        "Расширить квартиру за " +
                          (h.level + 1) * 250 +
                          " кр.?",
                        "expand",
                      )
                    }
                  >
                    Расширить · {(h.level + 1) * 250} кр.
                  </button>
                )}
                <p>
                  {item
                    ? goods[item.kind][0] + " · укажите свободную клетку"
                    : "Выберите предмет в комнате или из списка и нажмите на клетку пола."}
                </p>
                {item && (
                  <>
                    <button onClick={() => select(0)}>Отменить выбор</button>
                    {item.pos !== null && (
                      <button
                        disabled={busy}
                        onClick={() => act("place", { pos: null })}
                      >
                        Убрать в инвентарь
                      </button>
                    )}
                  </>
                )}
                {h.items.some((x: any) => x.kind === 7 && x.pos !== null) && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      act("sign", { text });
                    }}
                  >
                    <input
                      maxLength={20}
                      aria-label="Текст вывески"
                      value={text}
                      onChange={(e) => edit(e.target.value)}
                    />
                    <button>Изменить вывеску</button>
                  </form>
                )}
                {h.items
                  .filter((x: any) => x.pos === null && x.kind <= 10)
                  .map((x: any) => (
                    <button
                      className="life-row"
                      aria-pressed={id === x.id}
                      key={x.id}
                      onClick={() => select(x.id)}
                    >
                      <Item kind={x.kind} />
                    </button>
                  ))}
                <button onClick={() => go(1)}>＋ Купить мебель</button>
              </>
            ) : (
              <>
                <p>В гостях у {user(visit).login}</p>
                <p>{user(visit).showcase?.join(" · ")}</p>
                <button onClick={() => set(me)}>Вернуться домой</button>
              </>
            )}
          </aside>
        </div>
      ) : tab === 1 ? (
        <div className="life-grid">
          {goods.map(([name, cost], i) => (
            <article key={i}>
              <div className="life-row">
                <Item kind={i} />
              </div>
              <small>
                {i < 11
                  ? "Для квартиры"
                  : i === 11
                    ? "+1 DC/мин при майнинге"
                    : "Для оформления профиля и ОС"}
              </small>
              <button
                disabled={busy || h.coins < cost}
                onClick={() =>
                  offer(name + " · купить за " + cost + " кр.?", "buy", {
                    kind: i,
                  })
                }
              >
                Купить · {cost} кр.
              </button>
            </article>
          ))}
        </div>
      ) : tab === 2 ? (
        <div>
          <p>
            Подарить или продать можно свободный предмет. На аукционе ставка
            резервируется до завершения торгов или до следующей ставки.
          </p>
          {item && (
            <article>
              <h3>
                {goods[item.kind][0]} · №{id}
              </h3>
              {item.kind <= 10 ? (
                <button onClick={() => go(0)}>Разместить дома</button>
              ) : (
                <button disabled={busy} onClick={() => act("equip")}>
                  {item.equipped ? "Снять" : "Применить"}
                </button>
              )}
              {item.pos === null && !item.equipped && (
                <>
                  <div className="f-item">
                    <select
                      aria-label="Получатель"
                      value={target}
                      onChange={(e) => give(+e.target.value)}
                    >
                      <option value={0}>Получатель</option>
                      {members
                        .filter((x: any) => x.id !== me)
                        .map((x: any) => (
                          <option key={x.id} value={x.id}>
                            {x.login} #{x.id}
                          </option>
                        ))}
                    </select>
                    <button
                      disabled={!target || busy}
                      onClick={() =>
                        offer(
                          "Подарить игроку " +
                            user(target).login +
                            " #" +
                            target +
                            "?",
                          "gift",
                          { target, id },
                        )
                      }
                    >
                      Подарить
                    </button>
                  </div>
                  <div className="f-item">
                    <input
                      type="number"
                      aria-label="Цена"
                      min={1}
                      max={100000}
                      value={amount}
                      onChange={(e) => price(+e.target.value)}
                    />
                    {[false, true].map((auction) => (
                      <button
                        key={+auction}
                        disabled={busy || amount < 1}
                        onClick={() =>
                          offer(
                            (auction ? "Аукцион от " : "Продажа за ") +
                              amount +
                              " кр.?",
                            "sell",
                            { price: amount, auction, id },
                          )
                        }
                      >
                        {auction ? "Аукцион · 10 мин" : "Продать"}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </article>
          )}
          <div className="life-grid">
            {h.items.map((v: any) => (
              <button
                key={v.id}
                aria-pressed={id === v.id}
                onClick={() => {
                  select(v.id);
                  ask(null);
                }}
              >
                <div className="life-row">
                  <Item kind={v.kind} />
                </div>
                <small>
                  №{v.id} ·{" "}
                  {v.pos !== null
                    ? "В квартире"
                    : v.equipped
                      ? "Используется"
                      : "Свободен"}
                </small>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <h3>Предложения игроков · {market.length}</h3>
          {!market.length && (
            <p>Пока нет лотов. Выставьте свободный предмет из инвентаря.</p>
          )}
          <div className="life-grid">
            {market.map((v: any) => {
              const cost = v.price + (v.bidder ? 1 : 0);
              return (
                <article key={v.item.id}>
                  <div className="life-row">
                    <Item kind={v.item.kind} />
                  </div>
                  <small>
                    {user(v.seller).login} · {v.price} кр. ·{" "}
                    {v.end
                      ? Math.ceil((v.end - data.now) / 1000) + " с"
                      : "Фиксированная цена"}
                  </small>
                  {v.seller === me ? (
                    <button
                      disabled={!!v.bidder || busy}
                      onClick={() => act("withdraw", { id: v.item.id })}
                    >
                      Снять с продажи
                    </button>
                  ) : v.bidder === me ? (
                    <b>Ваша ставка лидирует</b>
                  ) : (
                    <button
                      disabled={busy || h.coins < cost}
                      onClick={() =>
                        offer(
                          goods[v.item.kind][0] + " · " + cost + " кр.?",
                          "take",
                          { id: v.item.id, price: cost },
                        )
                      }
                    >
                      {v.end ? "Ставка" : "Купить"} · {cost} кр.
                    </button>
                  )}
                </article>
              );
            })}
          </div>
          <h3>История цен</h3>
          <select value={kind} onChange={(e) => chart(+e.target.value)}>
            {goods.map(([v], i) => (
              <option key={i} value={i}>
                {v}
              </option>
            ))}
          </select>
          {!history.length && <p>Сделок пока нет</p>}
          {history.map((v: any, i: number) => (
            <p key={i}>
              {new Date(v.time).toLocaleString("ru")} · {v.price} кр.
            </p>
          ))}
        </>
      )}
    </div>
  );
}
