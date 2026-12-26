import { Floppy } from "./Floppy";
import React, { useState } from "react";
import { Upload, Trophy } from "lucide-react";
import { time } from "./Play";
import { download, readRecords } from "./exchange";
export function Exchange({ p, login, names, importDisk, update }: any) {
  const [message, show] = useState("");
  const [saving, setSaving] = useState(false);
  async function saveAs(data: unknown, filename: string) {
    setSaving(true);
    try {
      show(
        (await download(data, filename))
          ? "Файл сохранён"
          : "Сохранение отменено",
      );
    } catch (error) {
      show(String(error));
    } finally {
      setSaving(false);
    }
  }
  const personal = p.stats
    .map(({ best, score, wins }: any, id: number) => ({
      id,
      best,
      score,
      wins,
    }))
    .filter((v: any) => v.wins || v.score);
  async function load(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 8_000_000) throw new Error("Файл слишком большой");
      const data = JSON.parse(await file.text());

      const { author, records } = readRecords(data);
      if (author === login) throw new Error("Это рекорды текущего игрока");
      p.friends[author] = records;
      update();
      show("Рекорды добавлены");
    } catch (e) {
      show(e instanceof Error ? e.message : "Не удалось прочитать файл");
    }
  }
  return (
    <div className="file-manager">
      <Floppy {...{ p, names, login, update }} apply={importDisk} />
      <section className="panel">
        <h2>
          <Trophy /> Рекорды
        </h2>
        <div className="row">
          <button
            disabled={saving || !personal.length}
            onClick={() =>
              saveAs(
                {
                  format: "darknet-records",
                  version: 1,
                  author: login,
                  records: personal,
                },
                `records-${login}.dnrecords`,
              )
            }
          >
            Экспорт рекордов
          </button>
          <label className="file-input">
            <Upload size={16} /> Импорт рекордов
            <input type="file" accept=".dnrecords" onChange={(e) => load(e)} />
          </label>
        </div>
        <p>
          Импортированные результаты хранятся отдельно. Они не проверяются
          сервером.
        </p>
        {Object.entries<any[]>(p.friends).map(([author, records]) => (
          <details key={author}>
            <summary>
              {author} · {records.length} игр
            </summary>
            {records.map((v, i) => (
              <p key={i}>
                {names[v.id]} · {v.wins} побед · {v.best ? time(v.best) : "—"} ·{" "}
                {v.score} очков
              </p>
            ))}
            <button
              onClick={() => {
                delete p.friends[author];
                update();
              }}
            >
              Убрать из списка
            </button>
          </details>
        ))}
      </section>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
