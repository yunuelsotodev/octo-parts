import { asc } from "drizzle-orm";
import type { Db } from "@/infrastructure/persistence/drizzle/client";
import {
  brands,
  models,
} from "@/infrastructure/persistence/drizzle/schema";
import type { CatalogRepository } from "../domain/catalog.repository";
import type { BrandWithModels, Model } from "../domain/catalog.type";

export const makeDrizzleCatalogRepository = (
  db: Db,
): CatalogRepository =>
  Object.freeze({
    listBrandsWithModels: async (): Promise<readonly BrandWithModels[]> => {
      const rows = await db.query.brands.findMany({
        with: { models: true },
        orderBy: [asc(brands.name)],
      });

      return rows.map((brand) => ({
        id: brand.id,
        name: brand.name,
        models: brand.models.map((model) => ({
          id: model.id,
          name: model.name,
          brandId: model.brandId,
        })),
      }));
    },

    listModels: async (): Promise<readonly Model[]> => {
      const rows = await db.query.models.findMany({
        orderBy: [asc(models.name)],
      });

      return rows.map((model) => ({
        id: model.id,
        name: model.name,
        brandId: model.brandId,
      }));
    },
  });
