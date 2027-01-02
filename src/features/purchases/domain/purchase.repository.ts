import type {
  CreateEstablishmentData,
  CreatePurchaseData,
  DeletePurchaseResult,
  Establishment,
  PurchaseFilters,
  PurchaseImageRef,
  PurchaseListParams,
  PurchaseRecord,
  PurchaseSummary,
  UpdateEstablishmentData,
  UpdatePurchaseData,
  UpdatePurchaseResult,
} from "./purchase.type";

export type PurchaseRepository = Readonly<{
  listEstablishments: () => Promise<readonly Establishment[]>;
  createEstablishment: (
    data: CreateEstablishmentData,
  ) => Promise<Establishment>;
  updateEstablishment: (
    data: UpdateEstablishmentData,
  ) => Promise<Establishment>;
  removeEstablishment: (id: string) => Promise<{ id: string }>;
  list: (params: PurchaseListParams) => Promise<readonly PurchaseRecord[]>;
  summarize: (filters: PurchaseFilters) => Promise<PurchaseSummary>;
  findById: (id: string) => Promise<PurchaseRecord | null>;
  getProductImages: (
    productId: string,
  ) => Promise<readonly PurchaseImageRef[]>;
  create: (data: CreatePurchaseData) => Promise<PurchaseRecord>;
  update: (data: UpdatePurchaseData) => Promise<UpdatePurchaseResult>;
  remove: (id: string) => Promise<DeletePurchaseResult>;
}>;
