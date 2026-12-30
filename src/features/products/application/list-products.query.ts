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
    const page = input.page ?? 1;
    const take = input.take ?? 10;
    const products = await productRepo.findMany({
      ...input,
      page,
      take: take + 1,
    });
    const hasMore = products.length > take;
    const items = hasMore ? products.slice(0, take) : products;

    return {
      items: items.map(productToDto),
      nextPage: hasMore ? page + 1 : null,
    };
  };
