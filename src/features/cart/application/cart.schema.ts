import { z } from "zod";

export const productToCartSchema = z.object({
  cartname: z.string().min(1, "El nombre del carrito es obligatorio"),
  amount: z.number().min(1, "La cantidad tiene que ser de almenos 1"),
});

export type ProductToCartType = z.infer<typeof productToCartSchema>;

export const addCartItemInputSchema = z.object({
  cartName: z.string().trim().min(1),
  productId: z.string().min(1),
  amount: z.number().int().min(1),
});

const cartItemUpdateSchema = z.object({
  productId: z.string().min(1),
  amount: z.number().int().min(1, "La cantidad debe ser al menos 1"),
  price: z.number().min(0, "El precio no puede ser negativo"),
});

const cartItemsUpdateSchema = z
  .array(cartItemUpdateSchema)
  .min(1, "El carrito debe tener al menos un producto")
  .refine(
    (items) => new Set(items.map((item) => item.productId)).size === items.length,
    { message: "No se pueden repetir productos en el carrito" },
  );

export const updateCartFormSchema = z.object({
  name: z.string().trim().min(1, "El nombre del carrito es obligatorio"),
  items: cartItemsUpdateSchema,
});

export const updateCartInputSchema = updateCartFormSchema.extend({
  id: z.string().min(1),
});

export const deleteCartInputSchema = z.object({
  id: z.string().min(1),
});

export const sellCartInputSchema = z.object({
  id: z.string().min(1),
});

export const cartStatusSchema = z.enum(["no_vendido", "vendido"]);

export const cartItemOutputSchema = z.object({
  id: z.string(),
  productId: z.string(),
  productName: z.string(),
  productImageUrl: z.string().nullable(),
  amount: z.number(),
  price: z.number(),
});

export const cartOutputSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  total: z.number(),
  status: cartStatusSchema,
  createdAt: z.date().nullable(),
  updatedAt: z.date().nullable(),
  items: z.array(cartItemOutputSchema),
});

export const cartListOutputSchema = z.object({
  items: z.array(cartOutputSchema),
});

export type AddCartItemInput = z.infer<typeof addCartItemInputSchema>;
export type UpdateCartFormType = z.infer<typeof updateCartFormSchema>;
export type UpdateCartInput = z.infer<typeof updateCartInputSchema>;
export type DeleteCartInput = z.infer<typeof deleteCartInputSchema>;
export type SellCartInput = z.infer<typeof sellCartInputSchema>;
