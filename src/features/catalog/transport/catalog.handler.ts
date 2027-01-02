import { implement } from "@orpc/server";
import { eq } from "drizzle-orm";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import { models } from "@/infrastructure/persistence/drizzle/schema";
import type { AppContext } from "@/lib/orpc/context";
import { logSessionActivity } from "@/features/users/application/activity-logger";
import {
  makeListBrandsQuery,
  makeListModelsQuery,
} from "../application/catalog.queries";
import { makeCreateBrand } from "../application/create-brand.usecase";
import { makeCreateModelWithBrand } from "../application/create-model-with-brand.usecase";
import { makeDeleteBrand } from "../application/delete-brand.usecase";
import { makeDeleteModel } from "../application/delete-model.usecase";
import { makeUpdateBrand } from "../application/update-brand.usecase";
import { makeUpdateModelWithBrand } from "../application/update-model-with-brand.usecase";
import { makeDrizzleCatalogRepository } from "../infrastructure/drizzle-catalog.repository";
import { catalogContract } from "./catalog.contract";

const catalogRepo = makeDrizzleCatalogRepository(db);
const listBrandsQuery = makeListBrandsQuery(catalogRepo);
const listModelsQuery = makeListModelsQuery(catalogRepo);
const createBrandUseCase = makeCreateBrand(catalogRepo);
const updateBrandUseCase = makeUpdateBrand(catalogRepo);
const deleteBrandUseCase = makeDeleteBrand(catalogRepo);
const createModelWithBrandUseCase = makeCreateModelWithBrand(catalogRepo);
const updateModelWithBrandUseCase = makeUpdateModelWithBrand(catalogRepo);
const deleteModelUseCase = makeDeleteModel(catalogRepo);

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
  .handler(async ({ input, errors, context }) => {
    try {
      const brand = await createBrandUseCase(input);
      await logSessionActivity(context.headers, {
        action: "catalog.brand_create",
        entityType: "brand",
        entityId: brand.id,
        description: `Agregó la marca «${brand.name}»`,
      });
      return brand;
    } catch {
      throw errors.INTERNAL();
    }
  });

export const updateBrand = os.catalog.updateBrand
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const brand = await updateBrandUseCase(input);
      await logSessionActivity(context.headers, {
        action: "catalog.brand_update",
        entityType: "brand",
        entityId: brand.id,
        description: `Editó la marca «${brand.name}»`,
      });
      return brand;
    } catch (error) {
      if (error instanceof Error && error.message === "BRAND_NOT_FOUND") {
        throw errors.NOT_FOUND({ data: { resource: "brand", id: input.id } });
      }

      throw errors.INTERNAL();
    }
  });

export const deleteBrand = os.catalog.deleteBrand
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const existing = await catalogRepo.findBrandById(input.id);
      const result = await deleteBrandUseCase(input);
      await logSessionActivity(context.headers, {
        action: "catalog.brand_delete",
        entityType: "brand",
        entityId: input.id,
        description: `Eliminó la marca «${existing?.name ?? input.id}»`,
      });
      return result;
    } catch (error) {
      if (error instanceof Error && error.message === "BRAND_NOT_FOUND") {
        throw errors.NOT_FOUND({ data: { resource: "brand", id: input.id } });
      }

      throw errors.INTERNAL();
    }
  });

export const createModel = os.catalog.createModel
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const result = await createModelWithBrandUseCase(input);
      await logSessionActivity(context.headers, {
        action: "catalog.model_create",
        entityType: "model",
        entityId: result.model.id,
        description: `Agregó el modelo «${result.model.name}» a la marca «${result.brand.name}»`,
      });
      return result;
    } catch {
      throw errors.INTERNAL();
    }
  });

export const updateModel = os.catalog.updateModel
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const result = await updateModelWithBrandUseCase(input);
      await logSessionActivity(context.headers, {
        action: "catalog.model_update",
        entityType: "model",
        entityId: result.model.id,
        description: `Editó el modelo «${result.model.name}» de la marca «${result.brand.name}»`,
      });
      return result;
    } catch (error) {
      if (error instanceof Error && error.message === "MODEL_NOT_FOUND") {
        throw errors.NOT_FOUND({ data: { resource: "model", id: input.id } });
      }

      throw errors.INTERNAL();
    }
  });

export const deleteModel = os.catalog.deleteModel
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const [existing] = await db
        .select({ name: models.name })
        .from(models)
        .where(eq(models.id, input.id))
        .limit(1);
      const result = await deleteModelUseCase(input);
      await logSessionActivity(context.headers, {
        action: "catalog.model_delete",
        entityType: "model",
        entityId: input.id,
        description: `Eliminó el modelo «${existing?.name ?? input.id}»`,
      });
      return result;
    } catch (error) {
      if (error instanceof Error && error.message === "MODEL_NOT_FOUND") {
        throw errors.NOT_FOUND({ data: { resource: "model", id: input.id } });
      }

      throw errors.INTERNAL();
    }
  });
