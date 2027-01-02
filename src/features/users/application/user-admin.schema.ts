import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .min(1, "El correo es obligatorio")
  .refine(
    (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    "Ingresa un correo válido",
  )
  .transform((value) => value.toLowerCase());

const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres");

const optionalNewPasswordSchema = z
  .union([z.literal(""), passwordSchema])
  .optional()
  .default("");

export const accountStatusSchema = z.enum(["pending", "active", "revoked"]);

export const adminUserOutputSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(["admin", "user"]),
  isSuperAdmin: z.boolean(),
  status: accountStatusSchema,
  banned: z.boolean(),
  banReason: z.string().nullable(),
  emailVerified: z.boolean(),
  twoFactorEnabled: z.boolean(),
  createdAt: z.date().nullable(),
  updatedAt: z.date().nullable(),
});

export const activityOutputSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  actorName: z.string().nullable(),
  actorEmail: z.string().nullable(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().nullable(),
  description: z.string(),
  metadata: z.record(z.string(), z.unknown()).nullable(),
  createdAt: z.date(),
});

export const listActivityInputSchema = z.object({
  userId: z.string().min(1).optional(),
  page: z.number().int().min(1).default(1),
  take: z.number().int().min(1).max(100).default(30),
});

export const activityListOutputSchema = z.object({
  items: z.array(activityOutputSchema),
  nextPage: z.number().int().min(2).nullable(),
});

export const requestAccountInputSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const createUserInputSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  email: emailSchema,
  password: passwordSchema,
});

export const updateUserInputSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  email: emailSchema,
  isSuperAdmin: z.boolean(),
});

export const updateOwnAccountInputSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  email: emailSchema,
  newPassword: optionalNewPasswordSchema,
});

export const changePasswordInputSchema = z.object({
  id: z.string().min(1),
  newPassword: passwordSchema,
});

export const userIdInputSchema = z.object({
  id: z.string().min(1),
});

export const twoFactorSetupOutputSchema = z.object({
  user: adminUserOutputSchema,
  secret: z.string(),
  totpURI: z.string(),
  backupCodes: z.array(z.string()),
});

export type RequestAccountInput = z.infer<typeof requestAccountInputSchema>;
export type CreateUserInput = z.infer<typeof createUserInputSchema>;
export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;
export type UpdateOwnAccountInput = z.infer<typeof updateOwnAccountInputSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;
export type UserIdInput = z.infer<typeof userIdInputSchema>;
export type ListActivityInput = z.infer<typeof listActivityInputSchema>;
