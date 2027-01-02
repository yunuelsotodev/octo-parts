import { z } from "zod";

export const createBrandInputSchema = z.object({
  name: z.string().trim().min(1, "El nombre de la marca es obligatorio"),
});

export const updateBrandInputSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "El nombre de la marca es obligatorio"),
});

export const deleteBrandInputSchema = z.object({
  id: z.string().min(1),
});

export const createModelInputSchema = z.object({
  modelName: z.string().trim().min(1, "El nombre del modelo es obligatorio"),
  brandName: z.string().trim().min(1, "La marca es obligatoria"),
});

export const updateModelInputSchema = createModelInputSchema.extend({
  id: z.string().min(1),
});

export const deleteModelInputSchema = z.object({
  id: z.string().min(1),
});

export type CreateBrandInput = z.infer<typeof createBrandInputSchema>;
export type UpdateBrandInput = z.infer<typeof updateBrandInputSchema>;
export type DeleteBrandInput = z.infer<typeof deleteBrandInputSchema>;
export type CreateModelInput = z.infer<typeof createModelInputSchema>;
export type UpdateModelInput = z.infer<typeof updateModelInputSchema>;
export type DeleteModelInput = z.infer<typeof deleteModelInputSchema>;
