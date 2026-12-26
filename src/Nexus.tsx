import React from "react";
export function mission(date: string, library: number[]) {
  const games = [...library].sort((a, b) => a - b);
  return (
    games[(Math.floor(Date.parse(date) / 86400000) + 2) % games.length] ?? -1
  );
}
export function speak(p: any, msg: string) {
  p.messages.unshift(msg);
  p.messages.length = Math.min(25, p.messages.length);
  p.toast = Date.now() + 6500;
}
export function greet(p: any, h: number) {
  speak(
    p,
    (h < 6
      ? "Ночная смена? Город ещё не спит"
      : h < 12
        ? "Доброе утро"
        : h < 18
          ? "Добрый день"
          : "Добрый вечер") +
      ", " +
      (p.name || "Operator") +
      "! " +
      (p.history.length
        ? "Продолжим восстанавливать сеть?"
        : "Я NEXUS. Начнём с порта?"),
  );
}
export function Nexus({ p, launch, names, stage, date, update }: any) {
  let i = mission(date, p.library),
    done = p.quest === date;
  return (
    <div className="nexus">
      <div className="face">
        <i />
        <i />
      </div>
      <b>NEXUS　/　Локальный помощник</b>
      <p>{p.messages[0]}</p>
      <div className="panel">
        <b>Миссия дня · 60 DC</b>
        <p>
          {i < 0
            ? "Установите игру, чтобы получить задание."
            : "Победите в " + names[i] + " до полуночи."}
        </p>
        <button disabled={done} onClick={() => launch(i < 0 ? 14 : 20 + i)}>
          {done
            ? "Выполнено · награда получена"
            : i < 0
              ? "В магазин"
              : "Начать миссию"}
        </button>
      </div>
      <div className="row">
        <button
          onClick={() => {
            speak(
              p,
              [
                "Диспетчер скрыл карту тоннелей в трёх фрагментах. Восстанови первый сектор.",
                "В архиве нашли запись с голосом инженера. Он ещё жив.",
                "До аварии я управлял фабрикой. Теперь только слышу её сигналы.",
                "Маяк на башне повторяет мой идентификатор. Кто-то меня ищет.",
                "В ядре хранится мой резервный модуль. Верни город в сеть.",
                "Я снова слышу все районы. Теперь мы можем просто играть.",
              ][stage],
            );
            update();
          }}
        >
          Что с городом?
        </button>
        <button
          onClick={() => {
            speak(
              p,
              [
                "Если колбы закончатся, у нас останется чайник.",
                "Я проверил прогноз. В городе опять пиксельный дождь.",
                "Я попытался собрать пазл за тебя, но у меня нет мышки.",
              ][Math.floor(Math.random() * 3)],
            );
            update();
          }}
        >
          Пошути
        </button>
        <button
          onClick={() => {
            p.quiet = !p.quiet;
            update();
          }}
        >
          {p.quiet ? "Включить реплики" : "Скрыть всплывающие реплики"}
        </button>
      </div>
      <h3>Журнал</h3>
      {p.messages.slice(1).map((m: string, i: number) => (
        <p key={i}>{m}</p>
      ))}
    </div>
  );
}
