import { z } from "zod";
import { base } from "@/lib/orpc/base";
import {
  createBrandInputSchema,
  createModelInputSchema,
  deleteBrandInputSchema,
  deleteModelInputSchema,
  updateBrandInputSchema,
  updateModelInputSchema,
} from "../application/catalog.schema";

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

  createBrand: base
    .route({
      method: "POST",
      path: "/catalog/brands",
      summary: "Agregar marca al catalogo",
      tags: ["Catalog"],
    })
    .input(createBrandInputSchema)
    .output(brandOutputSchema),

  updateBrand: base
    .route({
      method: "POST",
      path: "/catalog/brands/update",
      summary: "Editar marca del catalogo",
      tags: ["Catalog"],
    })
    .input(updateBrandInputSchema)
    .output(brandOutputSchema),

  deleteBrand: base
    .route({
      method: "POST",
      path: "/catalog/brands/delete",
      summary: "Eliminar marca del catalogo",
      tags: ["Catalog"],
    })
    .input(deleteBrandInputSchema)
    .output(z.object({ id: z.string() })),

  createModel: base
    .route({
      method: "POST",
      path: "/catalog/models",
      summary: "Agregar modelo al catalogo con su marca",
      tags: ["Catalog"],
    })
    .input(createModelInputSchema)
    .output(
      z.object({
        brand: brandOutputSchema,
        model: modelOutputSchema,
      }),
    ),

  updateModel: base
    .route({
      method: "POST",
      path: "/catalog/models/update",
      summary: "Editar modelo del catalogo",
      tags: ["Catalog"],
    })
    .input(updateModelInputSchema)
    .output(
      z.object({
        brand: brandOutputSchema,
        model: modelOutputSchema,
      }),
    ),

  deleteModel: base
    .route({
      method: "POST",
      path: "/catalog/models/delete",
      summary: "Eliminar modelo del catalogo",
      tags: ["Catalog"],
    })
    .input(deleteModelInputSchema)
    .output(z.object({ id: z.string() })),
};
