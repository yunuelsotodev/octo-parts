import type { ProductFilters } from "@/shared/types/product-filters";
import type { ProductRepository } from "../domain/product.repository";
import {
  productToDto,
  type ProductListDto,
} from "./product.dto";

export type ListProductsQueryInput = Readonly<{
  filters: ProductFilters;
  page?: number;
  take?: number;
}>;

export const makeListProductsQuery =
  (productRepo: ProductRepository) =>
  async (input: ListProductsQueryInput): Promise<ProductListDto> => {
    const products = await productRepo.findMany(input);
    return { items: products.map(productToDto) };
  };
