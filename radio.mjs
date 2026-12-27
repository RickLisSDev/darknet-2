import { createReadStream, existsSync, readdirSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const key = (x) => createHash("sha256").update(x).digest("hex").slice(0, 20);
// MPEG Layer III frame lengths, including VBR streams.
export function duration(b) {
  let p =
    b.toString("ascii", 0, 3) === "ID3"
      ? 10 + [6, 7, 8, 9].reduce((n, i) => n * 128 + (b[i] & 127), 0)
      : 0;
  let time = 0;
  while (p + 4 <= b.length) {
    const h = b[p + 1],
      ver = (h >> 3) & 3,
      idx = b[p + 2] >> 4;
    const rate =
      [44100, 48000, 32000][(b[p + 2] >> 2) & 3] /
      (ver === 3 ? 1 : ver === 2 ? 2 : 4);
    const kb = (
      ver === 3
        ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
        : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
    )[idx];
    if (b[p] !== 255 || (h & 230) !== 226 || ver === 1 || !rate || !kb) {
      p++;
      continue;
    }
    const bytes =
      Math.floor(((ver === 3 ? 144000 : 72000) * kb) / rate) +
      ((b[p + 2] >> 1) & 1);
    if (p + bytes > b.length) break;
    time += (ver === 3 ? 1152 : 576) / rate;
    p += bytes;
  }
  return Math.round(time * 1000);
}
export function library() {
  let stations = [],
    files = new Map(),
    busy = false;
  async function scan() {
    if (busy) return;
    busy = true;
    try {
      const next = [],
        index = new Map();
      if (existsSync("music")) {
        const dirs = [
          "",
          ...readdirSync("music", { withFileTypes: true })
            .filter((x) => x.isDirectory())
            .map((x) => x.name)
            .sort()
            .slice(0, 12),
        ];
        for (const folder of dirs) {
          const path = "music/" + (folder ? folder + "/" : ""),
            tracks = [];
          const entries = readdirSync(path, { withFileTypes: true })
            .filter((x) => x.isFile())
            .map((x) => x.name)
            .sort();
          for (const f of entries
            .filter((n) => /\.mp3$/i.test(n))
            .slice(0, 120)) {
            const file = path + f,
              st = statSync(file);
            if (st.size > 80000000) continue;
            const id = key(file + st.mtimeMs + st.size);
            const ms = files.get(id)?.ms ?? duration(await readFile(file));
            if (ms < 1000) continue;
            const img = entries.find((x) =>
              [f.slice(0, -4), "cover"].some(
                (base) => x === base + ".jpg" || x === base + ".png",
              ),
            );
            const cover = img ? key(path + img) : null;
            if (img)
              index.set(cover, {
                file: path + img,
                type: img.endsWith(".png") ? "image/png" : "image/jpeg",
              });
            index.set(id, { file, ms, type: "audio/mpeg" });
            tracks.push({ id, title: f.slice(0, -4), ms, cover });
          }
          if (tracks.length)
            next.push({ id: key(path), name: folder || "DARKWAVE", tracks });
        }
      }
      files = index;
      stations = next;
    } catch (e) {
      console.error("Radio:", e.message);
    } finally {
      busy = false;
    }
  }
  scan();
  setInterval(scan, 30000).unref();
  return {
    list: () => stations,
    serve(req, res) {
      if (!req.url.startsWith("/radio/")) return false;
      const f = files.get(req.url.slice(7));
      res.setHeader("Access-Control-Allow-Origin", "*");
      if (!f || !existsSync(f.file) || !["GET", "HEAD"].includes(req.method)) {
        res.writeHead(404).end();
        return true;
      }
      const size = statSync(f.file).size,
        match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
      const start = match ? +match[1] : 0,
        end = Math.min(size - 1, match?.[2] ? +match[2] : size - 1);
      if (end < start) {
        res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
        return true;
      }
      if (match)
        res.setHeader(
          "Content-Range",
          "bytes " + start + "-" + end + "/" + size,
        );
      res.writeHead(match ? 206 : 200, {
        "Accept-Ranges": "bytes",
        "Content-Type": f.type,
        "Content-Length": end - start + 1,
      });
      if (req.method === "HEAD") res.end();
      else {
        const stream = createReadStream(f.file, { start, end });
        res.on("close", () => stream.destroy());
        stream.on("error", () => res.destroy()).pipe(res);
      }
      return true;
    },
  };
}
