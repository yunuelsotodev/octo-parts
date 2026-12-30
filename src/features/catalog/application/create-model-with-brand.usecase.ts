import type { CatalogRepository } from "../domain/catalog.repository";
import type { BrandDto, ModelDto } from "./catalog.dto";
import type { CreateModelInput } from "./catalog.schema";

export type CreateModelResult = Readonly<{
  brand: BrandDto;
  model: ModelDto;
}>;

export const makeCreateModelWithBrand =
  (catalogRepo: CatalogRepository) =>
  async (input: CreateModelInput): Promise<CreateModelResult> => {
    let brand = await catalogRepo.findBrandByName(input.brandName);

    if (!brand) {
      brand = await catalogRepo.createBrand(input.brandName);
    }

    const existingModel = await catalogRepo.findModelByNameAndBrand(
      input.modelName,
      brand.id,
    );

    const model =
      existingModel ?? (await catalogRepo.createModel(input.modelName, brand.id));

    const models = brand.models.some((item) => item.id === model.id)
      ? brand.models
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
