import { chromium } from "@playwright/test";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const browser = await chromium.launch({
  headless: false,
  args: [
    "--disable-blink-features=AutomationControlled",
    "--no-sandbox",
    "--disable-dev-shm-usage",
  ],
});

const context = await browser.newContext({
  userAgent: UA,
  locale: "es-MX",
  timezoneId: "America/Mexico_City",
  viewport: { width: 1366, height: 900 },
  extraHTTPHeaders: {
    "Accept-Language": "es-MX,es;q=0.9,en;q=0.8",
  },
});

await context.addInitScript(() => {
  Object.defineProperty(navigator, "webdriver", { get: () => undefined });
  Object.defineProperty(navigator, "languages", {
    get: () => ["es-MX", "es", "en-US", "en"],
  });
  Object.defineProperty(navigator, "plugins", {
    get: () => [1, 2, 3, 4, 5],
  });
  window.chrome = { runtime: {} };
});

const page = await context.newPage();

const visit = async (name, url) => {
  console.log(`\n=== ${name} ===`);
  try {
    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page.waitForTimeout(6000);
    console.log("status", response?.status(), "url", page.url());
    console.log("title", await page.title());
    console.log("body length", (await page.content()).length);
    console.log(
      "body text",
      (await page.locator("body").innerText().catch(() => ""))?.slice(0, 500),
    );
    for (const selector of [
      "article",
      '[data-testid*="product" i]',
      '[class*="product" i]',
      'a[href*="/p/"]',
      '[class*="price" i]',
      "script#__NEXT_DATA__",
    ]) {
      const count = await page.locator(selector).count();
      console.log(`  ${selector} -> ${count}`);
    }
    await page.screenshot({ path: `/tmp/autozone-${name}.png` }).catch(() => {});
    const fs = await import("node:fs");
    fs.writeFileSync(`/tmp/autozone-${name}.html`, await page.content());
  } catch (error) {
    console.log("ERROR", error.message);
  }
};

await visit("home", "https://www.autozone.com.mx/");
await visit(
  "search",
  "https://www.autozone.com.mx/searchresult?searchText=chasis+tsuru",
);
await visit(
  "search2",
  "https://www.autozone.com.mx/searchresult?searchText=chasis+tsuru",
);

await browser.close();
