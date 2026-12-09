import type { CatalogRepository } from "../domain/catalog.repository";
import type { BrandDto, ModelDto } from "./catalog.dto";

export const makeListBrandsQuery =
  (catalogRepo: CatalogRepository) => async (): Promise<BrandDto[]> =>
    catalogRepo.listBrandsWithModels().then((brands) =>
      brands.map((brand) => ({
        id: brand.id,
        name: brand.name,
        models: brand.models.map((model) => ({
          id: model.id,
          name: model.name,
          brandId: model.brandId,
        })),
      })),
    );

export const makeListModelsQuery =
  (catalogRepo: CatalogRepository) => async (): Promise<ModelDto[]> =>
    catalogRepo.listModels().then((models) =>
      models.map((model) => ({
        id: model.id,
        name: model.name,
        brandId: model.brandId,
      })),
    );
