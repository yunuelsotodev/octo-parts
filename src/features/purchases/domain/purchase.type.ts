import type { UploadedImage } from "@/features/products/domain/image-storage.port";

export type PurchaseType = "producto" | "gasto";

export type Establishment = Readonly<{
  id: string;
  name: string;
  address: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}>;

export type PurchaseImageRef = Readonly<{
  id: string;
  shortName: string;
  fullName: string;
  extension: string;
  url: string;
  productId: string;
  purchaseOrderId: string | null;
}>;

export type DeletePurchaseResult = Readonly<{
  id: string;
  imageKeys: readonly string[];
}>;

export type PurchaseRecord = Readonly<{
  id: string;
  type: PurchaseType;
  productId: string | null;
  productName: string | null;
  amount: number;
  price: number;
  salePrice: number | null;
  description: string | null;
  purchaseDate: string;
  placeId: string | null;
  placeName: string | null;
  placeAddress: string | null;
  total: number;
  createdAt: Date | null;
  updatedAt: Date | null;
}>;

export type PurchaseFilters = Readonly<{
  search?: string;
  type?: PurchaseType;
  from?: string;
  to?: string;
  placeId?: string;
}>;

export type PurchaseListParams = Readonly<{
  filters: PurchaseFilters;
  page: number;
  take: number;
}>;

export type PurchaseSummary = Readonly<{
  overallCount: number;
  overallTotal: number;
  filteredCount: number;
  filteredTotal: number;
}>;

export type CreateEstablishmentData = Readonly<{
  name: string;
  address: string | null;
}>;

export type UpdateEstablishmentData = Readonly<{
  id: string;
  name: string;
  address: string | null;
}>;

export type NewProductData = Readonly<{
  name: string;
  brand: string | null;
  model: string | null;
  year: number | null;
  description: string | null;
  code: string | null;
}>;

export type CreateProductPurchaseData = Readonly<{
  type: "producto";
  productId: string;
  newProduct: NewProductData | null;
  amount: number;
  price: number;
  salePrice: number;
  description: string | null;
  purchaseDate: string;
  placeId: string | null;
  images: readonly UploadedImage[];
  imageRemoves: readonly string[];
}>;

export type CreateExpenseData = Readonly<{
  type: "gasto";
  description: string;
  price: number;
  purchaseDate: string;
  placeId: string | null;
}>;

export type CreatePurchaseData =
  | CreateProductPurchaseData
  | CreateExpenseData;

export type UpdateProductPurchaseData = Readonly<{
  id: string;
  type: "producto";
  productId: string;
  newProduct: NewProductData | null;
  amount: number;
  price: number;
  salePrice: number;
  description: string | null;
  purchaseDate: string;
  placeId: string | null;
  images: readonly UploadedImage[];
  imageRemoves: readonly string[];
}>;

export type UpdatePurchaseResult = Readonly<{
  purchase: PurchaseRecord;
  imageKeys: readonly string[];
}>;

export type UpdateExpenseData = Readonly<{
  id: string;
  type: "gasto";
  description: string;
  price: number;
  purchaseDate: string;
  placeId: string | null;
}>;

export type UpdatePurchaseData =
  | UpdateProductPurchaseData
  | UpdateExpenseData;
