import type { Product, ProductImage } from "../domain/product.type";

export type ProductImageDto = Readonly<ProductImage>;

export type ProductDto = Readonly<{
  id: string;
  slug: string;
  name: string;
  model: string | null;
  year: number | null;
  brand: string | null;
  description: string | null;
  stock: number;
  price: number;
  code: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  images: ProductImageDto[];
}>;

export type ProductListDto = Readonly<{
  items: ProductDto[];
  nextPage: number | null;
}>;

export const productImageToDto = (image: ProductImage): ProductImageDto => ({
  id: image.id,
  shortName: image.shortName,
  fullName: image.fullName,
  extension: image.extension,
  url: image.url,
});

export const productToDto = (product: Product): ProductDto => ({
  id: product.id,
  slug: product.slug,
  name: product.name,
  model: product.model,
  year: product.year,
  brand: product.brand,
  description: product.description,
  stock: product.stock,
  price: product.price,
  code: product.code,
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  images: product.images.map(productImageToDto),
});
