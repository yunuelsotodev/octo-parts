import { base } from "@/lib/orpc/base";
import { z } from "zod";
import {
  addCartItemInputSchema,
  cartListOutputSchema,
  cartOutputSchema,
  deleteCartInputSchema,
  sellCartInputSchema,
  updateCartInputSchema,
} from "../application/cart.schema";

export const cartContract = {
  list: base
    .route({
      method: "GET",
      path: "/cart",
      summary: "Listar carritos",
      tags: ["Cart"],
    })
    .output(cartListOutputSchema),

  add: base
    .route({
      method: "POST",
      path: "/cart/add",
      summary: "Agregar producto al carrito",
      tags: ["Cart"],
    })
    .input(addCartItemInputSchema)
    .output(cartOutputSchema),

  update: base
    .route({
      method: "POST",
      path: "/cart/update",
      summary: "Actualizar carrito",
      tags: ["Cart"],
    })
    .input(updateCartInputSchema)
    .output(cartOutputSchema),

  delete: base
    .route({
      method: "POST",
      path: "/cart/delete",
      summary: "Eliminar carrito",
      tags: ["Cart"],
    })
    .input(deleteCartInputSchema)
    .output(z.object({ id: z.string() })),

  sell: base
    .route({
      method: "POST",
      path: "/cart/sell",
      summary: "Concretar venta del carrito",
      tags: ["Cart"],
    })
    .input(sellCartInputSchema)
    .output(cartOutputSchema),
};
