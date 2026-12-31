import { z } from "zod";
import { base } from "@/lib/orpc/base";
import {
  createEstablishmentInputSchema,
  createPurchaseInputSchema,
  establishmentOutputSchema,
  listPurchasesInputSchema,
  purchaseListOutputSchema,
  purchaseOutputSchema,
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
};
