import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { port: 4296, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 980, height: 680 },
  deviceScaleFactor: 0.72,
  reducedMotion: "reduce",
});
page.setDefaultTimeout(4500);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const button = (name) => page.getByRole("button", { name, exact: true });
const state = () =>
  page.evaluate(() =>
    JSON.parse(JSON.parse(localStorage["darknet.account.operator"]).data),
  );
const login = async () => {
  await button("Войти в систему").click();
  await page.locator(".shortcut").first().waitFor();
};
const shot = async (n) => {
  if (process.env.PREVIEW)
    await page.screenshot({ path: "tour-" + n + ".png" });
};
try {
  await page.goto("http://127.0.0.1:4296");
  await login();
  await shot("welcome");
  await button("Показать за минуту").click();
  await page.locator('[data-app="1"][data-tour]').click();
  await button("Выбрать первую игру бесплатно").click();
  await page.locator(".front .guide button").click();
  assert.equal((await state()).starter, true);
  assert.equal((await state()).tour, "skipped");

  await page.reload();
  await login();
  assert.equal(await page.locator(".tour-note").count(), 0);
  async function replay() {
    await page.getByTitle("Пуск").click();
    await page
      .locator(".launcher")
      .getByText("Настройки", { exact: true })
      .click();
    await button("Знакомство с системой").click();
    await page.locator('[data-app="1"][data-tour]').click();
  }
  await replay();
  await button("Выбрать первую игру бесплатно").click();
  await button("Все 17 игр").click();
  assert.equal(await page.locator(".tour-games button").count(), 17);
  await button("Рекомендации").click();
  await page.getByText("Соединить провода", { exact: true }).click();
  await shot("store");
  assert.equal((await state()).starter, true);
  await button("Установить Network за 0 DC").click();
  await page.locator(".g5").waitFor();
  await page.reload();
  await login();
  await button("Продолжить").click();
  await page.waitForTimeout(300);
  await shot("move");
  await page.locator(".tour-node").click();
  assert.equal(await page.locator(".front .guide").count(), 0);
  const g = (await state()).games[5];
  for (let i = 0; i < g.a.length; i++) {
    for (let j = 0; j < 4 && g.a[i] !== g.ans[i]; j++) {
      if ((await state()).games[5].done) break;
      await page.locator(".g5 button").nth(i).click();
      g.a[i] = ((g.a[i] << 1) & 15) | (g.a[i] >> 3);
    }
  }
  await button("На рабочий стол").click();
  await page.waitForTimeout(300);
  await shot("reward");
  await button("Готово").click();
  const profile = await state();
  assert.equal(profile.tour, "done");
  assert.equal(profile.games[5].tourIncome, profile.credits);
  assert.equal(profile.starter, false);
  await replay();
  assert.equal(await button("Выбрать первую игру бесплатно").count(), 0);
  assert.deepEqual((await state()).library, [5]);
  assert.deepEqual(errors, []);
  console.log(
    "Tour skip, replay, selection, resume, victory and balance passed",
  );
} catch (e) {
  console.log(errors);
  await shot("failure");
  throw e;
} finally {
  await browser.close();
  await server.close();
}
