import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4298, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 980, height: 680 },
  deviceScaleFactor: 0.8,
  reducedMotion: "reduce",
});
page.setDefaultTimeout(5000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const button = (name) => page.getByRole("button", { name, exact: true });
const shot = async (n) => {
  if (process.env.PREVIEW)
    await page.screenshot({ path: "faction-" + n + ".png" });
};
const panel = async () => {
  await page.getByTitle("Быстрые настройки").click();
  await page.locator(".os-popup").getByText("Группировка").click();
  await page.locator(".guild").waitFor();
};
try {
  await page.goto("http://127.0.0.1:4298");
  await button("Пульсар").click();
  await shot("login");
  await button("Войти в систему").click();
  await button("Разберусь сам").click();
  await panel();
  await page.getByText("operator #1 · вы").waitFor();
  await button("Чат").click();
  async function send(text) {
    await page.getByLabel("Сообщение", { exact: true }).fill(text);
    await button("Отправить").click();
    await page.locator(".f-feed").getByText(text).waitFor();
  }
  await send("Только для Пульсара");
  await button("Все игроки").click();
  await send("Общий эфир");
  await page.getByTitle("Сменить аккаунт").click();
  await button("Создать аккаунт").click();
  await page.getByLabel("Логин", { exact: true }).fill("pilot");
  await button("Вега").click();
  await button("Зарегистрироваться").click();
  await button("Разберусь сам").click();
  await panel();
  await button("Чат").click();
  await page.getByText("Начните разговор").waitFor();
  await button("Все игроки").click();
  await page.locator(".f-feed").getByText("Общий эфир").waitFor();
  assert.equal(await page.getByText("Только для Пульсара").count(), 0);
  await button("Город").click();
  await button("Завод").click();
  await page.getByText("Завод · Казна +2 за победу").waitFor();
  await shot("city");
  await button("Контракты").click();
  await page.getByText("Одержать 3 победы").waitFor();
  await button("Игроки").click();
  await page
    .locator(".people button")
    .filter({ hasText: "operator #1" })
    .click();
  await button("Добавить в друзья").click();
  await button("Убрать из друзей").waitFor();
  await page.getByPlaceholder("Личное сообщение").fill("Привет");
  await button("Отправить").click();
  await page
    .locator(".people .f-feed")
    .getByText(/Привет/)
    .waitFor();
  await button("Рекорды").click();
  await shot("ranks");
  await page.reload();
  await page.evaluate(() => {
    const key = "darknet.account.pilot",
      a = JSON.parse(localStorage[key]),
      p = JSON.parse(a.data);
    p.stats[5].wins = 8;
    p.stats[5].best = 14;
    delete p.faction;
    localStorage[key] = JSON.stringify({ ...a, data: JSON.stringify(p) });
  });
  await button("Войти в систему").click();
  await panel();
  await button("Вступить · Вега").click();
  await button("Казна").click();
  await button("Улучшить · 50 кр.").click();
  await button("Подтвердить").click();
  await page.getByText("Генератор · 1/3", { exact: true }).waitFor();
  await shot("bank");
  assert.deepEqual(errors, []);
  console.log(
    "Profiles, chat privacy, old profile enrollment, ranking and treasury passed",
  );
} catch (e) {
  console.log(errors);
  await shot("failure");
  throw e;
} finally {
  await browser.close();
  await server.close();
}
