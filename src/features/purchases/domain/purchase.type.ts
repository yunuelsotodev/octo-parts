export type PurchaseType = "producto" | "gasto";

export type Establishment = Readonly<{
  id: string;
  name: string;
  address: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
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
  type?: PurchaseType;
  from?: string;
  to?: string;
  placeId?: string;
}>;

export type CreateEstablishmentData = Readonly<{
  name: string;
  address: string | null;
}>;

export type CreateProductPurchaseData = Readonly<{
  type: "producto";
  productId: string;
  amount: number;
  price: number;
  salePrice: number;
  description: string | null;
  purchaseDate: string;
  placeId: string | null;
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
