import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { port: 4255, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 980, height: 680 },
    deviceScaleFactor: 0.8,
  });
  page.setDefaultTimeout(6500);
  await page.goto("http://127.0.0.1:4255");
  const enter = page.getByRole("button", { name: "Войти в систему" });
  const home = page.getByTitle("Сменить аккаунт");
  assert.equal(await page.locator("input").count(), 0);
  await page.locator(".dn-bios").waitFor();
  await page.getByText("Video adapter").waitFor();
  if (process.env.PREVIEW) await page.screenshot({ path: "post-check.png" });
  await page.keyboard.press("Space");
  await enter.click();
  await page.waitForFunction(
    () =>
      document.querySelector(".boot-lines span")?.textContent === "operator",
  );
  await page.waitForFunction(() =>
    document
      .querySelector(".boot-lines div:nth-child(2) span")
      ?.textContent.includes("•"),
  );
  if (process.env.PREVIEW) await page.screenshot({ path: "login-check.png" });
  await page.locator(".dn-os").waitFor();
  await page.getByText("Загрузка профиля").waitFor();
  if (process.env.PREVIEW) await page.screenshot({ path: "system-check.png" });
  await home.click();
  await enter.waitFor();
  assert.equal(await page.locator(".dn-bios").count(), 0);
  await page.evaluate(() =>
    localStorage.setItem(
      "darknet.account.legacy",
      JSON.stringify({
        digest: "old",
        salt: [0],
        data: JSON.stringify({ credits: 321 }),
      }),
    ),
  );
  await page.reload();
  await page.getByLabel("Профиль", { exact: true }).selectOption("legacy");
  await enter.click();
  await page.locator(".dn-os").waitFor();
  await page.getByRole("button", { name: /Пропустить/ }).click();
  await home.waitFor();
  assert.equal((await page.locator(".coin").innerText()).trim(), "321");
  await home.click();
  await enter.waitFor();
  assert.equal(
    await page.getByLabel("Профиль", { exact: true }).inputValue(),
    "legacy",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await enter.waitFor();
  assert.equal(await page.locator(".dn-start").count(), 0);
  await enter.click();
  await home.waitFor();
  console.log(
    "BIOS, OS loading, reduced motion, old profiles and last selection passed",
  );
} finally {
  await browser.close();
  await server.close();
}
