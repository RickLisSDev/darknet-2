import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({
  preview: { port: 4235, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1240, height: 820 },
  });
  page.setDefaultTimeout(8500);
  page.on("pageerror", (e) => console.log(e));
  await page.goto("http://127.0.0.1:4235");
  await page.evaluate(() => {
    delete window.showSaveFilePicker;
    localStorage.darknet = JSON.stringify({
      version: 2,
      credits: 250,
      rig: {
        levels: { cortex: 1, ghost: 1 },
        running: false,
        progress: 0,
        total: 0,
        boost: 0,
        cooldown: 0,
      },
    });
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const open = async (name) => {
    await page.getByTitle("Пуск").click();
    await page
      .locator(".launcher")
      .getByRole("button", { name, exact: true })
      .click();
  };
  const state = () =>
    page.evaluate(() =>
      JSON.parse(JSON.parse(localStorage["darknet.account.pilot"]).data),
    );
  await button("Создать аккаунт").click();
  await page.getByLabel("Логин").fill("pilot");
  await button("Зарегистрироваться").click();
  await open("DARKFOX");
  async function visit(site) {
    const input = page.getByLabel("Адрес DARKFOX");
    await input.fill("net://" + site);
    await input.press("Enter");
  }
  await visit("forum");
  await page.getByPlaceholder("Промокод").fill("echo");
  await button("Активировать").click();
  await button("Активировать").click();
  assert.equal((await state()).credits, 265);
  await visit("bank");
  await page.getByLabel("Количество").fill("45");
  await button("Внести").click();
  assert.equal((await state()).system.bank, 45);
  await button("Снять").click();
  await visit("exchange");
  await page.getByLabel("Количество").fill("1");
  await button("Купить").click();
  await button("Продать").click();
  assert.equal((await state()).system.shares, 0);
  for (const site of ["radio", "news", "market", "404", "jobs", "search"])
    await visit(site);
  await page.keyboard.press("F8");
  await page.locator(".nx-view").waitFor();
  await page.keyboard.press("F8");
  await open("Настройки");
  await page.getByText("Аварийная кнопка", { exact: false }).click();
  await page.keyboard.press("F7");
  await page.keyboard.press("F7");
  await page.locator(".nx-view").waitFor();
  await page.keyboard.press("F7");
  await page.getByTitle("Показать рабочий стол").click();
  const right = { button: "right" };
  const desktop = () =>
    page.locator(".desk").click({ ...right, position: { x: 650, y: 460 } });
  await desktop();
  await button("Создать папку").click();
  await page.getByLabel("Название", { exact: true }).fill("Тест");
  await button("Сохранить").click();
  const folder = page.locator('.shortcut[data-app="100"]');
  const link = page.locator('.shortcut[data-app="18"]');
  await link.dragTo(folder);
  await folder.click();
  await page.locator(".desk-box").getByText("DARKFOX").click(right);
  await button("Удалить ярлык").click();
  await page.keyboard.press("Escape");
  await desktop();
  await button("Добавить ярлык").click();
  await page.locator(".desk-box").getByText("DARKFOX").click();
  await link.waitFor();
  assert.equal((await state()).panicKey, "F7");
  await open("Дискеты и рекорды");
  for (const tier of [0, 1, 2, 3, 4, 5]) {
    await page.getByLabel("Тип дискеты").selectOption(String(tier));
    if (tier > 0 && tier < 5)
      for (let i = 0; i < Math.min([1, 3, 5, 8, 17][tier], 15); i++)
        await page.locator(".game-checks input").nth(i).check();
    const file = page.waitForEvent("download");
    await button("Записать дискету").click();
    const download = await file;
    await page
      .locator('input[accept=".dndisk"]')
      .setInputFiles(await download.path());
    await page.locator(".disk-preview .primary").click();
    assert.equal((await state()).system.collection.length, tier + 1);
  }
  await page.locator('input[accept=".dndisk"]').setInputFiles({
    name: "old.dndisk",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        version: 1,
        format: "darknet-disk",
        author: "legacy",
        game: 16,
        picture: "",
        save: null,
      }),
    ),
  });
  await button("Установить игру").click();
  assert((await state()).library.includes(16));
  await page.reload();
  await page.getByLabel("Профиль").selectOption("pilot");
  await button("Войти в систему").click();
  await folder.waitFor();
  await page.keyboard.press("F7");
  await page.locator(".nx-view").waitFor();
  console.log(
    "DARKFOX, desktop and NX, six disk tiers and legacy import passed",
  );
} finally {
  await browser.close();
  await server.close();
}
