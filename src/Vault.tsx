import React, { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { validate } from "./profile";
const bytes = new TextEncoder();
const hex = (v: ArrayBuffer) =>
  Array.from(new Uint8Array(v), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
const path = (host: string, login: string) =>
  "darknet.vault." + host + "/" + login;
const read = (k: string) => JSON.parse(localStorage.getItem(k) || "null");
async function transfer(host: string, key: string, payload?: any, rev = 0) {
  if (!/^[a-f0-9]{64}$/.test(key)) throw Error("Нужен ключ из 64 символов");
  const raw = Uint8Array.from(key.match(/../g)!, (x) => parseInt(x, 16));
  const id = hex(await crypto.subtle.digest("SHA-256", raw));
  const aes = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  let data = "";
  if (payload) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const out = new Uint8Array(
      await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        aes,
        bytes.encode(JSON.stringify(payload)),
      ),
    );
    data = hex(iv.buffer);
    for (let i = 0; i < out.length; i += 30000)
      data += btoa(String.fromCharCode(...out.subarray(i, i + 30000)));
  }
  if (data.length > 12000000)
    throw Error(
      "Копия слишком большая. Используйте локальный экспорт профиля.",
    );
  const result = JSON.parse(
    await invoke<string>("faction_request", {
      host,
      data: JSON.stringify({
        id,
        vault: payload ? "write" : "read",
        data,
        rev,
      }),
    }),
  );
  if (result.error) throw Error(result.error);
  if (!result.rev) throw Error("Обновите сервер");
  if (payload) return result.rev;
  const iv = Uint8Array.from(result.data.slice(0, 24).match(/../g), (x: any) =>
    parseInt(x, 16),
  );
  const encrypted = Uint8Array.from(atob(result.data.slice(24)), (x) =>
    x.charCodeAt(0),
  );
  const decoded = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    aes,
    encrypted,
  );
  return { ...JSON.parse(new TextDecoder().decode(decoded)), rev: result.rev };
}
const saving = new Set<string>();
export async function upload(p: any, login: string, manual = false) {
  const host = localStorage.getItem("darknet.factionServer");
  if (!host) return;
  const k = path(host, login),
    old = read(k);
  if (!manual && !old?.auto) return;
  if (saving.has(k)) throw Error("Сохранение уже идёт");
  saving.add(k);
  try {
    const key =
      old?.key || hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
    const token = localStorage.getItem(
      "darknet.factionKey." + host + "/" + login,
    );
    if (!token) throw Error("Дождитесь подключения к серверу");
    const rev = await transfer(host, key, { p, login, token }, old?.rev);
    localStorage.setItem(
      k,
      JSON.stringify({
        key,
        rev,
        time: Date.now(),
        auto: manual || !!read(k)?.auto,
      }),
    );
  } finally {
    saving.delete(k);
  }
}
export function Vault({ host, login, p, apply, release, connected }: any) {
  const k = path(host, login),
    v = read(k);
  const [key, set] = useState(""),
    [status, msg] = useState(""),
    [busy, wait] = useState(false),
    [visible, toggle] = useState(false),
    [copy, preview] = useState<any>();
  async function run(fn: () => Promise<any>) {
    wait(true);
    msg("Обмен с сервером…");
    try {
      msg(await fn());
    } catch (e) {
      msg(String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="ops">
      {release && (
        <article>
          <h3>
            Доступна версия {release.version}{" "}
            {release.size
              ? " · " + (release.size / 1048576).toFixed(1) + " МБ"
              : ""}
          </h3>
          <p>
            Сверьте SHA-256 с администратором перед запуском. HTTP не
            подтверждает источник файла.
          </p>
          <code>{release.hash}</code>
          <button
            onClick={() =>
              navigator.clipboard
                .writeText(release.hash)
                .then(() => msg("Контрольная сумма скопирована"))
                .catch(() => msg("Выделите сумму вручную"))
            }
          >
            Скопировать SHA-256
          </button>
          <button
            disabled={busy}
            onClick={() =>
              run(async () =>
                (await invoke("download_release", { host, hash: release.hash }))
                  ? "Файл сохранён"
                  : "Отменено",
              )
            }
          >
            Скачать отдельный EXE
          </button>
        </article>
      )}
      {connected && (
        <article>
          <h3>Серверная копия</h3>
          <p>
            Копия включает весь профиль и доступ к группировке. Сохраните ключ
            отдельно и никому не передавайте. После первой загрузки копия
            обновляется каждую минуту.
          </p>
          {v && (
            <>
              <p>
                Версия {v.rev} · {new Date(v.time).toLocaleString("ru")} ·{" "}
                {v.auto ? "Автоматически" : "Пауза"}
              </p>
              <button onClick={() => toggle(!visible)}>
                {visible ? "Скрыть" : "Показать ключ"}
              </button>
              {visible && (
                <input
                  readOnly
                  value={v.key}
                  onFocus={(e) => e.target.select()}
                />
              )}
              {v.auto && (
                <button
                  disabled={busy}
                  onClick={() => {
                    localStorage.setItem(
                      k,
                      JSON.stringify({ ...v, auto: false }),
                    );
                    msg(
                      "Автосохранение отключено " +
                        new Date().toLocaleTimeString(),
                    );
                  }}
                >
                  Отключить автокопии
                </button>
              )}
            </>
          )}
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await upload(p, login, true);
                return "Копия создана. Сохраните ключ.";
              })
            }
          >
            Сохранить на сервер
          </button>
        </article>
      )}
      <article>
        <h3>Продолжить на этом ПК</h3>
        <p>Используйте тот же логин и фракцию. Закройте игру на другом ПК.</p>
        <input
          type="password"
          placeholder="Личный ключ"
          value={key}
          onChange={(e) => {
            set(e.target.value.trim());
            preview(null);
          }}
        />
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              const a = await transfer(host, key || v?.key);
              validate(a.p);
              if (a.login !== login || a.p.faction !== p.faction || !a.token)
                throw Error("Не совпадают логин или фракция");
              preview(a);
              return "Проверьте данные перед заменой";
            })
          }
        >
          Проверить копию
        </button>
        {copy && (
          <button
            disabled={busy}
            onClick={() => {
              if (saving.has(k)) return msg("Дождитесь сохранения");
              localStorage.setItem(
                "darknet.factionKey." + host + "/" + login,
                copy.token,
              );
              localStorage.setItem(
                k,
                JSON.stringify({
                  rev: copy.rev,
                  key: key || v.key,
                  time: Date.now(),
                  auto: true,
                }),
              );
              localStorage.setItem("darknet.factionServer", host);
              apply(copy.p);
            }}
          >
            Заменить местный прогресс · {copy.login} · {copy.p.xp} XP ·{" "}
            {copy.p.credits} DC
          </button>
        )}
      </article>
      <p role="status">{status}</p>
    </div>
  );
}
