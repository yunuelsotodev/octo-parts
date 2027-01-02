import type { CatalogRepository } from "../domain/catalog.repository";
import type { BrandDto, ModelDto } from "./catalog.dto";
import type { UpdateModelInput } from "./catalog.schema";

export type UpdateModelResult = Readonly<{
  brand: BrandDto;
  model: ModelDto;
}>;

export const makeUpdateModelWithBrand =
  (catalogRepo: CatalogRepository) =>
  async (input: UpdateModelInput): Promise<UpdateModelResult> => {
    let brand = await catalogRepo.findBrandByName(input.brandName);

    if (!brand) {
      brand = await catalogRepo.createBrand(input.brandName);
    }

    const model = await catalogRepo.updateModel(
      input.id,
      input.modelName,
      brand.id,
    );

    const models = brand.models.some((item) => item.id === model.id)
      ? brand.models.map((item) => (item.id === model.id ? model : item))
      : [...brand.models, model];

    return {
      brand: {
        id: brand.id,
        name: brand.name,
        models: models.map((item) => ({
          id: item.id,
          name: item.name,
          brandId: item.brandId,
        })),
      },
      model: {
        id: model.id,
        name: model.name,
        brandId: model.brandId,
      },
    };
  };
