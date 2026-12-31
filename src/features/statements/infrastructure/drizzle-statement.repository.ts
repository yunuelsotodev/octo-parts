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

const toDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const fromDateKey = (value: string): Date | null => {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day, 12, 0, 0, 0);
};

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
          gte(purchaseOrders.purchaseDate, toDateKey(range.start)),
          lt(purchaseOrders.purchaseDate, toDateKey(range.end)),
        ),
        with: {
          product: {
            columns: {
              name: true,
            },
          },
        },
        orderBy: [
          desc(purchaseOrders.purchaseDate),
          desc(purchaseOrders.createdAt),
        ],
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
          purchasedAt: fromDateKey(row.purchaseDate) ?? row.createdAt ?? null,
        };
      });
    },
  });
