import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { port: 4245, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1240, height: 820 },
  deviceScaleFactor: 0.65,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(8500);
const btn = (name, root = page) =>
  root.getByRole("button", { name, exact: true });
const shot = async (n) => {
  if (process.env.PREVIEW) await page.screenshot({ path: "os-" + n + ".png" });
};
const right = { button: "right" };
const key = (k) => page.keyboard.press(k);
const desk = () =>
  page.locator(".desk").click({ ...right, position: { x: 650, y: 470 } });
const state = () =>
  page.evaluate(
    () =>
      JSON.parse(JSON.parse(localStorage["darknet.account.pilot"]).data).desk,
  );
const shortcut = (k) => page.locator('[data-app="' + k + '"]');
async function login(create) {
  if (create) await btn("Создать аккаунт").click();
  if (create) await page.getByLabel("Логин", { exact: true }).fill("pilot");
  else await page.getByLabel("Профиль", { exact: true }).selectOption("pilot");
  await btn(create ? "Зарегистрироваться" : "Войти в систему").click();
  await shortcut(1).waitFor();
}
try {
  await page.goto("http://127.0.0.1:4245");
  await page.evaluate(
    () =>
      (localStorage.darknet = JSON.stringify({
        version: 2,
        credits: 600,
        fx: false,
      })),
  );
  await login(true);
  await shot("desk");
  await shortcut(18).click({ modifiers: ["Control"] });
  await key("Control+c");
  await key("Control+v");
  await shortcut(200).click({ modifiers: ["Control"] });
  await shortcut(18).click({ modifiers: ["Control"] });
  await key("F2");
  await page.getByLabel("Название", { exact: true }).fill("Сеть");
  await key("Enter");
  assert.equal((await state()).layout.names[200], "Сеть");
  await desk();
  async function folder(name) {
    await btn("Создать папку").click();
    await page.getByLabel("Название", { exact: true }).fill(name);
    await btn("Сохранить").click();
  }
  await folder("Книги");
  await shortcut(100).click();
  await folder("Том");
  await btn("Том").click();
  await key("Control+v");
  assert.equal((await state()).layout.groups[1].apps[0], 201);
  await key("Escape");
  await key("Control+Alt+ArrowRight");
  await shortcut(12).click();
  const balance = () =>
    page.evaluate(
      () =>
        JSON.parse(JSON.parse(localStorage["darknet.account.pilot"]).data)
          .credits,
    );
  const nav = (name) => btn(name, page.locator(".looks nav")).click();
  const look = (id) => page.locator('[data-look="' + id + '"]');
  const buy = async (id, price) => {
    const before = await balance();
    await look(id).click();
    assert.equal(await balance(), before);
    await btn("Купить за " + price + " DC").click();
    assert.equal(await balance(), before - price);
  };
  await shot("themes");
  await look("skin0").click();
  await key("Escape");
  assert.equal(await balance(), 600);
  assert.equal(await page.locator(".look-cover").count(), 0);
  assert.equal(await page.locator(".front").getAttribute("data-max"), "true");
  await buy("skin2", 150);
  await look("base").click();
  await look("skin2").click();
  assert.equal(await balance(), 450);
  await nav("Рабочий стол");
  await buy("bar", 55);
  await look("bar").click();
  await buy("icons", 45);
  await page.getByLabel("Размер значков").selectOption("Крупные");
  await nav("Обои");
  await buy("live", 90);
  await page.getByLabel("Эффект").selectOption("aurora");
  await buy("wall1", 30);
  await shot("prefs");
  await nav("Виджеты");
  await buy("tile7", 35);
  await page.getByTitle("Показать рабочий стол").click();
  await page.getByTitle("Восстановить окна").click();
  await page.locator(".front .looks").waitFor();
  await page.getByTitle("Показать рабочий стол").click();
  await page.getByPlaceholder("Заметка", { exact: true }).fill("Проверка");
  await page.getByTitle("Пуск").click();
  await btn("Почта", page.locator(".launcher")).click(right);
  await page.getByText("Избранное", { exact: true }).click();
  await btn("Почта", page.locator(".launcher")).click();
  await page.getByTitle("Пуск").click();
  await btn("Персонализация", page.locator(".launcher")).click();
  await page.getByTitle("Пуск").click();
  await key("ArrowDown");
  await key("ArrowUp");
  await page.getByLabel("Поиск приложений").fill("обои");
  await key("Enter");
  await page.locator(".front .wall-picker").waitFor();
  await key("Control+Tab");
  assert.equal(
    await page.locator(".desk .front").getAttribute("data-win"),
    "9",
  );
  await page.locator(".front [title='Поверх окон']").click();
  await page.locator("[data-tab='9']").hover();
  await page.waitForTimeout(330);
  await shot("windows");
  await page.getByTitle("Показать рабочий стол").click();
  await page.getByTitle("Календарь", { exact: true }).click();
  await shot("calendar");
  await key("Escape");
  await key("Control+Alt+ArrowLeft");
  await shortcut(200).waitFor();
  await page.reload();
  await login(false);
  assert.equal((await state()).ui.skin, 2);
  assert.equal((await state()).wall, 1);
  assert.equal(await balance(), 195);
  await shortcut(100).click();
  await btn("Том").click();
  await btn("DARKFOX", page.locator(".desk-box")).click();
  assert.equal((await state()).ui.note, "Проверка");

  await page.getByTitle("Дисковод A:").click();
  const floppy = async () => {
    await page
      .locator('.front input[accept=".dndisk"]')
      .setInputFiles({
        name: "styles.dndisk",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({
            version: 2,
            format: "darknet-disk",
            name: "Test",
            tier: 3,
            wall: 2,
            items: ["t2"],
            levels: {},
            games: [],
            color: "#59718a",
            sticker: "⚡",
            date: new Date().toISOString(),
            serial: crypto.randomUUID(),
            author: "guest",
          }),
        ),
      });
    await page.locator(".disk-preview").waitFor();
  };
  await floppy();
  await btn("Установить содержимое").click();
  assert.equal(await balance(), 195);
  assert.equal((await state()).wall, 1);
  await floppy();
  await page.getByLabel(/Купить недостающее оформление/).check();
  await btn("Установить содержимое").click();
  assert.equal(await balance(), 75);
  assert.equal((await state()).wall, 2);
  await page.getByTitle("Пуск").click();
  await btn("Настройки", page.locator(".launcher")).click();
  await btn("Персонализация", page.locator(".settings")).click();
  await look("skin0").click();
  assert.equal(await btn("Купить за 120 DC").isDisabled(), true);
  await key("Escape");
  assert.equal(await balance(), 75);
  await page.setViewportSize({ width: 900, height: 680 });
  await page.waitForTimeout(300);
  await shot("compact");
  assert(
    await page
      .locator(".front .look-body")
      .evaluate((x) => x.scrollWidth <= x.clientWidth + 1),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Desktop layouts, shortcuts, folders, widgets, pinning and restored session passed",
  );
} catch (e) {
  await shot("failure");
  console.log(errors);
  throw e;
} finally {
  await browser.close();
  await server.close();
}
