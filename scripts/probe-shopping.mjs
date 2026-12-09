import { chromium } from "@playwright/test";

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({
  userAgent:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  locale: "es-MX",
  timezoneId: "America/Mexico_City",
  viewport: { width: 1366, height: 900 },
});
const page = await ctx.newPage();

for (const [name, url] of [
  ["bing-shop", "https://www.bing.com/shop?q=chasis+tsuru&setlang=es-MX&cc=MX"],
  ["bing-shop-autozone", "https://www.bing.com/shop?q=autozone+chasis+tsuru&setlang=es-MX&cc=MX"],
  ["google-shop", "https://www.google.com/search?q=chasis+tsuru&tbm=shop&hl=es-MX&gl=mx"],
]) {
  console.log(`\n=== ${name} ===`);
  try {
    const r = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(5000);
    console.log("status", r?.status(), "final", page.url(), "title", await page.title());
    const text = await page.locator("body").innerText().catch(() => "");
    console.log("body", text.slice(0, 500).replace(/\s+/g, " "));
    for (const sel of [
      "li.br-item",
      "[data-testid*='product']",
      "[class*='product']",
      "[class*='br-']",
      "[class*='price']",
      "a[href*='autozone']",
      "a[href*='mercadolibre']",
    ]) {
      const count = await page.locator(sel).count();
      if (count) console.log(`  ${sel} -> ${count}`);
    }
    const fs = await import("node:fs");
    fs.writeFileSync(`/tmp/${name}.html`, await page.content());
  } catch (e) {
    console.log("ERROR", e.message);
  }
}
await browser.close();
