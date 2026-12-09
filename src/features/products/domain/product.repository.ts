import type { ProductFilters } from "@/shared/types/product-filters";
import type {
  CreateProductData,
  Product,
  UpdateProductData,
} from "./product.type";

export type ProductListParams = Readonly<{
  filters: ProductFilters;
  page?: number;
  take?: number;
}>;

export type ProductRepository = Readonly<{
  findMany: (params: ProductListParams) => Promise<readonly Product[]>;
  findById: (id: string) => Promise<Product | null>;
  create: (data: CreateProductData, tx?: unknown) => Promise<Product>;
  update: (data: UpdateProductData, tx?: unknown) => Promise<Product>;
  remove: (id: string, tx?: unknown) => Promise<void>;
}>;
