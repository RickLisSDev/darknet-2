import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4296, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1093, height: 614 },
  deviceScaleFactor: 0.65,
  reducedMotion: "reduce",
});
page.setDefaultTimeout(6000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const button = (name) => page.getByRole("button", { name, exact: true });
const shot = async (n) => {
  if (process.env.PREVIEW)
    await page.screenshot({ path: "stage-" + n + ".png" });
};
const state = () =>
  page.evaluate(() =>
    JSON.parse(JSON.parse(localStorage["darknet.account.operator"]).data),
  );
try {
  await page.goto("http://127.0.0.1:4296");
  await page.evaluate(
    () =>
      (localStorage.darknet = JSON.stringify({
        version: 2,
        library: Array.from({ length: 17 }, (_, i) => i),
        starter: false,
        fx: false,
      })),
  );
  await button("Войти в систему").click();
  await page.locator('[data-app="1"]').click();
  for (let i = 0; i < 17; i++) {
    await page.locator(".card").nth(i).click();

    for (const n of [1, 200, 400, 600, 800]) {
      if (n !== 1) {
        await page.getByTitle("Выбрать уровень").click();
        await page.getByLabel("Перейти на уровень").fill(String(n));
        await button("Перейти").click();
        await button("Подтвердить").click();
      }
      await button("Уровень " + n + " / 1000").waitFor();
      const g = (await state()).games[i];
      assert.equal(
        await page.locator(".front main details.options").count(),
        i <= 2 ? 1 : 0,
      );
      assert.equal(g.stage, n);
      assert.equal(g.l, Math.floor(n / 200));
      const overflow = await page
        .locator(".front main")
        .evaluate((el) => el.scrollWidth - el.clientWidth);
      if (overflow > 2) errors.push([i, n, overflow]);
      if (n === 400 && [0, 2, 5, 8, 10, 13, 16].includes(i))
        await page.screenshot({
          path: "src-tauri/target/qa-game-" + i + ".png",
        });
    }
    await button("Назад").click();
    console.log("Module", i, "5 difficulties", JSON.stringify(errors));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
