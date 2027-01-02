import { z } from "zod";
import { base } from "@/lib/orpc/base";
import {
  createEstablishmentInputSchema,
  createPurchaseInputSchema,
  deleteEstablishmentInputSchema,
  deletePurchaseInputSchema,
  establishmentOutputSchema,
  listPurchasesInputSchema,
  purchaseListOutputSchema,
  purchaseOutputSchema,
  updateEstablishmentInputSchema,
  updatePurchaseInputSchema,
} from "../application/purchase.schema";

export const purchaseContract = {
  list: base
    .route({
      method: "GET",
      path: "/purchases",
      summary: "Listar registros de compra",
      tags: ["Purchases"],
    })
    .input(listPurchasesInputSchema)
    .output(purchaseListOutputSchema),

  create: base
    .route({
      method: "POST",
      path: "/purchases",
      summary: "Crear registro de compra o gasto",
      tags: ["Purchases"],
    })
    .input(createPurchaseInputSchema)
    .output(purchaseOutputSchema),

  update: base
    .route({
      method: "POST",
      path: "/purchases/update",
      summary: "Actualizar registro de compra o gasto",
      tags: ["Purchases"],
    })
    .input(updatePurchaseInputSchema)
    .output(purchaseOutputSchema),

  delete: base
    .route({
      method: "POST",
      path: "/purchases/delete",
      summary: "Eliminar registro de compra o gasto",
      tags: ["Purchases"],
    })
    .input(deletePurchaseInputSchema)
    .output(z.object({ id: z.string() })),

  establishments: base
    .route({
      method: "GET",
      path: "/purchases/establishments",
      summary: "Listar lugares o establecimientos",
      tags: ["Purchases"],
    })
    .output(z.array(establishmentOutputSchema)),

  createEstablishment: base
    .route({
      method: "POST",
      path: "/purchases/establishments",
      summary: "Agregar lugar o establecimiento",
      tags: ["Purchases"],
    })
    .input(createEstablishmentInputSchema)
    .output(establishmentOutputSchema),

  updateEstablishment: base
    .route({
      method: "POST",
      path: "/purchases/establishments/update",
      summary: "Actualizar lugar o establecimiento",
      tags: ["Purchases"],
    })
    .input(updateEstablishmentInputSchema)
    .output(establishmentOutputSchema),

  deleteEstablishment: base
    .route({
      method: "POST",
      path: "/purchases/establishments/delete",
      summary: "Eliminar lugar o establecimiento",
      tags: ["Purchases"],
    })
    .input(deleteEstablishmentInputSchema)
    .output(z.object({ id: z.string() })),
};
