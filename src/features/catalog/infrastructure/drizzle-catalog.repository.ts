import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/infrastructure/persistence/drizzle/client";
import {
  brands,
  models,
} from "@/infrastructure/persistence/drizzle/schema";
import type { CatalogRepository } from "../domain/catalog.repository";
import type { BrandWithModels, Model } from "../domain/catalog.type";

const normalize = (value: string) => value.trim().toLocaleLowerCase();

const toModel = (model: {
  id: string;
  name: string;
  brandId: string | null;
}): Model => ({
  id: model.id,
  name: model.name,
  brandId: model.brandId,
});

const toBrandWithModels = (brand: {
  id: string;
  name: string;
  models: Array<{ id: string; name: string; brandId: string | null }>;
}): BrandWithModels => ({
  id: brand.id,
  name: brand.name,
  models: brand.models.map(toModel),
});

export const makeDrizzleCatalogRepository = (
  db: Db,
): CatalogRepository =>
  Object.freeze({
    listBrandsWithModels: async (): Promise<readonly BrandWithModels[]> => {
      const rows = await db.query.brands.findMany({
        with: { models: true },
        orderBy: [asc(brands.name)],
      });

      return rows.map(toBrandWithModels);
    },

    listModels: async (): Promise<readonly Model[]> => {
      const rows = await db.query.models.findMany({
        orderBy: [asc(models.name)],
      });

      return rows.map(toModel);
    },

    findBrandByName: async (name: string): Promise<BrandWithModels | null> => {
      const row = await db.query.brands.findFirst({
        where: eq(sql`lower(${brands.name})`, normalize(name)),
        with: { models: true },
      });

      return row ? toBrandWithModels(row) : null;
    },

    createBrand: async (name: string): Promise<BrandWithModels> => {
      const [row] = await db
        .insert(brands)
        .values({ name: name.trim() })
        .returning();

      return { id: row.id, name: row.name, models: [] };
    },

    findModelByNameAndBrand: async (
      name: string,
      brandId: string,
    ): Promise<Model | null> => {
      const row = await db.query.models.findFirst({
        where: and(
          eq(sql`lower(${models.name})`, normalize(name)),
          eq(models.brandId, brandId),
        ),
      });

      return row ? toModel(row) : null;
    },

    createModel: async (name: string, brandId: string): Promise<Model> => {
      const [row] = await db
        .insert(models)
        .values({ name: name.trim(), brandId })
        .returning();

      return toModel(row);
    },
  });
