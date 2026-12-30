import { implement } from "@orpc/server";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import type { AppContext } from "@/lib/orpc/context";
import {
  makeAddCartItemUseCase,
  makeDeleteCartUseCase,
  makeListCartsQuery,
  makeSellCartUseCase,
  makeUpdateCartUseCase,
} from "../application/cart.queries";
import { makeDrizzleCartRepository } from "../infrastructure/drizzle-cart.repository";
import { cartContract } from "./cart.contract";

const cartRepo = makeDrizzleCartRepository(db);
const listCartsQuery = makeListCartsQuery(cartRepo);
const addCartItemUseCase = makeAddCartItemUseCase(cartRepo);
const updateCartUseCase = makeUpdateCartUseCase(cartRepo);
const deleteCartUseCase = makeDeleteCartUseCase(cartRepo);
const sellCartUseCase = makeSellCartUseCase(cartRepo);

const os = implement({ cart: cartContract }).$context<AppContext>();

const insufficientStockDetail = (message: string) => {
  const [, stockValue, ...nameParts] = message.split(":");
  const stock = Number(stockValue);
  const productName = nameParts.join(":");

  if (stock > 0) {
    return `No hay suficiente stock para "${productName}". Disponible: ${stock}.`;
  }

  return `El producto "${productName}" ya no está disponible (sin stock). Elimínalo del carrito para continuar.`;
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

export const listCarts = os.cart.list
  .use(requireAdmin)
  .handler(async () => listCartsQuery());

export const addCartItem = os.cart.add
  .use(requireAdmin)
  .handler(async ({ input, errors }) => {
    try {
      return await addCartItemUseCase(input);
    } catch (error) {
      if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
        throw errors.NOT_FOUND({
          data: { resource: "product", id: input.productId },
        });
      }

      if (
        error instanceof Error &&
        error.message.startsWith("INSUFFICIENT_STOCK:")
      ) {
        throw errors.VALIDATION({
          data: { detail: insufficientStockDetail(error.message) },
        });
      }

      throw errors.INTERNAL();
    }
  });

export const updateCart = os.cart.update
  .use(requireAdmin)
  .handler(async ({ input, errors }) => {
    try {
      return await updateCartUseCase(input);
    } catch (error) {
      if (error instanceof Error && error.message === "CART_NOT_FOUND") {
        throw errors.NOT_FOUND({
          data: { resource: "cart", id: input.id },
        });
      }

      if (error instanceof Error && error.message === "CART_ALREADY_SOLD") {
        throw errors.VALIDATION({
          data: { detail: "El carrito ya fue vendido" },
        });
      }

      if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
        throw errors.VALIDATION({
          data: { detail: "Uno de los productos del carrito no existe" },
        });
      }

      if (
        error instanceof Error &&
        error.message.startsWith("INSUFFICIENT_STOCK:")
      ) {
        throw errors.VALIDATION({
          data: { detail: insufficientStockDetail(error.message) },
        });
      }

      throw errors.INTERNAL();
    }
  });

export const deleteCart = os.cart.delete
  .use(requireAdmin)
  .handler(async ({ input, errors }) => {
    try {
      return await deleteCartUseCase(input);
    } catch (error) {
      if (error instanceof Error && error.message === "CART_ALREADY_SOLD") {
        throw errors.VALIDATION({
          data: { detail: "El carrito ya fue vendido" },
        });
      }

      if (error instanceof Error && error.message === "CART_NOT_FOUND") {
        throw errors.NOT_FOUND({
          data: { resource: "cart", id: input.id },
        });
      }

      throw errors.INTERNAL();
    }
  });

export const sellCart = os.cart.sell
  .use(requireAdmin)
  .handler(async ({ input, errors }) => {
    try {
      return await sellCartUseCase(input);
    } catch (error) {
      if (error instanceof Error && error.message === "CART_ALREADY_SOLD") {
        throw errors.VALIDATION({
          data: { detail: "El carrito ya fue vendido" },
        });
      }

      if (error instanceof Error && error.message === "CART_NOT_FOUND") {
        throw errors.NOT_FOUND({
          data: { resource: "cart", id: input.id },
        });
      }

      if (error instanceof Error && error.message === "CART_EMPTY") {
        throw errors.VALIDATION({
          data: {
            detail:
              "El carrito está vacío. Agrega productos antes de venderlo.",
          },
        });
      }

      if (
        error instanceof Error &&
        error.message.startsWith("INSUFFICIENT_STOCK:")
      ) {
        throw errors.VALIDATION({
          data: { detail: insufficientStockDetail(error.message) },
        });
      }

      throw errors.INTERNAL();
    }
  });
