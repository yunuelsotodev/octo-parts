import { chromium } from "@playwright/test";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MOBILE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

const browser = await chromium.launch({
  headless: false,
  args: ["--disable-blink-features=AutomationControlled", "--no-sandbox"],
});

const stealth = async (page) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => undefined });
    Object.defineProperty(navigator, "languages", {
      get: () => ["es-MX", "es", "en-US", "en"],
    });
    Object.defineProperty(navigator, "plugins", { get: () => [1, 2, 3, 4, 5] });
    window.chrome = { runtime: {} };
  });
};

const probe = async (name, url, opts = {}, selectors = []) => {
  const context = await browser.newContext({
    userAgent: opts.mobile ? MOBILE_UA : UA,
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
    viewport: opts.mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 900 },
    isMobile: Boolean(opts.mobile),
    hasTouch: Boolean(opts.mobile),
    extraHTTPHeaders: { "Accept-Language": "es-MX,es;q=0.9,en;q=0.8" },
  });
  const page = await context.newPage();
  await stealth(page);
  console.log(`\n=== ${name} ===`);
  try {
    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page.waitForTimeout(5000);
    console.log("status", response?.status(), "final", page.url());
    console.log("title", await page.title());
    console.log(
      "body",
      (await page.locator("body").innerText().catch(() => ""))?.slice(0, 600),
    );
    for (const selector of selectors) {
      const count = await page.locator(selector).count();
      console.log(`  ${selector} -> ${count}`);
      if (count) {
        const first = page.locator(selector).first();
        console.log(
          "    text:",
          (await first.textContent().catch(() => ""))?.slice(0, 200),
        );
        console.log(
          "    href:",
          await first.getAttribute("href").catch(() => null),
        );
      }
    }
    const fs = await import("node:fs");
    fs.writeFileSync(`/tmp/probe-${name}.html`, await page.content());
    await page.screenshot({ path: `/tmp/probe-${name}.png` }).catch(() => {});
  } catch (error) {
    console.log("ERROR", error.message);
  } finally {
    await context.close();
  }
};

await probe(
  "ml-desktop",
  "https://listado.mercadolibre.com.mx/chasis-tsuru",
  {},
  [
    "li.ui-search-layout__item",
    "a.poly-component__title",
    ".andes-money-amount__fraction",
    "img.poly-component__picture",
  ],
);

await probe(
  "ml-mobile",
  "https://www.mercadolibre.com.mx/jm/search?as_word=chasis%20tsuru",
  { mobile: true },
  [
    "li.ui-search-layout__item",
    "a.poly-component__title",
    ".andes-money-amount__fraction",
    "img.poly-component__picture",
  ],
);

await probe(
  "bing-autozone",
  "https://www.bing.com/search?q=site%3Aautozone.com.mx+chasis+tsuru&setlang=es-MX&cc=MX",
  {},
  ["li.b_algo", "li.b_algo h2 a", ".b_caption p", ".b_price", "span[class*='price']"],
);

await probe(
  "bing-ml",
  "https://www.bing.com/search?q=site%3Amercadolibre.com.mx+chasis+tsuru&setlang=es-MX&cc=MX",
  {},
  ["li.b_algo", "li.b_algo h2 a", ".b_caption p", ".b_price", "span[class*='price']"],
);

await probe(
  "ddg-autozone",
  "https://html.duckduckgo.com/html/?q=site%3Aautozone.com.mx+chasis+tsuru&kl=mx-es",
  {},
  [".result", ".result__a", ".result__snippet", ".result__url"],
);

await browser.close();
