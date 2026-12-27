import { FactionChoice } from "./FactionPanel";
import React, { useEffect, useState } from "react";
import {
  Terminal,
  UserRound,
  KeyRound,
  ArrowRight,
  Check,
  Plus,
  ChevronLeft,
} from "lucide-react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { browserProfiles } from "./browser-accounts";
import { backgrounds } from "./wallpapers";
export function Login({
  enter,
}: {
  enter: (login: string, create: boolean, faction: number) => Promise<void>;
}) {
  const [profiles, list] = useState<string[] | null>(null),
    [login, select] = useState("operator"),
    [create, mode] = useState(false),
    [faction, pick] = useState(0),
    [draft, type] = useState(""),
    [error, fail] = useState(""),
    [step, set] = useState(-1),
    [retry, reload] = useState(0);
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const values = isTauri()
          ? await invoke<string[]>("list_profiles")
          : browserProfiles();
        if (!live) return;
        const last = localStorage.getItem("darknet.lastProfile");
        select(
          last && values.includes(last) ? last : (values[0] ?? "operator"),
        );
        list(values);
      } catch {
        if (live) fail("Не удалось загрузить список профилей");
      }
    }
    load();
    return () => {
      live = false;
    };
  }, [retry]);
  const id = create ? draft.trim().toLowerCase() : login,
    busy = step >= 0,
    done = step >= id.length + 10,
    dots = Math.max(0, step - id.length);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!profiles || busy) return;
    if (create && profiles.includes(id)) {
      fail("Этот логин уже занят");
      return;
    }
    fail("");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));
    if (!reduced) {
      set(0);
      await delay(110);
      for (let i = 1; i <= id.length; i++) {
        set(i);
        await delay(Math.min(72, 650 / id.length));
      }
      await delay(140);
      for (let i = 1; i < 10; i++) {
        set(id.length + i);
        await delay(49);
      }
    }
    set(id.length + 10);
    await delay(reduced ? 80 : 340);
    try {
      await enter(id, create || !profiles.length, faction);
    } catch (e) {
      fail(e instanceof Error ? e.message : String(e));
      set(-1);
    }
  }
  return (
    <div
      className="login-screen"
      style={{
        backgroundImage:
          "linear-gradient(90deg,#050918f7 0%,#080d20dd 34%,#0b13232b 76%),url(" +
          backgrounds[0] +
          ")",
      }}
    >
      <form onSubmit={submit} className="access">
        <div className="login-brand">
          <Terminal /> DARKNET <span>OS 3.0</span>
        </div>
        <h1>{create && !busy ? "Новый профиль" : "Вход в систему"}</h1>
        {create && !busy ? (
          <label>
            Логин
            <input
              autoFocus
              autoComplete="off"
              required
              maxLength={24}
              pattern="[a-zA-Z0-9_.\-]{3,24}"
              title="От 3 до 24 латинских букв, цифр или знаков . _ -"
              value={draft}
              onChange={(e) => type(e.target.value)}
            />
          </label>
        ) : (
          <div className="account-row">
            <UserRound />
            Профиль
            <select
              aria-label="Профиль"
              disabled={busy || !profiles}
              value={id}
              onChange={(e) => {
                select(e.target.value);
                fail("");
              }}
            >
              {(create ? [id] : profiles?.length ? profiles : ["operator"]).map(
                (v) => (
                  <option key={v}>{v}</option>
                ),
              )}
            </select>
          </div>
        )}
        {profiles && !busy && (create || profiles.length === 0) && (
          <FactionChoice value={faction} onChange={pick} />
        )}
        <div className="boot-lines" aria-hidden="true">
          <div className={busy && step <= id.length ? "typing" : ""}>
            <Terminal />
            login<span>{busy ? id.slice(0, step) : ""}</span>
            {dots > 0 && <Check />}
          </div>
          <div className={dots > 0 && !done ? "typing" : ""}>
            <KeyRound />
            pass<span>{"•".repeat(dots)}</span>
            {done && <Check />}
          </div>
          <div className="boot-progress">
            <i
              style={{
                width: busy ? (step / (id.length + 10)) * 100 + "%" : "0%",
              }}
            />
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        {!profiles && error ? (
          <button
            type="button"
            onClick={() => {
              fail("");
              reload(retry + 1);
            }}
          >
            Повторить
          </button>
        ) : (
          <button className="primary" disabled={!profiles || busy}>
            {done ? <Check /> : <ArrowRight />}
            <span aria-live="polite">
              {done
                ? "Доступ разрешён"
                : busy
                  ? "Подключение…"
                  : create
                    ? "Зарегистрироваться"
                    : "Войти в систему"}
            </span>
          </button>
        )}
        <button
          type="button"
          className="alternate"
          disabled={!profiles || busy}
          onClick={() => {
            mode(!create);
            fail("");
          }}
        >
          {create ? <ChevronLeft /> : <Plus />}
          {create ? "Вернуться ко входу" : "Создать аккаунт"}
        </button>
      </form>
    </div>
  );
}
