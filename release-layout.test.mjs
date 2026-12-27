import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4293, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const [w, h, steps] of [
    [1366, 768, [125, 100]],
    [1093, 530, [100]],
    [1280, 720, [100]],
    [1920, 1080, [100, 125, 150]],
    [2560, 1440, [100, 125, 150]],
    [3840, 2160, [150, 200]],
  ]) {
    for (const percent of steps) {
      const size = {
        width: Math.round((w * 100) / percent),
        height: Math.round((h * 100) / percent),
      };
      const page = await browser.newPage({
        viewport: size,
        deviceScaleFactor: percent / 100,
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(5000);
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto("http://127.0.0.1:4293");
      await page.getByRole("button", { name: "Войти в систему" }).click();
      await page.getByRole("button", { name: "Разберусь сам" }).click();
      const start = page.locator(".brand");
      await start.click();
      const names = await page.locator(".launcher button").allTextContents();
      assert.equal(names.length, 22);
      const screens =
        (percent === 125 && w === 1366) || (w === 1920 && percent === 100)
          ? names
          : [
              "DARKCHAT",
              "DARKHOME",
              "Профиль",
              "Настройки",
              "Магазин",
              "Персонализация",
            ];
      for (const name of screens) {
        const item = page
          .locator(".launcher")
          .getByRole("button", { name: name.trim(), exact: true });
        await item.click();
        await page.locator(".frame.front").waitFor();
        if (name === "DARKHOME") await page.locator(".loft").waitFor();
        const result = await page.evaluate(() => {
          const frame = document.querySelector(".frame.front"),
            main = frame.querySelector("main");
          const tray = document.querySelector(".taskbar"),
            r = frame.getBoundingClientRect();
          return [
            main.scrollWidth - main.clientWidth,
            tray.scrollWidth - tray.clientWidth,
            Math.round(r.right - innerWidth),
            Math.round(r.bottom - innerHeight),
          ];
        });
        if (result.some((v) => v > 2)) errors.push([size, name, result]);
        await page.locator('.front [title="Закрыть"]').first().click();
        if (name !== screens.at(-1)) await start.click();
      }
      console.log(
        w,
        h,
        percent,
        screens.length,
        JSON.stringify(errors.slice(-2)),
      );
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
