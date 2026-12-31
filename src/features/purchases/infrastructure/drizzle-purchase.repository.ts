import {
  and,
  asc,
  desc,
  eq,
  gte,
  lte,
  sql,
  type SQL,
} from "drizzle-orm";
import type { Db } from "@/infrastructure/persistence/drizzle/client";
import {
  establishments,
  products,
  purchaseOrders,
} from "@/infrastructure/persistence/drizzle/schema";
import type { PurchaseRepository } from "../domain/purchase.repository";
import type {
  CreateEstablishmentData,
  CreatePurchaseData,
  Establishment,
  PurchaseFilters,
  PurchaseRecord,
} from "../domain/purchase.type";

type EstablishmentRow = typeof establishments.$inferSelect;

type PurchaseRowWithRelations = Readonly<
  typeof purchaseOrders.$inferSelect & {
    product: { name: string } | null;
    place: { name: string; address: string | null } | null;
  }
>;

const toEstablishment = (row: EstablishmentRow): Establishment => ({
  id: row.id,
  name: row.name,
  address: row.address,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const toPurchase = (row: PurchaseRowWithRelations): PurchaseRecord => ({
  id: row.id,
  type: row.type,
  productId: row.productId,
  productName: row.product?.name ?? null,
  amount: row.amount,
  price: row.price,
  salePrice: row.salePrice,
  description: row.description?.trim() || null,
  purchaseDate: row.purchaseDate,
  placeId: row.placeId,
  placeName: row.place?.name ?? null,
  placeAddress: row.place?.address ?? null,
  total: Number((row.price * row.amount).toFixed(2)),
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const ensurePlaceExists = async (db: Db, placeId: string | null) => {
  if (!placeId) return;

  const [place] = await db
    .select({ id: establishments.id })
    .from(establishments)
    .where(eq(establishments.id, placeId))
    .limit(1);

  if (!place) {
    throw new Error("PLACE_NOT_FOUND");
  }
};

export const makeDrizzlePurchaseRepository = (
  db: Db,
): PurchaseRepository =>
  Object.freeze({
    listEstablishments: async (): Promise<readonly Establishment[]> => {
      const rows = await db
        .select()
        .from(establishments)
        .orderBy(asc(establishments.name), asc(establishments.id));

      return rows.map(toEstablishment);
    },

    createEstablishment: async (
      data: CreateEstablishmentData,
    ): Promise<Establishment> => {
      const normalizedName = data.name.trim();
      const normalizedAddress = data.address?.trim() || null;
      const lowerName = normalizedName.toLocaleLowerCase();

      const existing = await db.query.establishments.findFirst({
        where: and(
          eq(sql`lower(${establishments.name})`, lowerName),
          normalizedAddress
            ? eq(
                sql`lower(coalesce(${establishments.address}, ''))`,
                normalizedAddress.toLocaleLowerCase(),
              )
            : sql`coalesce(${establishments.address}, '') = ''`,
        ),
      });

      if (existing) {
        return toEstablishment(existing);
      }

      const [row] = await db
        .insert(establishments)
        .values({
          name: normalizedName,
          address: normalizedAddress,
        })
        .returning();

      return toEstablishment(row);
    },

    list: async (
      filters: PurchaseFilters,
    ): Promise<readonly PurchaseRecord[]> => {
      const conditions: SQL[] = [];

      if (filters.type) {
        conditions.push(eq(purchaseOrders.type, filters.type));
      }

      if (filters.from) {
        conditions.push(gte(purchaseOrders.purchaseDate, filters.from));
      }

      if (filters.to) {
        conditions.push(lte(purchaseOrders.purchaseDate, filters.to));
      }

      if (filters.placeId) {
        conditions.push(eq(purchaseOrders.placeId, filters.placeId));
      }

      const rows = await db.query.purchaseOrders.findMany({
        where: conditions.length > 0 ? and(...conditions) : undefined,
        with: {
          product: {
            columns: {
              name: true,
            },
          },
          place: {
            columns: {
              name: true,
              address: true,
            },
          },
        },
        orderBy: [
          desc(purchaseOrders.purchaseDate),
          desc(purchaseOrders.createdAt),
        ],
      });

      return rows.map(toPurchase);
    },

    create: async (data: CreatePurchaseData): Promise<PurchaseRecord> => {
      await ensurePlaceExists(db, data.placeId);

      let purchaseId = "";

      if (data.type === "producto") {
        const [product] = await db
          .select({ id: products.id })
          .from(products)
          .where(eq(products.id, data.productId))
          .limit(1);

        if (!product) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        await db.transaction(async (tx) => {
          await tx
            .update(products)
            .set({
              stock: sql`${products.stock} + ${data.amount}`,
              price: data.salePrice,
              updatedAt: new Date(),
            })
            .where(eq(products.id, data.productId));

          const [inserted] = await tx
            .insert(purchaseOrders)
            .values({
              type: "producto",
              productId: data.productId,
              amount: data.amount,
              price: data.price,
              salePrice: data.salePrice,
              description: data.description,
              purchaseDate: data.purchaseDate,
              placeId: data.placeId,
            })
            .returning({ id: purchaseOrders.id });

          purchaseId = inserted.id;
        });
      } else {
        const [inserted] = await db
          .insert(purchaseOrders)
          .values({
            type: "gasto",
            productId: null,
            amount: 1,
            price: data.price,
            salePrice: null,
            description: data.description,
            purchaseDate: data.purchaseDate,
            placeId: data.placeId,
          })
          .returning({ id: purchaseOrders.id });

        purchaseId = inserted.id;
      }

      const created = await db.query.purchaseOrders.findFirst({
        where: eq(purchaseOrders.id, purchaseId),
        with: {
          product: {
            columns: {
              name: true,
            },
          },
          place: {
            columns: {
              name: true,
              address: true,
            },
          },
        },
      });

      if (!created) {
        throw new Error("PURCHASE_NOT_FOUND");
      }

      return toPurchase(created);
    },
  });
