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
    // No await inside the transaction. Concurrent purchases are serialized.
    db.exec("BEGIN IMMEDIATE");
    try {
      const raw = load.get()?.data;
      const state = raw ? JSON.parse(raw) : newWorld();
      const result =
        service.process(input) || transact(state, input, service.config());
      const next = JSON.stringify(state);
      if (raw !== next) save.run(next);
      db.exec("COMMIT");
      res.end(JSON.stringify(result));
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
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
