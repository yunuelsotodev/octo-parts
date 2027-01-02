import { Effect, Schedule } from "effect";
import { getTerms } from "../application/search-terms";
import type { ProductScrapp } from "../domain/product-scrapp.type";

export type ScraperDependencies = Readonly<{
  amazon: Readonly<{
    search: (terms: readonly string[]) => Promise<ProductScrapp[]>;
  }>;
}>;

export type SearchProductsInput = Readonly<{
  name: string;
  model: string | null;
  brand: string | null;
  year: number | null;
}>;

export const makeSearchProductsQuery =
  (deps: ScraperDependencies) =>
  (input: SearchProductsInput): Effect.Effect<ProductScrapp[]> => {
    const terms = getTerms(input.name, input.model, input.brand, input.year);

    return Effect.tryPromise({
      try: () => deps.amazon.search(terms),
      catch: () => new Error("SCRAPER_FAILED"),
    }).pipe(
      Effect.retry(Schedule.recurs(1)),
      Effect.timeout("25 seconds"),
      Effect.catchAll(() => Effect.succeed([] as ProductScrapp[])),
    );
  };
