import { z } from "zod";

export const createBrandInputSchema = z.object({
  name: z.string().trim().min(1, "El nombre de la marca es obligatorio"),
});

export const createModelInputSchema = z.object({
  modelName: z.string().trim().min(1, "El nombre del modelo es obligatorio"),
  brandName: z.string().trim().min(1, "La marca es obligatoria"),
});

export type CreateBrandInput = z.infer<typeof createBrandInputSchema>;
export type CreateModelInput = z.infer<typeof createModelInputSchema>;
