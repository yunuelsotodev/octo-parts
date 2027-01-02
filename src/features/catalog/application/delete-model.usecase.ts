import type { CatalogRepository } from "../domain/catalog.repository";
import type { DeleteModelInput } from "./catalog.schema";

export const makeDeleteModel =
  (catalogRepo: CatalogRepository) =>
  async (input: DeleteModelInput): Promise<{ id: string }> => {
    await catalogRepo.deleteModel(input.id);
    return { id: input.id };
  };
