import React, {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Radio, Play, Pause } from "lucide-react";
let player: HTMLAudioElement | undefined,
  ctx: AudioContext | undefined,
  analyser: AnalyserNode | undefined;
let current = "",
  active = false,
  issue = "",
  host = "",
  epoch = 0,
  stations: any[] = [],
  version = 0,
  account: any,
  muted = false;
const watchers = new Set<() => void>();
function paint() {
  version++;
  watchers.forEach((f) => f());
}
function subscribe(f: () => void) {
  watchers.add(f);
  return () => {
    watchers.delete(f);
  };
}
function useAudio() {
  useSyncExternalStore(subscribe, () => version);
}
const station = () => stations.find((x) => x.id === current) || stations[0];
const track = () =>
  station()?.tracks.find((v: any) => v.id === station()?.track);
const url = (id: string) => "http://" + host + ":4782/radio/" + id;
function align() {
  const s = station(),
    t = track();
  if (!player || !s || !t || !active || !player.readyState) return;
  const sec = Math.max(0, (Date.now() + epoch - s.start) / 1000);
  if (sec < t.ms / 1000 && Math.abs(player.currentTime - sec) > 1.5)
    player.currentTime = sec;
}
function tune() {
  if (!player) return;
  if (!active || !track() || !host) {
    player.pause();
    return;
  }
  const src = url(track().id);
  if (
    player.src !== src ||
    (player.ended && Date.now() + epoch - station().start < track().ms)
  )
    player.src = src;
  align();
  if (player.paused && !player.ended)
    player.play().catch(() => {
      if (player?.src === src && active) {
        issue = "Эфир недоступен. Проверьте сеть и нажмите воспроизведение.";
        active = false;
        paint();
      }
    });
}
export function audioState(profile: any, panic = false) {
  if (account !== profile) {
    active = false;
    current = "";
    host = "";
    stations = [];
    account = profile;
    issue = "";
    if (player) {
      player.pause();
      player.removeAttribute("src");
      player.load();
    }
    paint();
  }
  muted = panic;
  if (player) player.volume = muted ? 0 : (profile?.volume || 0) / 100;
}
export function broadcast(data: any, h: string) {
  if (host !== h) {
    active = false;
    host = h;
    current = "";
  }
  epoch = data.now - Date.now();
  stations = data.radio || [];
  tune();
  paint();
}
function toggle() {
  if (!track()) return;
  if (!player) {
    player = new Audio();
    player.crossOrigin = "anonymous";
    player.onloadedmetadata = align;
    player.onended = () => {
      if (active)
        setTimeout(() => window.dispatchEvent(new Event("wave-ended")), 250);
    };
    player.onerror = () => {
      if (active) {
        active = false;
        issue = "Ошибка загрузки трека";
        paint();
      }
    };
    ctx = new AudioContext();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    ctx
      .createMediaElementSource(player)
      .connect(analyser)
      .connect(ctx.destination);
  }
  if (ctx?.state === "suspended") void ctx.resume();
  player.volume = muted ? 0 : (account?.volume || 0) / 100;
  active = !active;
  issue = "";
  tune();
  paint();
}
export function MiniWave({ launch }: any) {
  useAudio();
  return (
    <>
      <button title={track()?.title || "DARKWAVE"} onClick={() => launch(39)}>
        <Radio size={16} />
      </button>
      {track() && (
        <button
          title={active ? "Пауза эфира" : "Слушать эфир"}
          onClick={toggle}
        >
          {active ? <Pause size={15} /> : <Play size={15} />}
        </button>
      )}
    </>
  );
}
function Spectrum() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let id = 0;
    const b = new Uint8Array(64),
      g = canvas.current!.getContext("2d")!;
    function draw() {
      g.clearRect(0, 0, 320, 66);
      if (analyser && active) analyser.getByteFrequencyData(b);
      else b.fill(0);
      b.forEach((v, i) => {
        g.fillStyle = i < 32 ? "#55f2d8" : "#b6a2ff";
        g.fillRect(i * 5, 66, 3, -Math.max(2, v / 4));
      });
      id = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(id);
  }, []);
  return <canvas width={320} height={66} ref={canvas} />;
}
export function Wave({ data, refresh, busy }: any) {
  useAudio();
  const s = station(),
    t = track();
  const [now, set] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  if (!s || !t)
    return (
      <div className="life">
        <h2>DARKWAVE</h2>
        <p>
          {host
            ? "Станций пока нет. Добавьте MP3 в папку music на сервере. Каждая подпапка станет отдельной станцией."
            : "Подключитесь к серверу в разделе «Группировка → Подключение»."}
        </p>
      </div>
    );
  const act = (op: string, id: string) =>
    refresh({
      type: "life",
      revision: data.home.revision,
      op,
      station: s.id,
      id,
    });
  const sec = Math.max(0, Math.floor((now + epoch - s.start) / 1000));
  return (
    <div className="life">
      <header>
        <h2>DARKWAVE</h2>
        <strong>{data.home.coins} кр.</strong>
      </header>
      <div className="f-tabs">
        {stations.map((x) => (
          <button
            key={x.id}
            aria-pressed={x === s}
            onClick={() => {
              current = x.id;
              tune();
              paint();
            }}
          >
            {x.name}
          </button>
        ))}
      </div>
      <div className="wave-now">
        {t.cover ? (
          <img src={url(t.cover)} alt={t.title} />
        ) : (
          <div className="record">DW</div>
        )}
        <div>
          <small>{s.name} / ПРЯМОЙ ЭФИР</small>
          <h2>{t.title}</h2>
          <Spectrum />
          <progress value={sec} max={t.ms / 1000} />
          <button onClick={toggle}>{active ? "Пауза" : "Слушать"}</button>{" "}
          {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")} {issue}
        </div>
      </div>
      <h3>
        Далее ·{" "}
        {s.queue
          .map((id: string) => s.tracks.find((v: any) => v.id === id)?.title)
          .join(" → ") || "по голосованию"}
      </h3>
      <p>
        Заказы идут первыми. Голосовать можно бесплатно один раз за трек в
        эфире. Новый выбор заменяет прежний.
      </p>
      {s.tracks.map((v: any) => (
        <article className="f-item" key={v.id}>
          <b>{v.title}</b>
          {v.id === t.id ? (
            <small>В эфире</small>
          ) : (
            <>
              <button
                disabled={busy || s.vote === v.id}
                onClick={() => act("vote", v.id)}
              >
                Голос · {s.votes.filter((id: string) => id === v.id).length}
              </button>
              <button
                disabled={
                  busy || s.queue.includes(v.id) || data.home.coins < 15
                }
                onClick={() => act("queue", v.id)}
              >
                Заказать · 15 кр.
              </button>
            </>
          )}
        </article>
      ))}
    </div>
  );
}
