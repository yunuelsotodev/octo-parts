import type { CatalogRepository } from "../domain/catalog.repository";
import type { BrandDto } from "./catalog.dto";
import type { CreateBrandInput } from "./catalog.schema";

const brandToDto = (brand: {
  id: string;
  name: string;
  models: readonly { id: string; name: string; brandId: string | null }[];
}): BrandDto => ({
  id: brand.id,
  name: brand.name,
  models: brand.models.map((model) => ({
    id: model.id,
    name: model.name,
    brandId: model.brandId,
  })),
});

export const makeCreateBrand =
  (catalogRepo: CatalogRepository) =>
  async (input: CreateBrandInput): Promise<BrandDto> => {
    const existing = await catalogRepo.findBrandByName(input.name);
    const brand = existing ?? (await catalogRepo.createBrand(input.name));

    return brandToDto(brand);
  };
