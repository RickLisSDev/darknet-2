import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4262, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1240, height: 820 },
  deviceScaleFactor: 0.72,
  reducedMotion: "reduce",
});
page.setDefaultTimeout(5000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const button = (name, root = page) =>
  root.getByRole("button", { name, exact: true });
const front = page.locator(".desk .front");
const shot = async (n) => {
  if (process.env.PREVIEW) await page.screenshot({ path: "mx-" + n + ".png" });
};
const launch = async (name) => {
  await page.getByTitle("Пуск").click();
  await button(name, page.locator(".launcher")).click();
};
const state = () =>
  page.evaluate(() =>
    JSON.parse(JSON.parse(localStorage["darknet.account.operator"]).data),
  );
const click = (name) => button(name, front).click();
try {
  await page.goto("http://127.0.0.1:4262");
  await page.evaluate(
    () =>
      (localStorage.darknet = JSON.stringify({
        version: 2,
        credits: 1000,
        library: [],
        starter: true,
      })),
  );
  await button("Войти в систему").click();
  await launch("Магазин");
  await front.locator(".mx-card").first().waitFor();
  await page.waitForTimeout(500);
  await shot("home");
  await click("Подробнее · Ферзи");
  await front.getByTitle("В избранное").click();
  await click("Избранное");
  assert.equal(await front.locator(".mx-card").count(), 1);
  await click("Наборы");
  await click("Добавить комплект");
  await front.getByLabel("Промокод магазина").fill("NEXUS10");
  await click("Подтвердить");
  await click("В каталог");
  assert.equal((await state()).credits, 945);
  await click("Игры");
  await front.getByTitle("Добавить в корзину").first().click();
  await front.getByTitle("Добавить в корзину").nth(1).click();
  await front.getByTitle("Корзина магазина").click();
  await click("Подтвердить");
  assert.equal((await state()).credits, 785);
  await click("В каталог");
  for (const tab of ["Импланты", "Обои", "Дискеты", "Аватары"]) {
    await click(tab);
    await front
      .locator(".mx-card")
      .getByRole("button", { name: /Купить/ })
      .first()
      .click();
    await click("Подтвердить");
    await click("В каталог");
  }
  await click("Покупки");
  assert.equal(await front.locator(".mx-line").count(), 6);
  await launch("CYBERDOC");
  await front.locator(".mx-doc").waitFor();
  await shot("doc");
  await launch("Терминал");
  await front.locator(".console input").fill("night 404");
  await front.locator(".console input").press("Enter");
  await front.locator(".mx-connect").waitFor({ state: "hidden" });
  await page.waitForTimeout(950);
  await shot("null");
  await page.reload();
  await button("Войти в систему").click();
  await launch("Магазин");
  await click("Покупки");
  assert.equal(await front.locator(".mx-line").count(), 6);
  assert.deepEqual(errors, []);
  console.log(
    "Catalog, cart, discount, license, CYBERDOC, cosmetics, receipts passed",
  );
} catch (e) {
  await shot("failure");
  console.log(errors);
  throw e;
} finally {
  await browser.close();
  await server.close();
}
