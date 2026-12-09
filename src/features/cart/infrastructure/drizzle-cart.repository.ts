import { desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/infrastructure/persistence/drizzle/client";
import {
  carts,
  productCarts,
  products,
} from "@/infrastructure/persistence/drizzle/schema";
import type { CartRepository } from "../domain/cart.repository";
import type { Cart } from "../domain/cart.type";

type CartRowWithItems = Readonly<{
  id: string;
  name: string | null;
  total: number;
  createdAt: Date | null;
  updatedAt: Date | null;
  productCarts: readonly {
    id: string;
    productId: string;
    amount: number;
    price: number;
    product: {
      name: string;
      images: readonly { url: string }[];
    };
  }[];
}>;

const cartRowToDomain = (row: CartRowWithItems): Cart => ({
  id: row.id,
  name: row.name,
  total: row.total,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  items: row.productCarts.map((item) => ({
    id: item.id,
    productId: item.productId,
    productName: item.product.name,
    productImageUrl: item.product.images[0]?.url ?? null,
    amount: item.amount,
    price: item.price,
  })),
});

export const makeDrizzleCartRepository = (db: Db): CartRepository =>
  Object.freeze({
    list: async () => {
      const rows = await db.query.carts.findMany({
        with: {
          productCarts: {
            with: {
              product: {
                with: { images: true },
              },
            },
          },
        },
        orderBy: [desc(carts.createdAt)],
      });

      return rows.map(cartRowToDomain);
    },

    addItem: async ({ cartName, productId, amount }) => {
      const normalizedName = cartName.trim();

      const cartId = await db.transaction(async (tx) => {
        const [existingCart] = await tx
          .select()
          .from(carts)
          .where(eq(carts.name, normalizedName))
          .limit(1);

        let currentCartId = existingCart?.id;

        if (!currentCartId) {
          const [createdCart] = await tx
            .insert(carts)
            .values({ name: normalizedName, total: 0 })
            .returning({ id: carts.id });

          currentCartId = createdCart.id;
        }

        const [product] = await tx
          .select({
            id: products.id,
            price: products.price,
          })
          .from(products)
          .where(eq(products.id, productId))
          .limit(1);

        if (!product) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        await tx
          .insert(productCarts)
          .values({
            cartId: currentCartId,
            productId,
            amount,
            price: product.price,
          })
          .onConflictDoUpdate({
            target: [productCarts.productId, productCarts.cartId],
            set: {
              amount: sql`${productCarts.amount} + ${amount}`,
              price: product.price,
              updatedAt: new Date(),
            },
          });

        const [totals] = await tx
          .select({
            total: sql<number>`coalesce(sum(${productCarts.price} * ${productCarts.amount}), 0)`,
          })
          .from(productCarts)
          .where(eq(productCarts.cartId, currentCartId));

        await tx
          .update(carts)
          .set({
            total: Number(totals?.total ?? 0),
            updatedAt: new Date(),
          })
          .where(eq(carts.id, currentCartId));

        return currentCartId;
      });

      const row = await db.query.carts.findFirst({
        where: eq(carts.id, cartId),
        with: {
          productCarts: {
            with: {
              product: {
                with: { images: true },
              },
            },
          },
        },
      });

      if (!row) {
        throw new Error("CART_NOT_FOUND");
      }

      return cartRowToDomain(row);
    },
  });
