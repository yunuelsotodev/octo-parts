import { base } from "@/lib/orpc/base";
import {
  addCartItemInputSchema,
  cartListOutputSchema,
  cartOutputSchema,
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
};
