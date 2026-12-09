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
  createdAt: z.date().nullable(),
  updatedAt: z.date().nullable(),
  items: z.array(cartItemOutputSchema),
});

export const cartListOutputSchema = z.object({
  items: z.array(cartOutputSchema),
});

export type AddCartItemInput = z.infer<typeof addCartItemInputSchema>;
