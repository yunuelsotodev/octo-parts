import { z } from "zod";
import { base } from "@/lib/orpc/base";

const modelOutputSchema = z.object({
  id: z.string(),
  name: z.string(),
  brandId: z.string().nullable(),
});

const brandOutputSchema = z.object({
  id: z.string(),
  name: z.string(),
  models: z.array(modelOutputSchema),
});

export const catalogContract = {
  brands: base
    .route({
      method: "GET",
      path: "/catalog/brands",
      summary: "Listar marcas con modelos",
      tags: ["Catalog"],
    })
    .output(z.array(brandOutputSchema)),

  models: base
    .route({
      method: "GET",
      path: "/catalog/models",
      summary: "Listar modelos",
      tags: ["Catalog"],
    })
    .output(z.array(modelOutputSchema)),
};
