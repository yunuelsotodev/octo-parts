import { implement } from "@orpc/server";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import type { AppContext } from "@/lib/orpc/context";
import {
  makeCreateEstablishmentUseCase,
  makeCreatePurchaseUseCase,
  makeListEstablishmentsQuery,
  makeListPurchasesQuery,
} from "../application/purchase.queries";
import { makeDrizzlePurchaseRepository } from "../infrastructure/drizzle-purchase.repository";
import { purchaseContract } from "./purchase.contract";

const purchaseRepo = makeDrizzlePurchaseRepository(db);
const listPurchasesQuery = makeListPurchasesQuery(purchaseRepo);
const createPurchaseUseCase = makeCreatePurchaseUseCase(purchaseRepo);
const listEstablishmentsQuery = makeListEstablishmentsQuery(purchaseRepo);
const createEstablishmentUseCase = makeCreateEstablishmentUseCase(purchaseRepo);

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

export const listPurchases = os.purchases.list
  .use(requireAdmin)
  .handler(async ({ input }) => ({
    items: [...(await listPurchasesQuery(input))],
  }));

export const createPurchase = os.purchases.create
  .use(requireAdmin)
  .handler(async ({ input, errors }) => {
    try {
      return await createPurchaseUseCase(input);
    } catch (error) {
      if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
        throw errors.VALIDATION({
          data: { detail: "El producto seleccionado no existe" },
        });
      }

      if (error instanceof Error && error.message === "PLACE_NOT_FOUND") {
        throw errors.VALIDATION({
          data: { detail: "El lugar seleccionado no existe" },
        });
      }

      throw errors.INTERNAL();
    }
  });

export const listEstablishments = os.purchases.establishments
  .use(requireAdmin)
  .handler(async () => [...(await listEstablishmentsQuery())]);

export const createEstablishment = os.purchases.createEstablishment
  .use(requireAdmin)
  .handler(async ({ input, errors }) => {
    try {
      return await createEstablishmentUseCase(input);
    } catch {
      throw errors.INTERNAL();
    }
  });
