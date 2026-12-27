import { chromium } from "playwright-core";
import { preview } from "vite";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const dir = mkdtempSync("src-tauri/target/hub-test-");
mkdirSync(dir + "/music");
const silence = Buffer.alloc(417 * 2400);
for (let i = 0; i < silence.length; i += 417)
  silence.set([255, 251, 144, 0], i);
writeFileSync(dir + "/music/Signal.mp3", silence);
writeFileSync(dir + "/music/Noise.mp3", silence);
writeFileSync(dir + "/DARKNET-2.5.0.exe", "MZ");
process.env.DARKNET_TEST = "1";
process.env.FACTION_HOST = "127.0.0.1";
const s = spawn(process.execPath, [resolve("faction-server.mjs")], {
  cwd: dir,
  stdio: ["ignore", "pipe", "inherit"],
});
let browser, app;
try {
  await Promise.race([
    once(s.stdout, "data"),
    once(s, "exit").then(() => {
      throw Error("Server failed");
    }),
  ]);
  browser = await chromium.launch({ channel: "chrome" });
  const admin = await browser.newPage();
  admin.setDefaultTimeout(4000);
  await admin.goto("http://127.0.0.1:14783");
  await admin.getByText(/DARKNET-2.5.0/).waitFor();
  await admin.fill("#eventName", "Тест");
  await admin.fill("#extra", "7");
  await admin.locator("button").first().click();
  await admin.getByText("Готово").waitFor();
  await Promise.all([
    admin.waitForResponse((r) => r.url().endsWith("/api")),
    admin.locator("button").last().click(),
  ]);
  assert.ok(readdirSync(dir + "/backups").length);
  app = await preview({
    preview: { host: "127.0.0.1", port: 4298, strictPort: true },
  });
  const pages = [];
  for (let i = 0, key; i < 2; i++) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.on("pageerror", (e) => console.log(e.message));
    page.setDefaultTimeout(5500);
    await page.exposeFunction("api", async (data) =>
      (
        await fetch("http://127.0.0.1:14782/factions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: data,
        })
      ).text(),
    );
    await page.addInitScript(() => {
      window.__TAURI_INTERNALS__ = {
        invoke: (cmd, { data }) => window.api(data),
      };
    });
    const btn = (name) => page.getByRole("button", { name, exact: true });
    await page.route("http://127.0.0.1:4782/radio/**", (route) =>
      route.continue({
        url: route.request().url().replace(":4782/", ":14782/"),
      }),
    );
    await page.goto("http://127.0.0.1:4298");
    await btn("Войти в систему").click();
    await btn("Разберусь сам").click();
    await page.getByTitle("Быстрые настройки").click();
    await page.locator(".os-popup").getByText("Группировка").click();
    await btn("Подключение").click();
    await page.getByLabel("IPv4 сервера").fill("127.0.0.1");
    await btn("Подключиться").click();
    await page.getByText("Доступна версия 2.5.0").waitFor();
    await page.getByTitle("Быстрые настройки").click();
    await page.locator(".os-popup").getByText("DARKHOME").click();
    await page.locator(".loft").waitFor();
    pages.push(page);
  }
  const [a, b] = pages;

  const click = (p, t) =>
    p.locator(".life").getByRole("button", { name: t, exact: true }).click();
  await a.screenshot({ path: "faction-home.png" });
  await click(a, "＋ Купить мебель");
  await a.screenshot({ path: "faction-items.png" });
  await click(a, "Купить · 95 кр.");
  await click(a, "Подтвердить");
  await a.locator(".life-confirm").waitFor({ state: "hidden" });
  await click(a, "Квартира");
  await a.locator(".life-row").filter({ hasText: "Аквариум" }).click();
  await click(a, "Место 1");
  await a.locator(".loft").getByRole("button", { name: "Аквариум" }).waitFor();
  await a.screenshot({ path: "faction-decor.png" });
  await b.getByLabel("Посетить квартиру").selectOption("1");
  await b.locator('.loft [aria-label="Аквариум"]').waitFor();
  for (const page of pages) {
    await page.getByTitle("Быстрые настройки").click();
    await page.locator(".os-popup").getByText("DARKWAVE").click();
    await click(page, "Слушать");
    await page.getByText("Пауза", { exact: true }).waitFor();
  }
  await click(a, "Заказать · 15 кр.");
  await b.getByText(/Далее · Signal/).waitFor();
  await a.screenshot({ path: "faction-wave.png" });
  console.log("Home purchase, placement, visit, radio and queue passed");
} finally {
  await browser?.close();
  await app?.close();
  s.kill();
}
