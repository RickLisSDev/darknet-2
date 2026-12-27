import { library } from "./radio.mjs";
const adminPort = process.env.DARKNET_TEST === "1" ? 14783 : 4783;
import { createServer } from "node:http";
import { randomUUID, createHash } from "node:crypto";
import {
  existsSync,
  readFileSync,
  readdirSync,
  createReadStream,
  statSync,
  mkdirSync,
} from "node:fs";
import { backup } from "node:sqlite";
export function hub(db) {
  const radio = library();
  db.exec(
    "CREATE TABLE IF NOT EXISTS vault(id TEXT PRIMARY KEY, rev INTEGER, data TEXT);CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY,data TEXT)",
  );
  let config = JSON.parse(
    db.prepare("SELECT data FROM settings WHERE id=1").get()?.data ||
      '{"extra":0,"event":"","track":""}',
  );
  let release = null,
    stamp = "";
  function scan() {
    const file = readdirSync(".")
      .filter((f) => /^DARKNET-\d+\.\d+\.\d+\.exe$/.test(f))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
      .pop();
    const marker = file
      ? file + statSync(file).mtimeMs + ":" + statSync(file).size
      : "";
    if (stamp === marker) return;
    release = file
      ? {
          file,
          size: statSync(file).size,
          version: file.slice(8, -4),
          hash: createHash("sha256").update(readFileSync(file)).digest("hex"),
        }
      : null;
    stamp = marker;
  }
  scan();
  setInterval(() => {
    try {
      scan();
    } catch (e) {
      console.error(e.message);
    }
  }, 60000).unref();
  const tracks = () =>
    existsSync("music")
      ? readdirSync("music").filter((f) => /\.mp3$/i.test(f))
      : [];
  async function snapshot() {
    mkdirSync("backups", { recursive: true });
    await backup(
      db,
      "backups/" + new Date().toISOString().replaceAll(":", "-") + ".sqlite",
    );
  }
  if (process.env.FACTION_DB !== ":memory:") {
    setInterval(() => snapshot().catch(console.error), 86400000).unref();
    const secret = randomUUID();
    createServer(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Frame-Options", "DENY");
      const origin = "http://127.0.0.1:" + adminPort;
      if (
        req.headers.host !== "127.0.0.1:" + adminPort ||
        (req.headers.origin && req.headers.origin !== origin)
      )
        return res.writeHead(403).end();
      try {
        if (req.method === "GET" && req.url === "/")
          return res
            .setHeader("Content-Type", "text/html; charset=utf-8")
            .end(
              readFileSync(
                new URL("./admin.html", import.meta.url),
                "utf8",
              ).replace("ADMIN_TOKEN", secret),
            );
        if (req.headers["x-admin"] !== secret) return res.writeHead(403).end();
        if (req.method === "POST") {
          let body = "";
          for await (const b of req) {
            body += b;
            if (body.length > 2000) throw Error();
          }
          const v = JSON.parse(body);
          if (v.backup) await snapshot();
          else {
            if (
              !Number.isInteger(v.extra) ||
              v.extra < 0 ||
              v.extra > 50 ||
              typeof v.event !== "string" ||
              v.event.length > 100 ||
              (v.track && !tracks().includes(v.track))
            )
              throw Error();
            config = { event: v.event, extra: v.extra, track: v.track || "" };
            db.prepare("INSERT OR REPLACE INTO settings VALUES(1,?)").run(
              JSON.stringify(config),
            );
            scan();
          }
        }
        const world = JSON.parse(
          db.prepare("SELECT data FROM world WHERE id=1").get()?.data || "{}",
        );
        res.end(
          JSON.stringify({
            config,
            tracks: tracks(),
            release,
            stations: radio.list().map((x) => [x.name, x.tracks.length]),
            online:
              world.members?.filter((x) => Date.now() - x.seen < 45000)
                .length || 0,
            lots: world.life?.lots.length || 0,
            players: world.members?.length || 0,
            copies: db.prepare("SELECT COUNT(*) AS n FROM vault").get().n,
          }),
        );
      } catch {
        res.writeHead(400).end();
      }
    })
      .on("error", console.error)
      .listen(adminPort, "127.0.0.1");
  }
  const buckets = new Map();
  return {
    config: () => ({ ...config, release, stations: radio.list() }),
    serve(req, res) {
      if (radio.serve(req, res)) return true;
      const file =
        req.url === "/release"
          ? release?.file
          : req.url.startsWith("/music?") && tracks().includes(config.track)
            ? "music/" + config.track
            : null;
      if (!file || !existsSync(file) || req.method !== "GET") return false;
      res.writeHead(200, {
        "Content-Type": req.url.startsWith("/music?")
          ? "audio/mpeg"
          : "application/octet-stream",
        "Content-Length": statSync(file).size,
      });
      createReadStream(file)
        .on("error", () => res.destroy())
        .pipe(res);
      return true;
    },
    process(input) {
      const { vault, id, data, rev, token, stats } = input;
      if (vault) {
        if (typeof id !== "string") throw Error("Неверный ключ");
        if (!/^[a-f0-9]{64}$/.test(id)) throw Error("Неверный ключ");
        const old = db.prepare("SELECT rev,data FROM vault WHERE id=?").get(id);
        if (vault === "read") {
          if (!old) throw Error("Копия не найдена");
          return old;
        }
        if (
          vault !== "write" ||
          typeof data !== "string" ||
          data.length > 12000000 ||
          !Number.isSafeInteger(rev) ||
          rev !== (old?.rev || 0)
        )
          throw Error("Версия изменилась. Сначала восстановите свежую копию.");
        db.prepare("INSERT OR REPLACE INTO vault VALUES(?,?,?)").run(
          id,
          rev + 1,
          data,
        );
        return { rev: rev + 1 };
      }
      if (!Array.isArray(stats) || stats.length !== 17)
        throw Error("Нет статистики");
      const now = Date.now(),
        prev = buckets.get(token);
      if (prev && now - prev.start < 60000) {
        if (++prev.requests > 150) throw Error("Слишком частые запросы");
      } else buckets.set(token, { start: now, requests: 1 });
    },
  };
}
