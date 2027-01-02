import { z } from "zod";
import { base } from "@/lib/orpc/base";
import {
  createProductInputSchema,
  deleteProductInputSchema,
  listProductsInputSchema,
  productListOutputSchema,
  productOutputSchema,
  updateProductInputSchema,
  updateProductPriceInputSchema,
} from "../application/product.schema";

export const productContract = {
  list: base
    .route({
      method: "GET",
      path: "/products",
      summary: "Listar productos",
      tags: ["Products"],
    })
    .input(listProductsInputSchema)
    .output(productListOutputSchema),

  create: base
    .route({
      method: "POST",
      path: "/products",
      summary: "Crear producto",
      tags: ["Products"],
    })
    .input(createProductInputSchema)
    .output(productOutputSchema),

  update: base
    .route({
      method: "POST",
      path: "/products/update",
      summary: "Actualizar producto",
      tags: ["Products"],
    })
    .input(updateProductInputSchema)
    .output(productOutputSchema),

  updatePrice: base
    .route({
      method: "POST",
      path: "/products/update-price",
      summary: "Actualizar precio de producto",
      tags: ["Products"],
    })
    .input(updateProductPriceInputSchema)
    .output(productOutputSchema),

  delete: base
    .route({
      method: "POST",
      path: "/products/delete",
      summary: "Eliminar producto",
      tags: ["Products"],
    })
    .input(deleteProductInputSchema)
    .output(z.object({ id: z.string() })),
};
