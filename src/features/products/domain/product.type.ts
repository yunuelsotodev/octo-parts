export type ProductImage = Readonly<{
  id: string;
  shortName: string;
  fullName: string;
  extension: string;
  url: string;
}>;

export type Product = Readonly<{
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
  images: readonly ProductImage[];
}>;

export type CreateProductData = Readonly<{
  slug: string;
  name: string;
  model: string | null;
  year: number | null;
  brand: string | null;
  description: string | null;
  stock: number;
  price: number;
  code: string | null;
  images: readonly ProductImage[];
}>;

export type UpdateProductData = Readonly<{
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
  newImages: readonly ProductImage[];
  removeImageIds: readonly string[];
}>;
