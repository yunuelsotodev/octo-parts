import type { CatalogRepository } from "../domain/catalog.repository";
import type { DeleteBrandInput } from "./catalog.schema";

export const makeDeleteBrand =
  (catalogRepo: CatalogRepository) =>
  async (input: DeleteBrandInput): Promise<{ id: string }> => {
    await catalogRepo.deleteBrand(input.id);
    return { id: input.id };
  };
