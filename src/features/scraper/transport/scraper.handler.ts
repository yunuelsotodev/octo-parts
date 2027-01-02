import { implement } from "@orpc/server";
import { Effect } from "effect";
import { auth } from "@/infrastructure/auth/auth";
import type { AppContext } from "@/lib/orpc/context";
import { makeSearchProductsQuery } from "../application/search-products.query";
import { searchAmazonProducts } from "../infrastructure/amazon.scraper";
import { scraperContract } from "./scraper.contract";

const searchProductsQuery = makeSearchProductsQuery({
  amazon: { search: searchAmazonProducts },
});

const os = implement({ scraper: scraperContract }).$context<AppContext>();

const requireAdmin = os.middleware(async ({ context, next, errors }) => {
  const session = await auth.api.getSession({ headers: context.headers });

  if (!session) {
    throw errors.UNAUTHORIZED();
  }

  if ((session.user as { role?: string }).role !== "admin") {
    throw errors.FORBIDDEN();
  }

  return next();
});

export const searchProducts = os.scraper.search
  .use(requireAdmin)
  .handler(async ({ input }) =>
    Effect.runPromise(searchProductsQuery(input)),
  );
