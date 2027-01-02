import { chromium } from "@playwright/test";
import type { ProductScrapp } from "../domain/product-scrapp.type";

export const searchAmazonProducts = async (
  terms: readonly string[],
): Promise<ProductScrapp[]> => {
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage();
    const url = `https://www.amazon.com.mx/s?k=${terms.join("+")}`;

    await page.goto(url);

    return await page.$$eval('div[role="listitem"]', (results) =>
      results.slice(0, 10).map((el) => ({
        title:
          el.querySelector('[data-cy="title-recipe"] span')?.textContent ?? "",
        price: el.querySelector(".a-price-whole")?.textContent ?? null,
        image: el.querySelector(".s-image")?.getAttribute("src") ?? null,
        url:
          "https://www.amazon.com.mx/" +
          (el.querySelector("a")?.getAttribute("href") ?? ""),
      })),
    );
  } finally {
    await browser.close();
  }
};
