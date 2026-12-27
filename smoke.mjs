import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4231, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1240, height: 820 },
  });
  let errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.log(e);
  });
  page.setDefaultTimeout(8500);
  await page.goto("http://127.0.0.1:4231");

  await page.evaluate(
    () => (localStorage.darknet = JSON.stringify({ version: 2, credits: 30 })),
  );
  const login = async (create = false) => {
    if (create)
      await page.getByText("Создать аккаунт", { exact: true }).click();
    if (create)
      await page.getByLabel("Логин", { exact: true }).fill("operator");
    else
      await page
        .getByLabel("Профиль", { exact: true })
        .selectOption("operator");
    await page
      .getByRole("button", {
        name: create ? "Зарегистрироваться" : "Войти в систему",
        exact: true,
      })
      .click();
    await page.waitForSelector(".shortcut");
  };
  await login(true);

  const launch = async (i) => {
    await page.locator(".brand").click();
    const name = [
      "Главная",
      "Все игры",
      "Кампания",
      "Задания",
      "Достижения",
      "Статистика",
      "Профиль",
      "Настройки",
      "Терминал",
      "Почта",
      "Корзина",
      "Уведомления",
      "Персонализация",
      "NEXUS",
    ][i];
    await page
      .locator(".launcher")
      .getByRole("button", { name, exact: true })
      .click();
  };
  const close = () => page.locator('.front [title="Закрыть"]').click();
  const command = async (s) => {
    await page.locator(".console input").fill(s);
    await page.locator(".console input").press("Enter");
  };
  await page.waitForTimeout(950);
  await launch(13);
  await page.getByText("Пошути").click();
  await page.getByText("Что с городом?").click();
  await page.waitForTimeout(420);
  await close();
  await page.locator('[data-app="9"]').click();
  await page.locator("summary").first().click();
  await close();
  await launch(10);
  await page.getByText("Восстановить", { exact: true }).click();
  await close();
  await launch(11);
  await page.getByText("Прочитать все").click();
  await close();
  await launch(12);
  await page.locator(".looks nav").getByText("Обои").click();
  await page.getByText("Бирюзовый прилив").click();
  await page.getByText("Купить за 30 DC").click();
  await close();
  await page.locator('[data-app="20"]').dragTo(page.locator('[data-app="1"]'));
  await page.reload();
  await login();
  await page.waitForTimeout(950);
  const desk = await page.evaluate(
    () =>
      JSON.parse(
        JSON.parse(localStorage.getItem("darknet.account.operator")).data,
      ).desk,
  );
  assert.equal(desk.slots[20], 0);
  assert.equal(desk.wall, 1);
  assert.deepEqual(desk.found, [0]);
  assert.deepEqual(desk.read, [0]);
  await launch(8);
  const bounds = () => page.locator(".front").boundingBox();
  let box = await bounds();
  await page.mouse.move(box.x + 155, box.y + 18);
  await page.mouse.down();
  await page.mouse.move(box.x + 285, box.y + 85, { steps: 6 });
  await page.mouse.up();
  assert((await bounds()).x > box.x + 100);
  box = await bounds();
  await page.mouse.move(box.x + box.width - 7, box.y + box.height - 8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 45, box.y + box.height + 35, {
    steps: 5,
  });
  await page.mouse.up();
  assert((await bounds()).width > box.width + 30);
  await command("play 11");
  await page.keyboard.press("1");
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(
          JSON.parse(localStorage.getItem("darknet.account.operator")).data,
        ).games[10].input,
    ),
    "1",
  );
  await page.locator('[data-tab="8"]').click();
  await command("play 9");
  await page.keyboard.press("ArrowDown");
  await page.locator('.front [title="Свернуть"]').click();
  await page.waitForTimeout(300);
  const snake = () =>
    page.evaluate(
      () =>
        JSON.parse(
          JSON.parse(localStorage.getItem("darknet.account.operator")).data,
        ).games[8].moves,
    );
  let count = await snake();
  await command("play 1");
  await page.keyboard.press("2");
  await page.waitForTimeout(500);
  assert.equal(await snake(), count);
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(
          JSON.parse(localStorage.getItem("darknet.account.operator")).data,
        ).games[10].input,
    ),
    "1",
  );
  await page.locator('.front [title="Восстановить"]').click();
  await page.locator('.front [title="Развернуть"]').click();
  await page.locator('[data-tab="8"]').click();
  await command("help");
  await page.waitForTimeout(450);
  await page.evaluate(() => {
    let p = JSON.parse(
      JSON.parse(localStorage.getItem("darknet.account.operator")).data,
    );
    delete p.desk;
    const account = JSON.parse(
      localStorage.getItem("darknet.account.operator"),
    );
    account.data = JSON.stringify(p);
    localStorage.setItem("darknet.account.operator", JSON.stringify(account));
  });
  await page.reload();
  await login();
  await page.waitForSelector(".shortcut");
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(
          JSON.parse(localStorage.getItem("darknet.account.operator")).data,
        ).games[10].input,
    ),
    "1",
  );
  await launch(1);
  for (let i = 0; i < 15; i++) {
    await page.locator(".card").nth(i).click();
    await page.waitForSelector(".arena");
    if (i === 0) {
      await page.waitForTimeout(400);
      for (const [mode, n] of [
        [1, 9],
        [2, 16],
        [0, 6],
        [3, 9],
      ]) {
        await page.locator(".options summary").click();
        await page.getByLabel("Режим судоку").selectOption(String(mode));
        if (mode === 2 || mode === 0)
          await page
            .getByLabel("Размер", { exact: true })
            .selectOption(String(n));
        await page.locator(".options .primary").click();
        await page.getByText("Подтвердить").click();
        await page.getByText("Объяснить ход").click();
        assert.equal(await page.locator(".sudoku button").count(), n * n);
      }
    }
    if (i === 1) {
      for (let j = 0; j < 60 && (await page.locator(".tools").count()); j++) {
        await page.getByText("Показать ход").click();
        await page.waitForTimeout(700);
      }
      await page.waitForSelector(".result");
    } else if (i === 2) {
      await page.locator(".options summary").click();
      await page.getByLabel("Детали").selectOption("9");
      await page.getByLabel("Вращение").check();
      await page.locator(".options .primary").click();
      await page.getByText("Подтвердить").click();
      await page.locator(".puzzle canvas").click({ button: "right" });
      await page.getByText("Края по периметру").click();
      await page.getByText("Отменить ход").click();
    } else if (i === 10) {
      await page.keyboard.type("1234");
      await page.keyboard.press("Enter");
    } else if ([7, 8, 9, 12].includes(i))
      await page.keyboard.press("ArrowDown");
    else await page.locator(".grid button").first().click();
    await page.getByText("Назад", { exact: true }).click();
    console.log("module", i + 1);
  }
  await page.reload();
  await login();
  await page.waitForSelector(".shortcut");
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(
          JSON.parse(localStorage.getItem("darknet.account.operator")).data,
        ).stats[1].wins,
    ),
    1,
  );
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("darknet.account.operator")).data,
  );
  await launch(7);
  await page.locator("#imp").setInputFiles({
    name: "save.json",
    mimeType: "application/json",
    buffer: Buffer.from(saved),
  });
  await page.getByText("Подтвердить").click();
  await page.waitForSelector(".card");
  await launch(7);
  await page.locator("#imp").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await page.locator(".error").click();
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(
          JSON.parse(localStorage.getItem("darknet.account.operator")).data,
        ).stats[1].wins,
    ),
    1,
  );
  await page.setViewportSize({ width: 900, height: 680 });
  for (let i = 0; i < 8; i++) {
    await launch(i);
    assert(
      await page.evaluate(
        () =>
          document.querySelector(".front main").scrollWidth <=
          document.querySelector(".front main").clientWidth + 1,
      ),
      "overflow page " + i,
    );
  }
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
  await server.close();
}
