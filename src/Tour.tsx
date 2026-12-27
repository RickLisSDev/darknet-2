import React, { useState } from "react";
import { Bot, ArrowRight, Check } from "lucide-react";
import { cost, owns } from "./appearance";
import { catalog, purchase, quote } from "./catalog";
import { wallpapers, backgrounds } from "./wallpapers";
import "./tour.css";

type Step =
  "welcome" | "library" | "shop" | "play" | "reward" | "done" | "skipped";
export function guided(p: any) {
  return ["library", "shop", "play"].includes(p.tour);
}
export function step(p: any, next: Step) {
  p.tour = next;
  p.toast = 0;
  if (next !== "play") delete p.tourGame;
}
export function skip(p: any, update: () => void) {
  step(p, "skipped");
  update();
}
export function Guide({ children, p, update }: any) {
  return (
    <div className="guide">
      <Bot size={21} />
      <span>{children}</span>
      <button onClick={() => skip(p, update)}>Завершить тур</button>
    </div>
  );
}
export function DesktopTour({ p, launch, start, update, names }: any) {
  const welcome = p.tour === "welcome",
    reward = p.tour === "reward";
  if (!welcome && !reward && !guided(p)) return null;
  const game =
    p.tour === "play" && p.library.includes(p.tourGame) ? p.tourGame : null;
  const shop = p.tour === "shop" && p.starter;
  const wall = wallpapers.findIndex(
    (_, i) =>
      i > 0 && i < 9 && !owns(p, "wall" + i) && cost("wall" + i) <= p.credits,
  );
  function next() {
    if (welcome) {
      step(p, "library");
      update();
    } else if (reward) {
      step(p, "done");
      launch(12, 1);
    } else if (game !== null) start(game);
    else launch(shop ? 14 : 1);
  }
  return (
    <aside className="tour-note" aria-label="Знакомство с системой">
      <strong>
        <Bot size={22} /> NEXUS
      </strong>
      <h2>
        {welcome
          ? "Освоимся за минуту?"
          : reward
            ? "Тур пройден"
            : game !== null
              ? "Вернуться в " + names[game] + "?"
              : shop
                ? "Выберите первую игру"
                : "Откройте «Все игры»"}
      </h2>
      <p>
        {welcome
          ? "Покажу, как выбрать бесплатную игру, сделать первый ход и заработать монеты."
          : reward
            ? "На счету " +
              p.credits +
              " DC. Монеты можно потратить на оформление или сохранить для следующей игры."
            : game !== null
              ? "Продолжите партию. За победу вы получите DC."
              : shop
                ? "В магазине можно бесплатно установить одну игру на выбор."
                : "В этой папке собраны ваши игры. Откройте её по подсвеченному ярлыку или кнопкой ниже."}
      </p>
      {reward && wall > 0 && (
        <div className="tour-wall">
          <img src={backgrounds[wall]} alt="" />
          <span>
            Обои «{wallpapers[wall]}» · {cost("wall" + wall)} DC
          </span>
        </div>
      )}
      <div>
        <button className="primary" onClick={next}>
          {welcome
            ? "Показать за минуту"
            : reward
              ? "Посмотреть обои"
              : game !== null
                ? "Продолжить"
                : shop
                  ? "В магазин"
                  : "Все игры"}
          <ArrowRight size={16} />
        </button>
        <button
          onClick={() => {
            step(p, reward ? "done" : "skipped");
            update();
          }}
        >
          {welcome ? "Разберусь сам" : reward ? "Готово" : "Завершить тур"}
        </button>
      </div>
    </aside>
  );
}
const recommendations = [2, 5, 4];
const actions = ["Собрать картинку", "Соединить провода", "Найти пары"];
export function FirstGame({
  p,
  names,
  desc,
  gamePrice,
  start,
  update,
  Art,
}: any) {
  const [all, expand] = useState(false),
    [selected, select] = useState<number>();
  const ids = all ? names.map((_: string, i: number) => i) : recommendations;
  function install() {
    const now = new Date();
    const item = catalog(p, names, desc, gamePrice, false, now).find(
      (v) => v.id === "g" + selected,
    );
    if (
      !item ||
      !p.starter ||
      p.library.includes(item.n) ||
      quote(p, [item], false, now).total !== 0
    )
      return;
    if (purchase(p, [item], false, now, false)) start(item.n);
  }
  return (
    <section className="tour-store">
      <Guide p={p} update={update}>
        Первую игру вы выбираете бесплатно. Остальные можно купить за
        заработанные DC.
      </Guide>
      <h2>С чего начнём?</h2>
      <div className="tour-games">
        {ids.map((i: number) => (
          <button
            key={i}
            aria-pressed={i === selected}
            onClick={() => select(i)}
          >
            <Art pic={i} />
            <span>
              <b>{actions[recommendations.indexOf(i)] || desc[i]}</b>
              <small>{names[i]}</small>
            </span>
            {i === selected && <Check />}
          </button>
        ))}
      </div>
      <div className="tour-order">
        <button
          onClick={() => {
            expand(!all);
            select(undefined);
          }}
        >
          {all ? "Рекомендации" : "Все 17 игр"}
        </button>
        {selected !== undefined && (
          <button className="primary" onClick={install}>
            Установить {names[selected]} за 0 DC
          </button>
        )}
      </div>
    </section>
  );
}
const hints = [
  "Выберите пустую клетку и введите цифру, которой нет в строке, столбце и квадрате.",
  "Выберите колбу, затем пустую колбу, чтобы перелить верхний цвет.",
  "Перетащите угол картинки на свободное место слева. Подведите к нему соседнюю деталь.",
  "Нажмите на клетку в центре. Число покажет, сколько мин рядом.",
  "Откройте две карточки. Запомните символы, если они разные.",
  "Поверните выделенную плитку. Соедините провода, чтобы провести ток от молнии.",
  "Нажмите на плитку рядом с пустой клеткой, чтобы сдвинуть её.",
  "Нажмите стрелку, чтобы сдвинуть все плитки. Одинаковые числа объединятся.",
  "Нажмите стрелку вправо для старта. Поверните перед стеной. Пробел ставит игру на паузу.",
  "Стрелки влево и вправо двигают фигуру. Нажмите ↑, чтобы её повернуть.",
  "Введите четыре разные цифры и нажмите «Проверить». Учитывайте подсказку об исключённых цифрах.",
  "Нажмите на зеркало на пути луча, чтобы изменить направление.",
  "Подойдите к ящику стрелками и толкните его к отмеченной клетке.",
  "Проведите линию между одинаковыми номерами, двигаясь по соседним клеткам.",
  "Нажмите на светящуюся клетку. Вместе с ней переключатся её соседи.",
  "Найдите клетку рядом со знаком равенства и поставьте такой же символ, как у соседа.",
  "Правой кнопкой поставьте ферзя в свободной области. Проверьте строку и столбец.",
];
export function FirstMove({ g, p, update }: any) {
  if (p.tour !== "play" || g.id !== p.tourGame || g.done || g.moves > 0)
    return null;
  return <Guide {...{ p, update }}>{hints[g.id]}</Guide>;
}
