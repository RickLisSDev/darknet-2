import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4294, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1240, height: 820 },
  deviceScaleFactor: 0.65,
  reducedMotion: "no-preference",
});
page.setDefaultTimeout(6000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const button = (name) => page.getByRole("button", { name, exact: true });
const shot = async (n) => {
  if (process.env.PREVIEW)
    await page.screenshot({ path: "motion-" + n + ".png" });
};
const state = () =>
  page.evaluate(() =>
    JSON.parse(JSON.parse(localStorage["darknet.account.operator"]).data),
  );
try {
  await page.goto("http://127.0.0.1:4294");
  await page.evaluate(
    () =>
      (localStorage.darknet = JSON.stringify({
        version: 2,
        library: Array.from({ length: 17 }, (_, i) => i),
        starter: false,
        fx: true,
      })),
  );
  await button("Войти в систему").click();
  await page.locator('[data-app="1"]').click();
  for (const i of [2, 5, 8, 10, 13]) {
    await page.locator(".card").nth(i).click();
    await page.waitForTimeout(380);
    const g = (await state()).games[i];
    await shot(i);
    const drag = async (x, y, u, v) => {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(u, v, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(180);
    };
    if (i === 2) {
      const b = await page.locator(".puzzle canvas").boundingBox();
      const w = b.width / (2.45 * g.n + 3),
        h = b.height / (1.45 * g.rows + 2);
      const pos = (j) => [
        b.x + w * (g.n + 2 + (j % g.n) * 1.45),
        b.y + h * (1 + Math.floor(j / g.n) * 1.45),
      ];
      for (let k = 0; k < 2; k++)
        await drag(...pos(g.a.indexOf(k)), b.x + (1 + k) * w, b.y + 2 * h);
      const t = (await state()).games[i].table;
      assert.equal(t[0].group, t[1].group);
      await button("Отменить ход").click();
      await page.locator('input[webkitdirectory]').setInputFiles('public')
      await page.getByLabel("Картинки из папки").waitFor()
      await page.waitForFunction(()=>JSON.parse(JSON.parse(localStorage["darknet.account.operator"]).data).pic.startsWith("data:image/jpeg"))
      await page.getByTitle("Выбрать уровень").click()
      for(const [k,first,last] of [[0,1,49],[1,200,249],[2,400,449],[3,600,649],[4,800,849]]){
      await page.locator(".chapters button").nth(k).click()
      const cells=page.locator(".route-levels button")
      assert.equal(await cells.first().textContent(),String(first))
      assert.equal(await cells.last().textContent(),String(last))
      }
      await page.getByTitle("Выбрать уровень").click()

    }
    if (i === 5) {
      await page.locator(".g5 button").first().click();
      assert.equal((await state()).games[i].moves, 1);
    }
    if (i === 8) {
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowLeft");
      await page.waitForTimeout(730);
      await page.keyboard.press("Space");
      const r = (await state()).games[i];
      assert.equal(r.dir, 3);
      assert.ok(r.moves >= 2);
    }
    if (i === 10) {
      await page.keyboard.type("1023");
      await button("Проверить").click();
      assert.equal((await state()).games[i].a.length, 1);
      await shot("guess");
    }
    if (i === 13) {
      const j = g.a.findIndex(
        (v, k) => v && k % g.n !== g.n - 1 && !g.a[k + 1],
      );
      assert.ok(j >= 0);
      const b = await page.locator(".g13 button").nth(j).boundingBox();
      await drag(
        b.x + b.width / 2,
        b.y + b.height / 2,
        b.x + 1.5 * b.width,
        b.y + b.height / 2,
      );
      assert.deepEqual((await state()).games[i].lines[g.a[j]], [j, j + 1]);
      await shot("line");
    }
    await button("Назад").click();
    console.log("Passed", i);
  }
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(errors);
  await shot("fail");
  throw e;
} finally {
  await browser.close();
  await server.close();
}
