import type {
  CreateEstablishmentData,
  CreatePurchaseData,
  Establishment,
  PurchaseFilters,
  PurchaseRecord,
} from "./purchase.type";

export type PurchaseRepository = Readonly<{
  listEstablishments: () => Promise<readonly Establishment[]>;
  createEstablishment: (
    data: CreateEstablishmentData,
  ) => Promise<Establishment>;
  list: (filters: PurchaseFilters) => Promise<readonly PurchaseRecord[]>;
  create: (data: CreatePurchaseData) => Promise<PurchaseRecord>;
}>;
