import type { BrandWithModels, Model } from "../domain/catalog.type";

export type BrandDto = Readonly<{
  id: string;
  name: string;
  models: ModelDto[];
}>;

export type ModelDto = Readonly<Model>;

export type CatalogBrandDto = Readonly<BrandWithModels>;
