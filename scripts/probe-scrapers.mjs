import { chromium } from "@playwright/test";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const browser = await chromium.launch({ headless: true });

const probe = async (name, url, selectors) => {
  const context = await browser.newContext({
    userAgent: USER_AGENT,
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
    viewport: { width: 1366, height: 900 },
  });
  const page = await context.newPage();
  console.log(`\n=== ${name} ===`);
  try {
    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page.waitForTimeout(4000);
    console.log("status", response?.status(), "final", page.url());
    console.log("title", await page.title());
    for (const selector of selectors) {
      const count = await page.locator(selector).count();
      console.log(`  ${selector} -> ${count}`);
      if (count > 0) {
        const first = page.locator(selector).first();
        console.log(
          "    text:",
          (await first.textContent().catch(() => ""))?.slice(0, 160),
        );
        console.log(
          "    href:",
          await first.getAttribute("href").catch(() => null),
        );
      }
    }
    const html = await page.content();
    console.log("html length", html.length);
    await page.screenshot({ path: `/tmp/${name}.png` }).catch(() => {});
    await import("node:fs").then((fs) =>
      fs.writeFileSync(`/tmp/${name}.html`, html),
    );
  } catch (error) {
    console.log("ERROR", error.message);
  } finally {
    await context.close();
  }
};

await probe(
  "amazon",
  "https://www.amazon.com.mx/s?k=chasis+tsuru",
  [
    '[data-component-type="s-search-result"]',
    '[data-cy="title-recipe"] span',
    "h2 span",
    ".a-price .a-offscreen",
    ".a-price-whole",
    ".s-image",
    'a.a-link-normal[href*="/dp/"]',
  ],
);

await probe(
  "autozone",
  "https://www.autozone.com.mx/searchresult?searchText=chasis+tsuru",
  [
    "article",
    '[data-testid*="product" i]',
    '[class*="product" i]',
    'a[href*="/p/"]',
    '[class*="price" i]',
    'img[src*="autozone" i]',
    "script#__NEXT_DATA__",
  ],
);

await probe(
  "mercadolibre",
  "https://listado.mercadolibre.com.mx/chasis-tsuru",
  [
    "li.ui-search-layout__item",
    "a.poly-component__title",
    "h2.poly-box",
    ".andes-money-amount__fraction",
    "img.poly-component__picture",
    "a.ui-search-link",
    "script#__NEXT_DATA__",
  ],
);

await browser.close();
