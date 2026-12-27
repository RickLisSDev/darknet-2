import { chromium } from "playwright-core";
import { preview } from "vite";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const dir = mkdtempSync("src-tauri/target/hub-test-");
mkdirSync(dir + "/music");
writeFileSync(dir + "/DARKNET-2.4.0.exe", "MZ");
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
  await admin.getByText(/DARKNET-2.4.0/).waitFor();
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
  for (let i = 0, key; i < 2; i++) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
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
    await page.goto("http://127.0.0.1:4298");
    await btn("Войти в систему").click();
    await btn("Разберусь сам").click();
    await page.getByTitle("Быстрые настройки").click();
    await page.locator(".os-popup").getByText("Группировка").click();
    await btn("Подключение").click();
    await page.getByLabel("IPv4 сервера").fill("127.0.0.1");
    if (!i) {
      await btn("Подключиться").click();
      await page.getByText("Доступна версия 2.4.0").waitFor();
      await btn("Сохранить на сервер").click();
      await btn("Показать ключ").click();
      key = await page.locator(".ops input[readonly]").inputValue();
      assert.equal(key.length, 64);
    } else {
      await page.getByPlaceholder("Личный ключ").fill(key);
      await btn("Проверить копию").click();
      await page.getByRole("button", { name: /Заменить местный/ }).click();
      await page.locator(".guild").waitFor({ state: "hidden" });
    }
    await page.close();
  }
  console.log(
    "Admin, event, backup, update discovery and encrypted transfer across two browser profiles passed",
  );
} finally {
  await browser?.close();
  await app?.close();
  s.kill();
}
