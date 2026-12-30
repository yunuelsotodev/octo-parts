import { implement } from "@orpc/server";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import type { AppContext } from "@/lib/orpc/context";
import {
  makeListBrandsQuery,
  makeListModelsQuery,
} from "../application/catalog.queries";
import { makeCreateBrand } from "../application/create-brand.usecase";
import { makeCreateModelWithBrand } from "../application/create-model-with-brand.usecase";
import { makeDrizzleCatalogRepository } from "../infrastructure/drizzle-catalog.repository";
import { catalogContract } from "./catalog.contract";

const catalogRepo = makeDrizzleCatalogRepository(db);
const listBrandsQuery = makeListBrandsQuery(catalogRepo);
const listModelsQuery = makeListModelsQuery(catalogRepo);
const createBrandUseCase = makeCreateBrand(catalogRepo);
const createModelWithBrandUseCase = makeCreateModelWithBrand(catalogRepo);

const os = implement({ catalog: catalogContract }).$context<AppContext>();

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

export const listBrands = os.catalog.brands
  .use(requireAdmin)
  .handler(async () => listBrandsQuery());

export const listModels = os.catalog.models
  .use(requireAdmin)
  .handler(async () => listModelsQuery());

export const createBrand = os.catalog.createBrand
  .use(requireAdmin)
  .handler(async ({ input, errors }) => {
    try {
      return await createBrandUseCase(input);
    } catch {
      throw errors.INTERNAL();
    }
  });

export const createModel = os.catalog.createModel
  .use(requireAdmin)
  .handler(async ({ input, errors }) => {
    try {
      return await createModelWithBrandUseCase(input);
    } catch {
      throw errors.INTERNAL();
    }
  });
