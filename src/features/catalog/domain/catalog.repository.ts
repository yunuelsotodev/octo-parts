import type { BrandWithModels, Model } from "./catalog.type";

export type CatalogRepository = Readonly<{
  listBrandsWithModels: () => Promise<readonly BrandWithModels[]>;
  listModels: () => Promise<readonly Model[]>;
  findBrandById: (id: string) => Promise<BrandWithModels | null>;
  findBrandByName: (name: string) => Promise<BrandWithModels | null>;
  createBrand: (name: string) => Promise<BrandWithModels>;
  updateBrand: (id: string, name: string) => Promise<BrandWithModels>;
  deleteBrand: (id: string) => Promise<void>;
  findModelByNameAndBrand: (
    name: string,
    brandId: string,
  ) => Promise<Model | null>;
  createModel: (name: string, brandId: string) => Promise<Model>;
  updateModel: (id: string, name: string, brandId: string) => Promise<Model>;
  deleteModel: (id: string) => Promise<void>;
}>;
