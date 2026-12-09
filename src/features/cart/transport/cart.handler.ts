import { implement } from "@orpc/server";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import type { AppContext } from "@/lib/orpc/context";
import {
  makeAddCartItemUseCase,
  makeListCartsQuery,
} from "../application/cart.queries";
import { makeDrizzleCartRepository } from "../infrastructure/drizzle-cart.repository";
import { cartContract } from "./cart.contract";

const cartRepo = makeDrizzleCartRepository(db);
const listCartsQuery = makeListCartsQuery(cartRepo);
const addCartItemUseCase = makeAddCartItemUseCase(cartRepo);

const os = implement({ cart: cartContract }).$context<AppContext>();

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

      throw errors.INTERNAL();
    }
  });
