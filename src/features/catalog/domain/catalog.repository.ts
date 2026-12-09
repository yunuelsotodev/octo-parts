import type { BrandWithModels, Model } from "./catalog.type";

export type CatalogRepository = Readonly<{
  listBrandsWithModels: () => Promise<readonly BrandWithModels[]>;
  listModels: () => Promise<readonly Model[]>;
}>;
