import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { preview, createServer } from "vite";

const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
});
try {
  const { generateLogic, queensSolutions, queenConflicts, tangoValid } =
    await vite.ssrLoadModule("/src/logic-games.ts");
  const { readDisk } = await vite.ssrLoadModule("/src/exchange.ts");
  for (let i = 0; i < 30; i++) {
    const queens = generateLogic(16);
    const solutions = queensSolutions(7, queens.regions, 2);
    assert.equal(solutions.length, 1);
    solutions[0].forEach((col, row) => (queens.a[row * 7 + col] = 2));
    assert.equal(queenConflicts(queens.a, queens.regions, 7).size, 0);
    const tango = generateLogic(15);
    assert(tangoValid(tango.fixed, tango.edges));
    assert(tango.fixed.includes(0));
  }
  assert.throws(() => readDisk({}));
} finally {
  await vite.close();
}

const server = await preview({
  preview: { host: "127.0.0.1", port: 4232, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const URL = "http://127.0.0.1:4232";
try {
  const owner = await browser.newPage({
    viewport: { width: 1240, height: 820 },
  });
  const other = await browser.newPage({
    viewport: { width: 1240, height: 820 },
  });
  owner.setDefaultTimeout(8500);
  other.setDefaultTimeout(8500);
  const errors = [];
  for (const page of [owner, other])
    page.on("pageerror", (e) => errors.push(e));
  async function login(page, name, create = true) {
    if (create)
      await page.getByText("Создать аккаунт", { exact: true }).click();
    if (create) await page.getByLabel("Логин", { exact: true }).fill(name);
    else await page.getByLabel("Профиль", { exact: true }).selectOption(name);
    await page
      .getByRole("button", {
        name: create ? "Зарегистрироваться" : "Войти в систему",
        exact: true,
      })
      .click();
  }
  async function install(page, name) {
    await page.getByTitle("Пуск").click();
    await page
      .locator(".launcher")
      .getByRole("button", { name: "Магазин", exact: true })
      .click();
    await page
      .locator(".store .panel")
      .filter({ has: page.getByRole("heading", { name, exact: true }) })
      .getByRole("button", { name: "Купить" })
      .click();
    await page.getByText("Подтвердить", { exact: true }).click();
  }
  const profile = (page, login) =>
    page.evaluate(
      (name) =>
        JSON.parse(
          JSON.parse(localStorage.getItem("darknet.account." + name)).data,
        ),
      login,
    );
  const close = (page) => page.locator('.front [title="Закрыть"]').click();
  async function exportFile(page, name) {
    const waiting = page.waitForEvent("download");
    await page.getByRole("button", { name, exact: true }).click();
    return readFile(await (await waiting).path());
  }
  await owner.addInitScript(() => {
    delete window.showSaveFilePicker;
  });
  await owner.goto(URL);
  await login(owner, "source");
  await install(owner, "Ферзи");
  let p = await profile(owner, "source");
  assert.deepEqual(p.library, [16]);
  assert.equal(p.credits, 0);
  assert(!p.starter);
  await close(owner);
  await owner.locator('[data-app="1"]').click();
  assert.equal(await owner.locator(".card").count(), 1);
  await owner.getByRole("button", { name: "МАГАЗИН", exact: true }).click();
  await owner.locator("[data-win='14']").waitFor();
  assert(
    await owner
      .locator(".store .panel")
      .filter({ hasText: "Танго" })
      .getByRole("button", { name: /Купить/ })
      .isDisabled(),
  );
  await close(owner);
  await owner.locator(".card").filter({ hasText: "Ферзи" }).click();
  await owner.locator(".logic-grid").waitFor();
  p = await profile(owner, "source");
  const { regions } = p.games[16],
    solved = [];
  function solve(row, cols, areas) {
    if (row === 7) return true;
    for (let col = 0; col < 7; col++) {
      const area = regions[row * 7 + col];
      if (
        cols.includes(col) ||
        areas.includes(area) ||
        Math.abs(col - cols.at(-1)) === 1
      )
        continue;
      solved.push(row * 7 + col);
      if (solve(row + 1, [...cols, col], [...areas, area])) return true;
      solved.pop();
    }
    return false;
  }
  assert(solve(0, [], []));
  for (const index of solved.filter((i) => !p.games[16].fixed?.[i]))
    await owner
      .locator(".logic-grid button")
      .nth(index)
      .click({ button: "right" });
  await owner.locator(".result").waitFor();
  p = await profile(owner, "source");
  assert.equal(p.stats[16].wins, 1);
  assert(p.awards.includes("Hello World") && p.awards.includes("Ферзи × 1"));
  assert.equal(p.credits, 135);
  await owner
    .locator(".result")
    .getByRole("button", { name: "Ещё раз" })
    .click();
  await owner.locator(".logic-grid button:enabled").first().click();
  const original = (await profile(owner, "source")).games[16].a;
  await close(owner);
  await owner.getByTitle("Дисковод A:").click();
  const disk = await exportFile(owner, "Записать дискету");
  const records = await exportFile(owner, "Экспорт рекордов");
  await close(owner);
  await install(owner, "Танго");
  assert.equal((await profile(owner, "source")).credits, 15);
  await owner.getByTitle("Сменить аккаунт").click();
  await owner.locator(".login-screen").waitFor();
  await login(owner, "second");
  await owner.locator(".shortcut").first().waitFor();
  assert.deepEqual((await profile(owner, "second")).library, []);
  await owner.getByTitle("Сменить аккаунт").click();

  await login(owner, "source", false);
  await owner.locator(".shortcut").first().waitFor();
  assert.equal((await profile(owner, "source")).stats[16].wins, 1);
  await other.goto(URL);
  await login(other, "recipient");
  await install(other, "Танго");
  await close(other);
  await other.locator('[data-app="1"]').click();
  await other.locator(".card").filter({ hasText: "Танго" }).click();
  assert.equal(await other.locator(".logic-grid button").count(), 36);
  await close(other);
  await other.getByTitle("Дисковод A:").click();
  await other.locator('input[accept=".dndisk"]').setInputFiles({
    name: "friend.dndisk",
    mimeType: "application/json",
    buffer: disk,
  });
  await other.getByRole("button", { name: "Установить игру" }).click();
  await other.locator('input[accept=".dnrecords"]').setInputFiles({
    name: "friend.dnrecords",
    mimeType: "application/json",
    buffer: records,
  });
  await other.getByText("Рекорды добавлены").waitFor();
  const received = await profile(other, "recipient");
  assert.deepEqual(received.library, [15, 16]);
  assert.deepEqual(received.games[16].a, original);
  assert.equal(received.stats[16].wins, 0);
  assert.equal(received.friends.source[0].wins, 1);
  await other.locator(".front").getByTitle("Прикрепить справа").click();
  assert.equal(
    Math.round((await other.locator(".front").boundingBox()).x),
    620,
  );
  const shop = await browser.newPage({
    viewport: { width: 1240, height: 820 },
  });
  shop.setDefaultTimeout(8500);
  shop.on("pageerror", (e) => errors.push(e));
  await shop.goto(URL);
  await shop.evaluate(
    () =>
      (localStorage.darknet = JSON.stringify({
        version: 2,
        credits: 1000,
        library: [],
        starter: true,
      })),
  );
  await login(shop, "shopper");
  const launch = async (name) => {
    await shop.getByTitle("Пуск").click();
    assert.equal(await shop.locator(".launcher button").count(), 22);
    for (const app of ["DARKCHAT", "DARKHOME", "DARKWAVE"])
      assert.equal(
        await shop
          .locator(".launcher")
          .getByRole("button", { name: app, exact: true })
          .count(),
        1,
      );
    await shop
      .locator(".launcher")
      .getByRole("button", { name, exact: true })
      .click();
  };
  const buy = async (name) => {
    const section = shop
      .locator(".front .part-list section")
      .filter({ hasText: name });
    await section.getByText(/Купить/).click();
    await shop.locator(".front .mx-buy").click();
    await shop.locator(".front").getByText("В каталог").click();
  };
  await launch("Магазин");
  await shop.getByText("Импланты", { exact: true }).click();
  await buy("Нейрокортекс");
  await shop.getByText("Железо", { exact: true }).click();
  await buy("Вычислитель");
  await launch("Терминал");
  await shop.locator(".console input").fill("night 404");
  await shop.locator(".console input").press("Enter");
  await buy("Призрачный чип");
  await buy("Затмение");
  await launch("Майнинг");
  await shop.getByText("Запустить", { exact: true }).click();
  await shop.getByText("Разгон ×2", { exact: true }).click();
  await shop.getByText("8 DC/мин", { exact: true }).waitFor();
  await close(shop);
  await shop.waitForFunction(
    () =>
      JSON.parse(
        JSON.parse(localStorage.getItem("darknet.account.shopper")).data,
      ).rig.total >= 1,
    undefined,
    { timeout: 13000 },
  );
  const result = await profile(shop, "shopper");
  assert.equal(result.desk.wall, 9);
  assert.equal(
    result.credits,
    575 +
      (result.shop.receipts.some(
        (r) => r.lines[0].id === "cortex" && r.total === 52,
      )
        ? 28
        : 0) +
      result.rig.total,
  );
  await launch("Персонализация");
  await shop.locator(".looks nav").getByText("Обои").click();
  assert.equal(await shop.locator(".wall-picker button").count(), 10);
  assert.deepEqual(errors, []);
  console.log(
    "Account isolation, first purchase, rewards, disk and score round trip passed",
  );
} finally {
  await browser.close();
  await server.close();
}
