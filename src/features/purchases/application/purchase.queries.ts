import type { PurchaseRepository } from "../domain/purchase.repository";
import type {
  Establishment,
  PurchaseFilters,
  PurchaseRecord,
} from "../domain/purchase.type";
import type {
  CreateEstablishmentInput,
  CreatePurchaseInput,
  ListPurchasesInput,
} from "./purchase.schema";

export const makeListEstablishmentsQuery =
  (repo: PurchaseRepository) => (): Promise<readonly Establishment[]> =>
    repo.listEstablishments();

export const makeCreateEstablishmentUseCase =
  (repo: PurchaseRepository) =>
  (input: CreateEstablishmentInput): Promise<Establishment> =>
    repo.createEstablishment({
      name: input.name,
      address: input.address?.trim() || null,
    });

export const makeListPurchasesQuery =
  (repo: PurchaseRepository) =>
  (input: ListPurchasesInput): Promise<readonly PurchaseRecord[]> =>
    repo.list({
      type: input.type,
      from: input.from,
      to: input.to,
      placeId: input.placeId,
    });

export const makeCreatePurchaseUseCase =
  (repo: PurchaseRepository) =>
  (input: CreatePurchaseInput): Promise<PurchaseRecord> => {
    const placeId = input.placeId?.trim() || null;

    if (input.type === "producto") {
      return repo.create({
        type: "producto",
        productId: input.productId,
        amount: input.amount,
        price: input.price,
        salePrice: input.salePrice,
        description: input.description.trim() || null,
        purchaseDate: input.purchaseDate,
        placeId,
      });
    }

    return repo.create({
      type: "gasto",
      description: input.description,
      price: input.price,
      purchaseDate: input.purchaseDate,
      placeId,
    });
  };
