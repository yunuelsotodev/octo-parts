import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import type { Db } from "@/infrastructure/persistence/drizzle/client";
import {
  carts,
  purchaseOrders,
} from "@/infrastructure/persistence/drizzle/schema";
import type { StatementRepository } from "../domain/statement.repository";
import type {
  StatementPurchase,
  StatementRange,
  StatementSale,
} from "../domain/statement.type";

export const makeDrizzleStatementRepository = (
  db: Db,
): StatementRepository =>
  Object.freeze({
    findSales: async (range: StatementRange) => {
      const soldAt = sql`coalesce(${carts.updatedAt}, ${carts.createdAt})`;

      const rows = await db.query.carts.findMany({
        where: and(
          eq(carts.status, "vendido"),
          gte(soldAt, range.start),
          lt(soldAt, range.end),
        ),
        with: {
          productCarts: {
            with: {
              product: {
                columns: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: [desc(soldAt)],
      });

      return rows.map<StatementSale>((row) => ({
        id: row.id,
        name: row.name,
        total: row.total,
        soldAt: row.updatedAt ?? row.createdAt ?? null,
        items: row.productCarts.map((item) => ({
          id: item.id,
          productId: item.productId,
          productName: item.product.name,
          amount: item.amount,
          price: item.price,
          subtotal: Number((item.amount * item.price).toFixed(2)),
        })),
      }));
    },

    findPurchases: async (range: StatementRange) => {
      const rows = await db.query.purchaseOrders.findMany({
        where: and(
          gte(purchaseOrders.createdAt, range.start),
          lt(purchaseOrders.createdAt, range.end),
        ),
        with: {
          product: {
            columns: {
              name: true,
            },
          },
        },
        orderBy: [desc(purchaseOrders.createdAt)],
      });

      return rows.map<StatementPurchase>((row) => {
        const productName = row.product?.name ?? null;
        const description =
          row.description?.trim() || productName || "Compra";

        return {
          id: row.id,
          description,
          productName,
          amount: row.amount,
          price: row.price,
          total: Number((row.price * row.amount).toFixed(2)),
          purchasedAt: row.createdAt ?? null,
        };
      });
    },
  });
