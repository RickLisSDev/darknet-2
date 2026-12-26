import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4291, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1240, height: 820 },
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
  await page.goto("http://127.0.0.1:4291");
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
    await page.getByTitle("Выбрать уровень").click();
    await page.getByLabel("Перейти на уровень").fill("1000");
    await button("Перейти").click();
    await button("Подтвердить").click();
    await button("Уровень 1000 / 1000").waitFor();
    const g = (await state()).games[i];
    assert.equal(g.stage, 1000);
    if ([7, 9, 11, 12, 15, 16].includes(i)) await shot(i);
    if (i === 10) {
      await page.keyboard.type(g.ans);
      await page.keyboard.press("Enter");
      await page.locator(".result").waitFor();
      assert.deepEqual((await state()).cleared[10], [1000]);
    }
    if (i === 14) {
      await page.getByTitle("Выбрать уровень").click();
      await page.getByLabel("Перейти на уровень").fill("1");
      await button("Перейти").click();
      await button("Подтвердить").click();
      const a = (await state()).games[i].a;
      const toggle = (b, j) => {
        for (const k of [
          j,
          j - 4,
          j + 4,
          j % 4 ? j - 1 : -1,
          j % 4 === 3 ? -1 : j + 1,
        ])
          if (k >= 0 && k < 16) b[k] ^= 1;
      };
      for (let m = 1; m < 65536; m++) {
        const b = a.slice();
        for (let j = 0; j < 16; j++) if (m & (1 << j)) toggle(b, j);
        if (b.some(Boolean)) continue;
        for (let j = 0; j < 16; j++)
          if (m & (1 << j)) await page.locator(".g14 button").nth(j).click();
        break;
      }
      await button("Следующий уровень").click();
      await button("Уровень 2 / 1000").waitFor();
    }
    await button("Назад").click();
    console.log("Stage UI", i);
  }
  await page.reload();
  await button("Войти в систему").click();
  await page.locator('[data-app="1"]').click();
  await page.locator(".card").nth(14).click();
  await button("Уровень 2 / 1000").waitFor();
  assert.deepEqual((await state()).cleared[14], [1]);
  assert.deepEqual(errors, []);
  console.log("Level selection, victory, next stage and persistence passed");
} catch (e) {
  console.log(errors);
  await shot("fail");
  throw e;
} finally {
  await browser.close();
  await server.close();
}
