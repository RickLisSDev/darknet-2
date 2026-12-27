import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4295, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1093, height: 614 },
  deviceScaleFactor: 1,
  reducedMotion: "no-preference",
});
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const button = (name) => page.getByRole("button", { name, exact: true });
try {
  await page.goto("http://127.0.0.1:4295");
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

  const sample = () =>
    page.evaluate(async () => {
      const start = performance.now();
      let last = start,
        count = 0,
        worst = 0;
      while (last - start < 3000) {
        await new Promise((r) => requestAnimationFrame(r));
        const t = performance.now();
        count++;
        worst = Math.max(worst, t - last);
        last = t;
      }
      return {
        fps: Math.round((1000 * count) / (last - start)),
        worstMs: Math.round(worst),
      };
    });
  const cdp = await page.context().newCDPSession(page);
  async function heap() {
    await cdp.send("HeapProfiler.collectGarbage");
    return (
      Math.round(
        ((await cdp.send("Runtime.getHeapUsage")).usedSize / 1048576) * 10,
      ) / 10
    );
  }
  console.log("library", await sample());
  const before = await heap();
  const times = [];
  for (let i = 0; i < 20; i++) {
    const start = performance.now();
    await page.locator(".card").nth(8).click();
    await button("Назад").waitFor();
    times.push(Math.round(performance.now() - start));
    if (i === 0) {
      await button("Старт").click();
      console.log("snake", await sample());
    }
    await button("Назад").click();
    await page.locator(".card").first().waitFor();
  }
  console.log(
    "20 opens p95 ms",
    times.sort((a, b) => a - b)[18],
    "JS heap MiB before/after",
    before,
    await heap(),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
