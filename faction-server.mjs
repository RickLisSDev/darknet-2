import { hub } from "./hub.mjs";
import { isIPv4 } from "node:net";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { newWorld, transact } from "./src/factions.mjs";
const db = new DatabaseSync(process.env.FACTION_DB || "factions.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS world(id INTEGER PRIMARY KEY, data TEXT NOT NULL)",
);
const load = db.prepare("SELECT data FROM world WHERE id=1");
const save = db.prepare("INSERT OR REPLACE INTO world VALUES(1,?)");
const host = process.argv[2] || process.env.FACTION_HOST || "127.0.0.1";
if (
  !isIPv4(host) ||
  !/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host)
)
  throw new Error("Enter a private LAN IPv4 address");
const service = hub(db);
// Amortize the durable SQLite commit across a short burst. Each requester sees
// only its own result, frozen before the next action. No reply before COMMIT.
const pending = [];
let timer;
function flush() {
  clearTimeout(timer);
  const batch = pending.splice(0);
  if (!batch.length) return;
  try {
    db.exec("BEGIN IMMEDIATE");
    const original = load.get()?.data;
    let raw = original,
      state = raw ? JSON.parse(raw) : newWorld();
    for (const job of batch) {
      try {
        const result = transact(state, job.input, service.config());
        job.reply = JSON.stringify(result);
        raw = JSON.stringify(state);
      } catch (error) {
        state = raw ? JSON.parse(raw) : newWorld();
        job.error = error;
      }
    }
    if (raw !== original) save.run(raw);
    db.exec("COMMIT");
    for (const j of batch)
      if (j.error) j.reject(j.error);
      else j.resolve(j.reply);
  } catch (error) {
    if (db.isTransaction) db.exec("ROLLBACK");
    for (const job of batch) job.reject(error);
  }
}
function dispatch(input) {
  if (input.vault) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const copy = service.process(input);
      db.exec("COMMIT");
      return JSON.stringify(copy);
    } catch (error) {
      if (db.isTransaction) db.exec("ROLLBACK");
      throw error;
    }
  }
  service.process(input);
  return new Promise((resolve, reject) => {
    pending.push({ input, resolve, reject });
    if (pending.length === 1) timer = setTimeout(flush, 3);
    if (pending.length >= 16) flush();
  });
}
createServer(async (req, res) => {
  if (service.serve(req, res)) return;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (
    req.url !== "/factions" ||
    req.method !== "POST" ||
    req.headers["content-type"] !== "application/json" ||
    req.headers.origin
  ) {
    res.writeHead(403).end("{}");
    return;
  }
  try {
    let body = "";
    req.setEncoding("utf8");
    for await (const part of req) {
      body += part;
      if (body.length > 12500000) throw Error("Запрос слишком большой");
    }
    const input = JSON.parse(body);
    res.end(await dispatch(input));
  } catch (error) {
    res.writeHead(400).end(
      JSON.stringify({
        error:
          error instanceof SyntaxError ? "Некорректный JSON" : error.message,
      }),
    );
  }
}).listen(process.env.DARKNET_TEST === "1" ? 14782 : 4782, host, () =>
  console.log("DARKNET • " + host + " • 4782"),
);
