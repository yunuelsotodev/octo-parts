import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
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
  status: "no_vendido" | "vendido";
  createdAt: Date | null;
  updatedAt: Date | null;
  productCarts: readonly {
    id: string;
    productId: string;
    amount: number;
    price: number;
    product: {
      name: string;
      stock: number;
      images: readonly { url: string }[];
    };
  }[];
}>;

const cartRowToDomain = (row: CartRowWithItems): Cart => ({
  id: row.id,
  name: row.name,
  total: row.total,
  status: row.status,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  items: row.productCarts.map((item) => ({
    id: item.id,
    productId: item.productId,
    productName: item.product.name,
    productImageUrl: item.product.images[0]?.url ?? null,
    productStock: item.product.stock,
    amount: item.amount,
    price: item.price,
  })),
});

export const makeDrizzleCartRepository = (db: Db): CartRepository => {
  const findCartById = async (cartId: string): Promise<Cart | null> => {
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

    return row ? cartRowToDomain(row) : null;
  };

  return Object.freeze({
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
          .where(
            and(
              eq(carts.name, normalizedName),
              eq(carts.status, "no_vendido"),
            ),
          )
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
            name: products.name,
            price: products.price,
            stock: products.stock,
          })
          .from(products)
          .where(eq(products.id, productId))
          .limit(1);

        if (!product) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        const [existingItem] = await tx
          .select({ amount: productCarts.amount })
          .from(productCarts)
          .where(
            and(
              eq(productCarts.cartId, currentCartId),
              eq(productCarts.productId, productId),
            ),
          )
          .limit(1);

        const nextAmount = (existingItem?.amount ?? 0) + amount;

        if (nextAmount > product.stock) {
          throw new Error(
            `INSUFFICIENT_STOCK:${product.stock}:${product.name}`,
          );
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

      const cart = await findCartById(cartId);

      if (!cart) {
        throw new Error("CART_NOT_FOUND");
      }

      return cart;
    },

    updateCart: async ({ id, name, items }) => {
      const normalizedName = name.trim();
      const productIds = [...new Set(items.map((item) => item.productId))];

      await db.transaction(async (tx) => {
        const [existingCart] = await tx
          .select({ id: carts.id, status: carts.status })
          .from(carts)
          .where(eq(carts.id, id))
          .limit(1);

        if (!existingCart) {
          throw new Error("CART_NOT_FOUND");
        }

        if (existingCart.status === "vendido") {
          throw new Error("CART_ALREADY_SOLD");
        }

        const existingProducts =
          productIds.length > 0
            ? await tx
                .select({
                  id: products.id,
                  name: products.name,
                  stock: products.stock,
                })
                .from(products)
                .where(inArray(products.id, productIds))
            : [];

        if (existingProducts.length !== productIds.length) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        const productById = new Map(
          existingProducts.map((product) => [product.id, product]),
        );

        for (const item of items) {
          const product = productById.get(item.productId);

          if (!product) {
            throw new Error("PRODUCT_NOT_FOUND");
          }

          if (item.amount > product.stock) {
            throw new Error(
              `INSUFFICIENT_STOCK:${product.stock}:${product.name}`,
            );
          }
        }

        const total = Number(
          items
            .reduce((sum, item) => sum + item.price * item.amount, 0)
            .toFixed(2),
        );

        await tx.delete(productCarts).where(eq(productCarts.cartId, id));

        await tx
          .update(carts)
          .set({
            name: normalizedName,
            total,
            updatedAt: new Date(),
          })
          .where(eq(carts.id, id));

        if (items.length > 0) {
          await tx.insert(productCarts).values(
            items.map((item) => ({
              cartId: id,
              productId: item.productId,
              amount: item.amount,
              price: item.price,
            })),
          );
        }
      });

      const cart = await findCartById(id);

      if (!cart) {
        throw new Error("CART_NOT_FOUND");
      }

      return cart;
    },

    deleteCart: async (id) => {
      await db.transaction(async (tx) => {
        const [existingCart] = await tx
          .select({ id: carts.id })
          .from(carts)
          .where(eq(carts.id, id))
          .limit(1);

        if (!existingCart) {
          throw new Error("CART_NOT_FOUND");
        }

        await tx.delete(productCarts).where(eq(productCarts.cartId, id));
        await tx.delete(carts).where(eq(carts.id, id));
      });
    },

    sellCart: async (id) => {
      await db.transaction(async (tx) => {
        const [existingCart] = await tx
          .select({ id: carts.id, status: carts.status })
          .from(carts)
          .where(eq(carts.id, id))
          .limit(1)
          .for("update");

        if (!existingCart) {
          throw new Error("CART_NOT_FOUND");
        }

        if (existingCart.status === "vendido") {
          throw new Error("CART_ALREADY_SOLD");
        }

        const cartItems = await tx
          .select({
            productId: productCarts.productId,
            amount: productCarts.amount,
          })
          .from(productCarts)
          .where(eq(productCarts.cartId, id));

        if (cartItems.length === 0) {
          throw new Error("CART_EMPTY");
        }

        const productIds = cartItems
          .map((item) => item.productId)
          .sort((a, b) => a.localeCompare(b));

        const lockedProducts = await tx
          .select({
            id: products.id,
            name: products.name,
            stock: products.stock,
          })
          .from(products)
          .where(inArray(products.id, productIds))
          .orderBy(asc(products.id))
          .for("update");

        const productById = new Map(
          lockedProducts.map((product) => [product.id, product]),
        );

        for (const item of cartItems) {
          const product = productById.get(item.productId);

          if (!product) {
            throw new Error(`PRODUCT_NOT_FOUND:${item.productId}`);
          }

          if (product.stock < item.amount) {
            throw new Error(
              `INSUFFICIENT_STOCK:${product.stock}:${product.name}`,
            );
          }
        }

        for (const item of cartItems) {
          const product = productById.get(item.productId);
          const [updatedProduct] = await tx
            .update(products)
            .set({
              stock: sql`${products.stock} - ${item.amount}`,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(products.id, item.productId),
                gte(products.stock, item.amount),
              ),
            )
            .returning({ id: products.id });

          if (!updatedProduct) {
            throw new Error(
              `INSUFFICIENT_STOCK:${product?.stock ?? 0}:${product?.name ?? ""}`,
            );
          }
        }

        await tx
          .update(carts)
          .set({ status: "vendido", updatedAt: new Date() })
          .where(eq(carts.id, id));
      });

      const soldCart = await findCartById(id);

      if (!soldCart) {
        throw new Error("CART_NOT_FOUND");
      }

      return soldCart;
    },
  });
};
