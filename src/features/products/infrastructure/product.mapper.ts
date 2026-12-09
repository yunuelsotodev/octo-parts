import type {
  ImageRow,
  ProductRow,
} from "@/infrastructure/persistence/drizzle/schema";
import type { Product, ProductImage } from "../domain/product.type";

export const imageRowToDomain = (row: ImageRow): ProductImage => ({
  id: row.id,
  shortName: row.shortName,
  fullName: row.fullName,
  extension: row.extension,
  url: row.url,
});

export const productRowToDomain = (
  row: ProductRow & { images?: readonly ImageRow[] },
): Product => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  model: row.model,
  year: row.year,
  brand: row.brand,
  description: row.description,
  stock: row.stock,
  price: row.price,
  code: row.code,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  images: (row.images ?? []).map(imageRowToDomain),
});
