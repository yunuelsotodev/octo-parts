import type { CatalogRepository } from "../domain/catalog.repository";
import type { BrandDto } from "./catalog.dto";
import type { UpdateBrandInput } from "./catalog.schema";

export const makeUpdateBrand =
  (catalogRepo: CatalogRepository) =>
  async (input: UpdateBrandInput): Promise<BrandDto> => {
    const brand = await catalogRepo.updateBrand(input.id, input.name);

    return {
      id: brand.id,
      name: brand.name,
      models: brand.models.map((model) => ({
        id: model.id,
        name: model.name,
        brandId: model.brandId,
      })),
    };
  };
