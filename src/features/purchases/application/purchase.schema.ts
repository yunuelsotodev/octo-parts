import { z } from "zod";
import { DATE_KEY_PATTERN, isDateKey } from "@/shared/lib/date-only";

export const purchaseTypeSchema = z.enum(["producto", "gasto"]);

const dateKeySchema = z
  .string()
  .regex(DATE_KEY_PATTERN, "Selecciona una fecha válida")
  .refine(isDateKey, "Selecciona una fecha válida");

export const listPurchasesInputSchema = z.object({
  type: purchaseTypeSchema.optional(),
  from: dateKeySchema.optional(),
  to: dateKeySchema.optional(),
  placeId: z.string().min(1).optional(),
});

export const createPurchaseInputSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("producto"),
    productId: z.string().min(1, "Selecciona un producto"),
    amount: z.number().int().min(1, "La cantidad debe ser al menos 1"),
    price: z.number().min(0, "El precio de compra no puede ser negativo"),
    salePrice: z.number().min(0, "El precio de venta no puede ser negativo"),
    description: z.string().trim().default(""),
    purchaseDate: dateKeySchema,
    placeId: z.string().trim().nullable().optional().default(null),
  }),
  z.object({
    type: z.literal("gasto"),
    description: z.string().trim().min(1, "Describe el gasto o concepto"),
    price: z.number().min(0, "El costo no puede ser negativo"),
    purchaseDate: dateKeySchema,
    placeId: z.string().trim().nullable().optional().default(null),
  }),
]);

export const createEstablishmentInputSchema = z.object({
  name: z.string().trim().min(1, "El nombre del lugar es obligatorio"),
  address: z.string().trim().optional().default(""),
});

export const purchaseFormSchema = z
  .object({
    type: purchaseTypeSchema,
    purchaseDate: z
      .string()
      .min(1, "Selecciona la fecha de compra")
      .refine(isDateKey, "Selecciona una fecha válida"),
    placeId: z.string(),
    productId: z.string(),
    amount: z
      .number({ message: "La cantidad es obligatoria" })
      .int("La cantidad debe ser un número entero")
      .min(1, "La cantidad debe ser al menos 1"),
    price: z
      .number({ message: "El costo es obligatorio" })
      .min(0, "El costo no puede ser negativo"),
    salePrice: z
      .number({ message: "El precio de venta es obligatorio" })
      .min(0, "El precio de venta no puede ser negativo"),
    description: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "producto") {
      if (!data.productId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Selecciona un producto",
          path: ["productId"],
        });
      }
      return;
    }

    if (data.description.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Describe el gasto o concepto",
        path: ["description"],
      });
    }
  });

export const establishmentOutputSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string().nullable(),
  createdAt: z.date().nullable(),
  updatedAt: z.date().nullable(),
});

export const purchaseOutputSchema = z.object({
  id: z.string(),
  type: purchaseTypeSchema,
  productId: z.string().nullable(),
  productName: z.string().nullable(),
  amount: z.number(),
  price: z.number(),
  salePrice: z.number().nullable(),
  description: z.string().nullable(),
  purchaseDate: z.string(),
  placeId: z.string().nullable(),
  placeName: z.string().nullable(),
  placeAddress: z.string().nullable(),
  total: z.number(),
  createdAt: z.date().nullable(),
  updatedAt: z.date().nullable(),
});

export const purchaseListOutputSchema = z.object({
  items: z.array(purchaseOutputSchema),
});

export type ListPurchasesInput = z.infer<typeof listPurchasesInputSchema>;
export type CreatePurchaseInput = z.infer<typeof createPurchaseInputSchema>;
export type CreateEstablishmentInput = z.infer<
  typeof createEstablishmentInputSchema
>;
export type PurchaseFormType = z.infer<typeof purchaseFormSchema>;
