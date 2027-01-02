import { implement } from "@orpc/server";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import { makeR2ImageStorage } from "@/infrastructure/storage/r2.storage";
import type { AppContext } from "@/lib/orpc/context";
import { logSessionActivity } from "@/features/users/application/activity-logger";
import { formatCurrency } from "@/shared/lib/format-currency";
import {
  makeCreateEstablishmentUseCase,
  makeCreatePurchaseUseCase,
  makeDeleteEstablishmentUseCase,
  makeDeletePurchaseUseCase,
  makeListEstablishmentsQuery,
  makeListPurchasesQuery,
  makeUpdateEstablishmentUseCase,
  makeUpdatePurchaseUseCase,
} from "../application/purchase.queries";
import { makeDrizzlePurchaseRepository } from "../infrastructure/drizzle-purchase.repository";
import { purchaseContract } from "./purchase.contract";

const purchaseRepo = makeDrizzlePurchaseRepository(db);
const imageStorage = makeR2ImageStorage();
const listPurchasesQuery = makeListPurchasesQuery(purchaseRepo);
const createPurchaseUseCase = makeCreatePurchaseUseCase({
  purchaseRepo,
  imageStorage,
});
const updatePurchaseUseCase = makeUpdatePurchaseUseCase({
  purchaseRepo,
  imageStorage,
});
const deletePurchaseUseCase = makeDeletePurchaseUseCase({
  purchaseRepo,
  imageStorage,
});
const listEstablishmentsQuery = makeListEstablishmentsQuery(purchaseRepo);
const createEstablishmentUseCase = makeCreateEstablishmentUseCase(purchaseRepo);
const updateEstablishmentUseCase = makeUpdateEstablishmentUseCase(purchaseRepo);
const deleteEstablishmentUseCase = makeDeleteEstablishmentUseCase(purchaseRepo);

const os = implement({ purchases: purchaseContract }).$context<AppContext>();

const requireAdmin = os.middleware(async ({ context, next, errors }) => {
  const session = await auth.api.getSession({ headers: context.headers });

  if (!session) {
    throw errors.UNAUTHORIZED();
  }

  if ((session.user as { role?: string }).role !== "admin") {
    throw errors.FORBIDDEN();
  }

  return next();
});

type PurchaseErrorHelpers = Readonly<{
  NOT_FOUND: (options: {
    data: { resource: string; id: string };
  }) => Error;
  VALIDATION: (options: { data: { detail: string } }) => Error;
  UPLOAD_FAILED: () => Error;
  INTERNAL: () => Error;
}>;

const mapPurchaseError = (
  error: unknown,
  errors: PurchaseErrorHelpers,
  purchaseId?: string,
): never => {
  if (error instanceof Error) {
    if (error.message === "PRODUCT_NOT_FOUND") {
      throw errors.VALIDATION({
        data: { detail: "El producto seleccionado no existe" },
      });
    }

    if (error.message === "PLACE_NOT_FOUND") {
      throw errors.VALIDATION({
        data: { detail: "El lugar seleccionado no existe" },
      });
    }

    if (error.message === "TOO_MANY_IMAGES") {
      throw errors.VALIDATION({
        data: { detail: "Solo puedes tener hasta 5 imagenes por producto" },
      });
    }

    if (error.message === "UPLOAD_FAILED") {
      throw errors.UPLOAD_FAILED();
    }

    if (error.message === "PURCHASE_NOT_FOUND") {
      throw errors.NOT_FOUND({
        data: { resource: "purchase", id: purchaseId ?? "" },
      });
    }
  }

  throw errors.INTERNAL();
};

export const listPurchases = os.purchases.list
  .use(requireAdmin)
  .handler(async ({ input }) => listPurchasesQuery(input));

export const createPurchase = os.purchases.create
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const purchase = await createPurchaseUseCase(input);
      await logSessionActivity(context.headers, {
        action: "purchase.create",
        entityType: "purchase",
        entityId: purchase.id,
        description:
          purchase.type === "producto"
            ? `Registró la compra de «${purchase.productName ?? "Producto"}» (${purchase.amount} ${purchase.amount === 1 ? "unidad" : "unidades"}) por ${formatCurrency(purchase.total)}`
            : `Registró el gasto «${purchase.description ?? "Gasto"}» por ${formatCurrency(purchase.total)}`,
      });
      return purchase;
    } catch (error) {
      return mapPurchaseError(error, errors);
    }
  });

export const updatePurchase = os.purchases.update
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const purchase = await updatePurchaseUseCase(input);
      await logSessionActivity(context.headers, {
        action: "purchase.update",
        entityType: "purchase",
        entityId: purchase.id,
        description:
          purchase.type === "producto"
            ? `Editó el registro de compra de «${purchase.productName ?? "Producto"}» por ${formatCurrency(purchase.total)}`
            : `Editó el gasto «${purchase.description ?? "Gasto"}» por ${formatCurrency(purchase.total)}`,
      });
      return purchase;
    } catch (error) {
      return mapPurchaseError(error, errors, input.id);
    }
  });

export const deletePurchase = os.purchases.delete
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const existing = await purchaseRepo.findById(input.id);
      const result = await deletePurchaseUseCase(input);
      await logSessionActivity(context.headers, {
        action: "purchase.delete",
        entityType: "purchase",
        entityId: input.id,
        description:
          existing?.type === "gasto"
            ? `Eliminó el gasto «${existing.description ?? "Gasto"}» por ${formatCurrency(existing.total)}`
            : `Eliminó el registro de compra de «${existing?.productName ?? "Producto"}» por ${formatCurrency(existing?.total ?? 0)}`,
      });
      return result;
    } catch (error) {
      return mapPurchaseError(error, errors, input.id);
    }
  });

export const listEstablishments = os.purchases.establishments
  .use(requireAdmin)
  .handler(async () => [...(await listEstablishmentsQuery())]);

export const createEstablishment = os.purchases.createEstablishment
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const place = await createEstablishmentUseCase(input);
      await logSessionActivity(context.headers, {
        action: "place.create",
        entityType: "establishment",
        entityId: place.id,
        description: `Agregó el lugar «${place.name}»`,
      });
      return place;
    } catch {
      throw errors.INTERNAL();
    }
  });

export const updateEstablishment = os.purchases.updateEstablishment
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const place = await updateEstablishmentUseCase(input);
      await logSessionActivity(context.headers, {
        action: "place.update",
        entityType: "establishment",
        entityId: place.id,
        description: `Editó el lugar «${place.name}»`,
      });
      return place;
    } catch (error) {
      if (error instanceof Error && error.message === "PLACE_NOT_FOUND") {
        throw errors.NOT_FOUND({
          data: { resource: "establishment", id: input.id },
        });
      }

      throw errors.INTERNAL();
    }
  });

export const deleteEstablishment = os.purchases.deleteEstablishment
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const places = await listEstablishmentsQuery();
      const existing = places.find((place) => place.id === input.id);
      const result = await deleteEstablishmentUseCase(input);
      await logSessionActivity(context.headers, {
        action: "place.delete",
        entityType: "establishment",
        entityId: input.id,
        description: `Eliminó el lugar «${existing?.name ?? input.id}»`,
      });
      return result;
    } catch (error) {
      if (error instanceof Error && error.message === "PLACE_NOT_FOUND") {
        throw errors.NOT_FOUND({
          data: { resource: "establishment", id: input.id },
        });
      }

      throw errors.INTERNAL();
    }
  });
