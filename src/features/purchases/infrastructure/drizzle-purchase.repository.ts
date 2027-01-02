import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  like,
  lte,
  ne,
  or,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm";
import { nanoid } from "nanoid";
import { buildProductSlug } from "@/features/products/domain/product.domain";
import type { Db } from "@/infrastructure/persistence/drizzle/client";
import {
  establishments,
  images,
  products,
  purchaseImageRemovals,
  purchaseOrders,
} from "@/infrastructure/persistence/drizzle/schema";
import type { PurchaseRepository } from "../domain/purchase.repository";
import type {
  CreateEstablishmentData,
  CreatePurchaseData,
  DeletePurchaseResult,
  Establishment,
  NewProductData,
  PurchaseFilters,
  PurchaseImageRef,
  PurchaseListParams,
  PurchaseRecord,
  PurchaseSummary,
  UpdateEstablishmentData,
  UpdatePurchaseData,
  UpdatePurchaseResult,
} from "../domain/purchase.type";

type EstablishmentRow = typeof establishments.$inferSelect;
type PurchaseDbTransaction = Parameters<
  Parameters<Db["transaction"]>[0]
>[0];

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

const buildConditions = (db: Db, filters: PurchaseFilters): SQL[] => {
  const conditions: SQL[] = [];

  const search = filters.search?.trim();
  if (search) {
    const terms = search
      .split(/\s+/)
      .map((term) =>
        term
          .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
          .toLocaleLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, ""),
      )
      .filter(Boolean);

    const normalizedText = (column: AnyColumn) =>
      sql<string>`translate(lower(coalesce(${column}, '')), 'áéíóúüñ', 'aeiouun')`;

    for (const term of terms) {
      const pattern = `%${term}%`;

      conditions.push(
        or(
          like(normalizedText(purchaseOrders.description), pattern),
          inArray(
            purchaseOrders.productId,
            db
              .select({ id: products.id })
              .from(products)
              .where(
                or(
                  like(normalizedText(products.name), pattern),
                  like(normalizedText(products.brand), pattern),
                  like(normalizedText(products.model), pattern),
                  like(normalizedText(products.code), pattern),
                  like(
                    sql<string>`coalesce(cast(${products.year} as text), '')`,
                    pattern,
                  ),
                )!,
              ),
          ),
          inArray(
            purchaseOrders.placeId,
            db
              .select({ id: establishments.id })
              .from(establishments)
              .where(
                or(
                  like(normalizedText(establishments.name), pattern),
                  like(normalizedText(establishments.address), pattern),
                )!,
              ),
          ),
        )!,
      );
    }
  }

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

  return conditions;
};

const createProductForPurchase = async (
  tx: PurchaseDbTransaction,
  data: NewProductData,
  salePrice: number,
): Promise<string> => {
  const baseSlug = buildProductSlug(data.name);
  const initialSlug =
    baseSlug.length > 0 ? baseSlug : `producto-${nanoid(8).toLowerCase()}`;

  const [slugTaken] = await tx
    .select({ id: products.id })
    .from(products)
    .where(eq(products.slug, initialSlug))
    .limit(1);

  const slug = slugTaken
    ? `${initialSlug}-${nanoid(8).toLowerCase()}`
    : initialSlug;

  const [row] = await tx
    .insert(products)
    .values({
      slug,
      name: data.name,
      model: data.model,
      year: data.year,
      brand: data.brand,
      description: data.description,
      stock: 0,
      price: salePrice,
      code: data.code,
    })
    .returning({ id: products.id });

  return row.id;
};

const removeProductImages = async (
  tx: PurchaseDbTransaction,
  params: Readonly<{
    purchaseOrderId: string;
    productId: string;
    imageIds: readonly string[];
  }>,
): Promise<string[]> => {
  if (params.imageIds.length === 0) return [];

  const rows = await tx
    .select()
    .from(images)
    .where(
      and(
        eq(images.productId, params.productId),
        inArray(images.id, [...params.imageIds]),
      ),
    );

  if (rows.length === 0) return [];

  const historyRows = rows
    .filter((row) => row.purchaseOrderId !== params.purchaseOrderId)
    .map((row) => ({
      purchaseOrderId: params.purchaseOrderId,
      imageId: row.id,
      shortName: row.shortName,
      fullName: row.fullName,
      extension: row.extension,
      url: row.url,
      productId: row.productId,
      originalPurchaseOrderId: row.purchaseOrderId,
    }));

  if (historyRows.length > 0) {
    await tx
      .insert(purchaseImageRemovals)
      .values(historyRows)
      .onConflictDoNothing();
  }

  await tx
    .delete(images)
    .where(
      and(
        eq(images.productId, params.productId),
        inArray(
          images.id,
          rows.map((row) => row.id),
        ),
      ),
    );

  return rows
    .filter((row) => row.purchaseOrderId === params.purchaseOrderId)
    .map((row) => row.fullName);
};

export const makeDrizzlePurchaseRepository = (
  db: Db,
): PurchaseRepository => {
  const findPurchaseWithRelations = (id: string) =>
    db.query.purchaseOrders.findFirst({
      where: eq(purchaseOrders.id, id),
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

  return Object.freeze({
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

    updateEstablishment: async (
      data: UpdateEstablishmentData,
    ): Promise<Establishment> => {
      const [row] = await db
        .update(establishments)
        .set({
          name: data.name.trim(),
          address: data.address?.trim() || null,
          updatedAt: new Date(),
        })
        .where(eq(establishments.id, data.id))
        .returning();

      if (!row) {
        throw new Error("PLACE_NOT_FOUND");
      }

      return toEstablishment(row);
    },

    removeEstablishment: async (id: string): Promise<{ id: string }> => {
      const [row] = await db
        .delete(establishments)
        .where(eq(establishments.id, id))
        .returning({ id: establishments.id });

      if (!row) {
        throw new Error("PLACE_NOT_FOUND");
      }

      return row;
    },

    list: async ({
      filters,
      page,
      take,
    }: PurchaseListParams): Promise<readonly PurchaseRecord[]> => {
      const conditions = buildConditions(db, filters);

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
        limit: take + 1,
        offset: (page - 1) * take,
      });

      return rows.map(toPurchase);
    },

    summarize: async (filters: PurchaseFilters): Promise<PurchaseSummary> => {
      const conditions = buildConditions(db, filters);

      const [overall] = await db
        .select({
          count: sql<number>`count(*)::int`,
          total: sql<number>`coalesce(sum(${purchaseOrders.price} * ${purchaseOrders.amount}), 0)::double precision`,
        })
        .from(purchaseOrders);

      const [filtered] =
        conditions.length > 0
          ? await db
              .select({
                count: sql<number>`count(*)::int`,
                total: sql<number>`coalesce(sum(${purchaseOrders.price} * ${purchaseOrders.amount}), 0)::double precision`,
              })
              .from(purchaseOrders)
              .where(and(...conditions))
          : [overall];

      return {
        overallCount: Number(overall?.count ?? 0),
        overallTotal: Number(overall?.total ?? 0),
        filteredCount: Number(filtered?.count ?? 0),
        filteredTotal: Number(filtered?.total ?? 0),
      };
    },

    findById: async (id: string): Promise<PurchaseRecord | null> => {
      const row = await findPurchaseWithRelations(id);
      return row ? toPurchase(row) : null;
    },

    getProductImages: async (
      productId: string,
    ): Promise<readonly PurchaseImageRef[]> => {
      const rows = await db
        .select({
          id: images.id,
          shortName: images.shortName,
          fullName: images.fullName,
          extension: images.extension,
          url: images.url,
          productId: images.productId,
          purchaseOrderId: images.purchaseOrderId,
        })
        .from(images)
        .where(eq(images.productId, productId));

      return rows;
    },

    create: async (data: CreatePurchaseData): Promise<PurchaseRecord> => {
      await ensurePlaceExists(db, data.placeId);

      let purchaseId = "";

      if (data.type === "producto") {
        await db.transaction(async (tx) => {
          let productId = data.productId;
          let previousProductPrice: number | null = null;
          let createdProduct = false;

          if (data.newProduct) {
            productId = await createProductForPurchase(
              tx,
              data.newProduct,
              data.salePrice,
            );
            createdProduct = true;
          } else {
            const [product] = await tx
              .select({ id: products.id, price: products.price })
              .from(products)
              .where(eq(products.id, data.productId))
              .limit(1);

            if (!product) {
              throw new Error("PRODUCT_NOT_FOUND");
            }

            previousProductPrice = product.price;
          }

          await tx
            .update(products)
            .set({
              stock: sql`${products.stock} + ${data.amount}`,
              price: data.salePrice,
              updatedAt: new Date(),
            })
            .where(eq(products.id, productId));

          const [inserted] = await tx
            .insert(purchaseOrders)
            .values({
              type: "producto",
              productId,
              amount: data.amount,
              price: data.price,
              salePrice: data.salePrice,
              previousProductPrice,
              createdProduct,
              description: data.description,
              purchaseDate: data.purchaseDate,
              placeId: data.placeId,
            })
            .returning({ id: purchaseOrders.id });

          purchaseId = inserted.id;

          await removeProductImages(tx, {
            purchaseOrderId: purchaseId,
            productId,
            imageIds: data.imageRemoves,
          });

          if (data.images.length > 0) {
            await tx.insert(images).values(
              data.images.map((image) => ({
                id: image.id,
                shortName: image.shortName,
                fullName: image.fullName,
                extension: image.extension,
                url: image.url,
                productId,
                purchaseOrderId: purchaseId,
              })),
            );
          }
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
            previousProductPrice: null,
            createdProduct: false,
            description: data.description,
            purchaseDate: data.purchaseDate,
            placeId: data.placeId,
          })
          .returning({ id: purchaseOrders.id });

        purchaseId = inserted.id;
      }

      const created = await findPurchaseWithRelations(purchaseId);

      if (!created) {
        throw new Error("PURCHASE_NOT_FOUND");
      }

      return toPurchase(created);
    },

    update: async (data: UpdatePurchaseData): Promise<UpdatePurchaseResult> => {
      await ensurePlaceExists(db, data.placeId);

      const imageKeys = await db.transaction(async (tx) => {
        const keys: string[] = [];

        const [existing] = await tx
          .select({
            id: purchaseOrders.id,
            type: purchaseOrders.type,
            productId: purchaseOrders.productId,
            amount: purchaseOrders.amount,
            salePrice: purchaseOrders.salePrice,
            previousProductPrice: purchaseOrders.previousProductPrice,
            createdProduct: purchaseOrders.createdProduct,
          })
          .from(purchaseOrders)
          .where(eq(purchaseOrders.id, data.id))
          .limit(1);

        if (!existing) {
          throw new Error("PURCHASE_NOT_FOUND");
        }

        let productId: string | null = null;
        let selectedProductPrice: number | null = null;
        let createdProductForPurchase = false;

        if (data.type === "producto") {
          if (data.newProduct) {
            productId = await createProductForPurchase(
              tx,
              data.newProduct,
              data.salePrice,
            );
            selectedProductPrice = data.salePrice;
            createdProductForPurchase = true;
          } else {
            const [product] = await tx
              .select({ id: products.id, price: products.price })
              .from(products)
              .where(eq(products.id, data.productId))
              .limit(1);

            if (!product) {
              throw new Error("PRODUCT_NOT_FOUND");
            }

            productId = product.id;
            selectedProductPrice = product.price;
          }
        }

        const sameProduct =
          existing.type === "producto" &&
          existing.productId !== null &&
          productId !== null &&
          existing.productId === productId;

        if (data.type === "producto" && sameProduct) {
          const delta = data.amount - existing.amount;

          await tx
            .update(products)
            .set({
              stock: sql`GREATEST(0, ${products.stock} + ${delta})`,
              price: data.salePrice,
              updatedAt: new Date(),
            })
            .where(eq(products.id, data.productId));
        } else {
          if (existing.type === "producto" && existing.productId) {
            if (existing.createdProduct) {
              const [otherReference] = await tx
                .select({ id: purchaseOrders.id })
                .from(purchaseOrders)
                .where(
                  and(
                    eq(purchaseOrders.productId, existing.productId),
                    ne(purchaseOrders.id, data.id),
                  ),
                )
                .limit(1);

              if (!otherReference) {
                const oldImages = await tx
                  .select({ fullName: images.fullName })
                  .from(images)
                  .where(eq(images.productId, existing.productId));
                const oldHistory = await tx
                  .select({ fullName: purchaseImageRemovals.fullName })
                  .from(purchaseImageRemovals)
                  .where(eq(purchaseImageRemovals.productId, existing.productId));

                keys.push(
                  ...oldImages.map((image) => image.fullName),
                  ...oldHistory.map((image) => image.fullName),
                );

                await tx
                  .delete(products)
                  .where(eq(products.id, existing.productId));
              } else {
                await tx
                  .update(products)
                  .set({
                    stock: sql`GREATEST(0, ${products.stock} - ${existing.amount})`,
                    updatedAt: new Date(),
                  })
                  .where(eq(products.id, existing.productId));
              }
            } else if (
              existing.previousProductPrice !== null &&
              existing.salePrice !== null
            ) {
              await tx
                .update(products)
                .set({
                  stock: sql`GREATEST(0, ${products.stock} - ${existing.amount})`,
                  price: sql`CASE WHEN ${products.price} = ${existing.salePrice} THEN ${existing.previousProductPrice} ELSE ${products.price} END`,
                  updatedAt: new Date(),
                })
                .where(eq(products.id, existing.productId));
            } else {
              await tx
                .update(products)
                .set({
                  stock: sql`GREATEST(0, ${products.stock} - ${existing.amount})`,
                  updatedAt: new Date(),
                })
                .where(eq(products.id, existing.productId));
            }
          }

          if (data.type === "producto") {
            if (!productId) {
              throw new Error("PRODUCT_NOT_FOUND");
            }

            await tx
              .update(products)
              .set({
                stock: sql`${products.stock} + ${data.amount}`,
                price: data.salePrice,
                updatedAt: new Date(),
              })
              .where(eq(products.id, productId));
          }
        }

        const previousProductPrice =
          data.type === "producto"
            ? sameProduct
              ? existing.previousProductPrice
              : createdProductForPurchase
                ? null
                : selectedProductPrice
            : null;
        const createdProduct =
          data.type === "producto"
            ? sameProduct
              ? existing.createdProduct
              : createdProductForPurchase
            : false;

        const [updatedRow] = await tx
          .update(purchaseOrders)
          .set({
            type: data.type,
            productId,
            amount: data.type === "producto" ? data.amount : 1,
            price: data.price,
            salePrice: data.type === "producto" ? data.salePrice : null,
            previousProductPrice,
            createdProduct,
            description: data.description,
            purchaseDate: data.purchaseDate,
            placeId: data.placeId,
            updatedAt: new Date(),
          })
          .where(eq(purchaseOrders.id, data.id))
          .returning({ id: purchaseOrders.id });

        if (!updatedRow) {
          throw new Error("PURCHASE_NOT_FOUND");
        }

        if (data.type === "producto" && productId) {
          const removedKeys = await removeProductImages(tx, {
            purchaseOrderId: data.id,
            productId,
            imageIds: data.imageRemoves,
          });
          keys.push(...removedKeys);

          if (data.images.length > 0) {
            await tx.insert(images).values(
              data.images.map((image) => ({
                id: image.id,
                shortName: image.shortName,
                fullName: image.fullName,
                extension: image.extension,
                url: image.url,
                productId,
                purchaseOrderId: data.id,
              })),
            );
          }
        }

        return keys;
      });

      const updated = await findPurchaseWithRelations(data.id);

      if (!updated) {
        throw new Error("PURCHASE_NOT_FOUND");
      }

      return {
        purchase: toPurchase(updated),
        imageKeys: [...new Set(imageKeys)],
      };
    },

    remove: async (id: string): Promise<DeletePurchaseResult> => {
      const imageKeys = await db.transaction(async (tx) => {
        const [purchase] = await tx
          .select({
            id: purchaseOrders.id,
            type: purchaseOrders.type,
            productId: purchaseOrders.productId,
            amount: purchaseOrders.amount,
            salePrice: purchaseOrders.salePrice,
            previousProductPrice: purchaseOrders.previousProductPrice,
            createdProduct: purchaseOrders.createdProduct,
          })
          .from(purchaseOrders)
          .where(eq(purchaseOrders.id, id))
          .limit(1);

        if (!purchase) {
          throw new Error("PURCHASE_NOT_FOUND");
        }

        const keys: string[] = [];

        const linkedImages = await tx
          .select({ fullName: images.fullName })
          .from(images)
          .where(eq(images.purchaseOrderId, purchase.id));

        keys.push(...linkedImages.map((image) => image.fullName));

        if (purchase.type === "producto" && purchase.productId) {
          const [product] = await tx
            .select({ id: products.id })
            .from(products)
            .where(eq(products.id, purchase.productId))
            .limit(1);

          if (product) {
            if (purchase.createdProduct) {
              const productImages = await tx
                .select({ fullName: images.fullName })
                .from(images)
                .where(eq(images.productId, product.id));
              const historyImages = await tx
                .select({ fullName: purchaseImageRemovals.fullName })
                .from(purchaseImageRemovals)
                .where(eq(purchaseImageRemovals.productId, product.id));

              keys.push(
                ...productImages.map((image) => image.fullName),
                ...historyImages.map((image) => image.fullName),
              );

              await tx.delete(products).where(eq(products.id, product.id));
            } else {
              const removedImages = await tx
                .select()
                .from(purchaseImageRemovals)
                .where(eq(purchaseImageRemovals.purchaseOrderId, purchase.id));

              if (removedImages.length > 0) {
                await tx
                  .insert(images)
                  .values(
                    removedImages.map((row) => ({
                      id: row.imageId,
                      shortName: row.shortName,
                      fullName: row.fullName,
                      extension: row.extension,
                      url: row.url,
                      productId: product.id,
                      purchaseOrderId:
                        row.originalPurchaseOrderId === purchase.id
                          ? null
                          : row.originalPurchaseOrderId,
                    })),
                  )
                  .onConflictDoNothing();
              }

              if (
                purchase.previousProductPrice !== null &&
                purchase.salePrice !== null
              ) {
                await tx
                  .update(products)
                  .set({
                    stock: sql`GREATEST(0, ${products.stock} - ${purchase.amount})`,
                    price: sql`CASE WHEN ${products.price} = ${purchase.salePrice} THEN ${purchase.previousProductPrice} ELSE ${products.price} END`,
                    updatedAt: new Date(),
                  })
                  .where(eq(products.id, product.id));
              } else {
                await tx
                  .update(products)
                  .set({
                    stock: sql`GREATEST(0, ${products.stock} - ${purchase.amount})`,
                    updatedAt: new Date(),
                  })
                  .where(eq(products.id, product.id));
              }
            }
          }
        }

        await tx.delete(purchaseOrders).where(eq(purchaseOrders.id, purchase.id));

        return keys;
      });

      return { id, imageKeys: [...new Set(imageKeys)] };
    },
  });
};
