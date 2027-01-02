import { implement } from "@orpc/server";
import { Cause, Effect, Exit } from "effect";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import { makeDrizzleUnitOfWork } from "@/infrastructure/persistence/drizzle/unit-of-work";
import { makeR2ImageStorage } from "@/infrastructure/storage/r2.storage";
import type { AppContext } from "@/lib/orpc/context";
import { ApplicationError } from "@/shared/application-error";
import { formatCurrency } from "@/shared/lib/format-currency";
import { logSessionActivity } from "@/features/users/application/activity-logger";
import { makeCreateProductUseCase } from "../application/create-product.usecase";
import { makeDeleteProductUseCase } from "../application/delete-product.usecase";
import { makeListProductsQuery } from "../application/list-products.query";
import { makeUpdateProductPriceUseCase } from "../application/update-product-price.usecase";
import { makeUpdateProductUseCase } from "../application/update-product.usecase";
import { makeDrizzleProductRepository } from "../infrastructure/drizzle-product.repository";
import { productContract } from "./product.contract";

const productRepo = makeDrizzleProductRepository(db);
const imageStorage = makeR2ImageStorage();
const uow = makeDrizzleUnitOfWork(db);

const listProductsQuery = makeListProductsQuery(productRepo);
const createProductUseCase = makeCreateProductUseCase({
  productRepo,
  imageStorage,
  uow,
});
const updateProductUseCase = makeUpdateProductUseCase({
  productRepo,
  imageStorage,
  uow,
});
const updateProductPriceUseCase = makeUpdateProductPriceUseCase({
  productRepo,
  uow,
});
const deleteProductUseCase = makeDeleteProductUseCase({
  productRepo,
  imageStorage,
  uow,
});

const os = implement({ products: productContract }).$context<AppContext>();

const runUseCase = async <A>(
  effect: Effect.Effect<A, ApplicationError>,
): Promise<A> => {
  const exit = await Effect.runPromiseExit(effect);

  if (Exit.isSuccess(exit)) {
    return exit.value;
  }

  throw Cause.squash(exit.cause);
};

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

export const listProducts = os.products.list
  .use(requireAdmin)
  .handler(async ({ input }) => listProductsQuery(input));

export const createProduct = os.products.create
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const product = await runUseCase(createProductUseCase(input));
      await logSessionActivity(context.headers, {
        action: "product.create",
        entityType: "product",
        entityId: product.id,
        description: `Creó el producto «${product.name}»`,
      });
      return product;
    } catch (error) {
      if (error instanceof ApplicationError) {
        if (error.code === "VALIDATION") {
          throw errors.VALIDATION({ data: { detail: error.message } });
        }
        if (error.code === "UPLOAD_FAILED") {
          throw errors.UPLOAD_FAILED();
        }
      }

      throw errors.INTERNAL();
    }
  });

export const updateProduct = os.products.update
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const product = await runUseCase(updateProductUseCase(input));
      await logSessionActivity(context.headers, {
        action: "product.update",
        entityType: "product",
        entityId: product.id,
        description: `Editó el producto «${product.name}»`,
      });
      return product;
    } catch (error) {
      if (error instanceof ApplicationError) {
        if (error.code === "VALIDATION") {
          throw errors.VALIDATION({ data: { detail: error.message } });
        }
        if (error.code === "NOT_FOUND") {
          throw errors.NOT_FOUND({
            data: { resource: "product", id: input.id },
          });
        }
        if (error.code === "UPLOAD_FAILED") {
          throw errors.UPLOAD_FAILED();
        }
      }

      throw errors.INTERNAL();
    }
  });

export const updateProductPrice = os.products.updatePrice
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const product = await runUseCase(updateProductPriceUseCase(input));
      await logSessionActivity(context.headers, {
        action: "product.update_price",
        entityType: "product",
        entityId: product.id,
        description: `Actualizó el precio de «${product.name}» a ${formatCurrency(product.price)}`,
      });
      return product;
    } catch (error) {
      if (error instanceof ApplicationError) {
        if (error.code === "VALIDATION") {
          throw errors.VALIDATION({ data: { detail: error.message } });
        }
        if (error.code === "NOT_FOUND") {
          throw errors.NOT_FOUND({
            data: { resource: "product", id: input.id },
          });
        }
      }

      throw errors.INTERNAL();
    }
  });

export const deleteProduct = os.products.delete
  .use(requireAdmin)
  .handler(async ({ input, errors, context }) => {
    try {
      const existing = await productRepo.findById(input.id);
      const result = await runUseCase(deleteProductUseCase(input));
      await logSessionActivity(context.headers, {
        action: "product.delete",
        entityType: "product",
        entityId: input.id,
        description: `Eliminó el producto «${existing?.name ?? input.id}»`,
      });
      return result;
    } catch (error) {
      if (error instanceof ApplicationError) {
        if (error.code === "VALIDATION") {
          throw errors.VALIDATION({ data: { detail: error.message } });
        }
        if (error.code === "NOT_FOUND") {
          throw errors.NOT_FOUND({
            data: { resource: "product", id: input.id },
          });
        }
      }

      throw errors.INTERNAL();
    }
  });
