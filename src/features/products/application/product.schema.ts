import { z } from "zod";

export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

/* ------------------------------------------------------------------ */
/* Client form                                                        */
/* ------------------------------------------------------------------ */

export const imageFormSchema = z.object({
  id: z.string().min(1),
  file: z
    .file()
    .mime([...ACCEPTED_IMAGE_TYPES], "Solo se permiten imagenes")
    .max(MAX_FILE_SIZE, "Cada imagen debe pesar menos de 5MB"),
});

export const productFormSchema = z.object({
  images: z
    .array(imageFormSchema)
    .max(5, { message: "Solo puedes subir 5 imagenes por articulo" }),
  imageRemoves: z.array(z.object({ id: z.string().min(1) })),
  name: z.string().min(1, { message: "El nombre es obligatorio" }),
  brand: z.string(),
  model: z.string(),
  year: z.number().optional(),
  description: z.string(),
  price: z
    .number({ message: "El precio debe de ser un numero" })
    .min(0, { message: "El precio debe ser mayor a 0" }),
  stock: z
    .number({ message: "El stock debe de ser un numero" })
    .int({ message: "El stock debe de ser un numero entero" })
    .min(0, { message: "La cantidad en stock debe de ser mayor a 0" }),
  code: z.string(),
});

export type ProductFormType = z.infer<typeof productFormSchema>;
export type ImageFormType = z.infer<typeof imageFormSchema>;

/* ------------------------------------------------------------------ */
/* Transport / RPC                                                    */
/* ------------------------------------------------------------------ */

const optionalFilterNumber = z
  .number()
  .nullish()
  .transform((value) => value ?? undefined);

export const productFiltersSchema = z.object({
  search: z
    .string()
    .nullish()
    .transform((value) => value ?? ""),
  brands: z
    .array(z.string())
    .nullish()
    .transform((value) => value ?? []),
  models: z
    .array(z.string())
    .nullish()
    .transform((value) => value ?? []),
  years: z
    .array(z.number())
    .nullish()
    .transform((value) => value ?? []),
  minPrice: optionalFilterNumber,
  maxPrice: optionalFilterNumber,
  minStock: optionalFilterNumber,
  maxStock: optionalFilterNumber,
});

export const listProductsInputSchema = z.object({
  filters: productFiltersSchema,
  page: z.number().int().min(1).default(1),
  take: z.number().int().min(1).max(100).default(10),
});

export const imageUploadSchema = z.object({
  id: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.enum([...ACCEPTED_IMAGE_TYPES]),
  base64: z.string().min(1),
});

const productPayloadSchema = z.object({
  name: z.string().min(1),
  brand: z.string().default(""),
  model: z.string().default(""),
  year: z.number().int().nullable().optional(),
  description: z.string(),
  price: z.number().min(0),
  stock: z.number().int().min(0),
  code: z.string().default(""),
});

export const createProductInputSchema = productPayloadSchema.extend({
  images: z.array(imageUploadSchema).min(1).max(5),
});

export const updateProductInputSchema = productPayloadSchema.extend({
  id: z.string().min(1),
  images: z.array(imageUploadSchema).max(5).default([]),
  imageRemoves: z.array(z.string()).default([]),
});

export const updateProductPriceInputSchema = z.object({
  id: z.string().min(1),
  price: z.number().min(0),
});

export const deleteProductInputSchema = z.object({
  id: z.string().min(1),
});

export const productImageOutputSchema = z.object({
  id: z.string(),
  shortName: z.string(),
  fullName: z.string(),
  extension: z.string(),
  url: z.string(),
});

export const productOutputSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  model: z.string().nullable(),
  year: z.number().nullable(),
  brand: z.string().nullable(),
  description: z.string().nullable(),
  stock: z.number(),
  price: z.number(),
  code: z.string().nullable(),
  createdAt: z.date().nullable(),
  updatedAt: z.date().nullable(),
  images: z.array(productImageOutputSchema),
});

export const productListOutputSchema = z.object({
  items: z.array(productOutputSchema),
  nextPage: z.number().int().min(2).nullable(),
});

export type ListProductsInput = z.infer<typeof listProductsInputSchema>;
export type CreateProductInput = z.infer<typeof createProductInputSchema>;
export type UpdateProductInput = z.infer<typeof updateProductInputSchema>;
export type UpdateProductPriceInput = z.infer<
  typeof updateProductPriceInputSchema
>;
export type DeleteProductInput = z.infer<typeof deleteProductInputSchema>;
