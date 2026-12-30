import type { BrandWithModels, Model } from "./catalog.type";

export type CatalogRepository = Readonly<{
  listBrandsWithModels: () => Promise<readonly BrandWithModels[]>;
  listModels: () => Promise<readonly Model[]>;
  findBrandByName: (name: string) => Promise<BrandWithModels | null>;
  createBrand: (name: string) => Promise<BrandWithModels>;
  findModelByNameAndBrand: (
    name: string,
    brandId: string,
  ) => Promise<Model | null>;
  createModel: (name: string, brandId: string) => Promise<Model>;
}>;
