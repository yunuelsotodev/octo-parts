import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  like,
  lte,
  or,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm";
import type { Db } from "@/infrastructure/persistence/drizzle/client";
import {
  images,
  products,
} from "@/infrastructure/persistence/drizzle/schema";
import type {
  ProductListParams,
  ProductRepository,
} from "../domain/product.repository";
import type {
  CreateProductData,
  UpdateProductData,
} from "../domain/product.type";
import { productRowToDomain } from "./product.mapper";

const resolveDb = (db: Db, tx?: unknown): Db => (tx as Db | undefined) ?? db;

const buildConditions = ({ filters }: ProductListParams): SQL[] => {
  const conditions: SQL[] = [];
  const search = filters.search.trim();

  if (search !== "") {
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

    const searchConditions = terms.map((term) => {
      const pattern = `%${term}%`;

      return or(
        like(normalizedText(products.name), pattern),
        like(normalizedText(products.code), pattern),
        like(normalizedText(products.description), pattern),
        like(normalizedText(products.model), pattern),
        like(normalizedText(products.brand), pattern),
        like(sql<string>`coalesce(cast(${products.year} as text), '')`, pattern),
      )!;
    });

    if (searchConditions.length > 0) {
      conditions.push(and(...searchConditions)!);
    }
  }

  if (filters.years.length > 0) {
    conditions.push(inArray(products.year, [...filters.years]));
  }

  if (filters.models.length > 0) {
    conditions.push(
      or(
        ...filters.models.map((model) => ilike(products.model, `%${model}%`)),
      )!,
    );
  }

  if (filters.brands.length > 0) {
    conditions.push(
      or(
        ...filters.brands.map((brand) => ilike(products.brand, `%${brand}%`)),
      )!,
    );
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    conditions.push(
      and(
        filters.minPrice !== undefined
          ? gte(products.price, filters.minPrice)
          : undefined,
        filters.maxPrice !== undefined
          ? lte(products.price, filters.maxPrice)
          : undefined,
      )!,
    );
  }

  if (filters.minStock !== undefined || filters.maxStock !== undefined) {
    conditions.push(
      and(
        filters.minStock !== undefined
          ? gte(products.stock, filters.minStock)
          : undefined,
        filters.maxStock !== undefined
          ? lte(products.stock, filters.maxStock)
          : undefined,
      )!,
    );
  }

  return conditions;
};

export const makeDrizzleProductRepository = (
  db: Db,
): ProductRepository =>
  Object.freeze({
    findMany: async ({ filters, page = 1, take = 10 }: ProductListParams) => {
      const conditions = buildConditions({ filters, page, take });

      const rows = await db.query.products.findMany({
        where: conditions.length > 0 ? and(...conditions) : undefined,
        with: { images: true },
        orderBy: [
          asc(sql`case when ${products.stock} > 0 then 0 else 1 end`),
          desc(products.createdAt),
          desc(products.id),
        ],
        limit: take + 1,
        offset: (page - 1) * take,
      });

      return rows.map(productRowToDomain);
    },

    findById: async (id: string) => {
      const row = await db.query.products.findFirst({
        where: eq(products.id, id),
        with: { images: true },
      });

      return row ? productRowToDomain(row) : null;
    },

    create: async (data: CreateProductData, tx?: unknown) => {
      const client = resolveDb(db, tx);

      const [row] = await client
        .insert(products)
        .values({
          slug: data.slug,
          name: data.name,
          model: data.model,
          year: data.year,
          brand: data.brand,
          description: data.description,
          stock: data.stock,
          price: data.price,
          code: data.code,
        })
        .returning();

      if (data.images.length > 0) {
        await client.insert(images).values(
          data.images.map((image) => ({
            id: image.id,
            shortName: image.shortName,
            fullName: image.fullName,
            extension: image.extension,
            url: image.url,
            productId: row.id,
          })),
        );
      }

      return productRowToDomain({
        ...row,
        images: data.images.map((image) => ({
          ...image,
          productId: row.id,
          purchaseOrderId: null,
        })),
      });
    },

    update: async (data: UpdateProductData, tx?: unknown) => {
      const client = resolveDb(db, tx);

      const [row] = await client
        .update(products)
        .set({
          slug: data.slug,
          name: data.name,
          model: data.model,
          year: data.year,
          brand: data.brand,
          description: data.description,
          stock: data.stock,
          price: data.price,
          code: data.code,
          updatedAt: new Date(),
        })
        .where(eq(products.id, data.id))
        .returning();

      if (!row) {
        throw new Error("Product not found");
      }

      if (data.newImages.length > 0) {
        await client.insert(images).values(
          data.newImages.map((image) => ({
            id: image.id,
            shortName: image.shortName,
            fullName: image.fullName,
            extension: image.extension,
            url: image.url,
            productId: data.id,
          })),
        );
      }

      if (data.removeImageIds.length > 0) {
        await client
          .delete(images)
          .where(
            and(
              eq(images.productId, data.id),
              inArray(images.id, [...data.removeImageIds]),
            ),
          );
      }

      const currentImages = await client
        .select()
        .from(images)
        .where(eq(images.productId, data.id));

      return productRowToDomain({ ...row, images: currentImages });
    },

    remove: async (id: string, tx?: unknown) => {
      const client = resolveDb(db, tx);
      await client.delete(products).where(eq(products.id, id));
    },
  });
