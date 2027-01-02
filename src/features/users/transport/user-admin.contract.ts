import { z } from "zod";
import { base } from "@/lib/orpc/base";
import {
  activityListOutputSchema,
  adminUserOutputSchema,
  changePasswordInputSchema,
  createUserInputSchema,
  listActivityInputSchema,
  requestAccountInputSchema,
  twoFactorSetupOutputSchema,
  updateOwnAccountInputSchema,
  updateUserInputSchema,
  userIdInputSchema,
} from "../application/user-admin.schema";

export const userAdminContract = {
  list: base
    .route({
      method: "GET",
      path: "/users",
      summary: "Listar usuarios",
      tags: ["Users"],
    })
    .output(z.array(adminUserOutputSchema)),

  listActivity: base
    .route({
      method: "GET",
      path: "/users/activity",
      summary: "Listar actividad de usuarios",
      tags: ["Users"],
    })
    .input(listActivityInputSchema)
    .output(activityListOutputSchema),

  logLogin: base
    .route({
      method: "POST",
      path: "/users/log-login",
      summary: "Registrar inicio de sesión",
      tags: ["Users"],
    })
    .output(z.object({ success: z.boolean() })),

  requestAccount: base
    .route({
      method: "POST",
      path: "/users/request-account",
      summary: "Solicitar una cuenta",
      tags: ["Users"],
    })
    .input(requestAccountInputSchema)
    .output(z.object({ id: z.string() })),

  account: base
    .route({
      method: "GET",
      path: "/users/account",
      summary: "Obtener mi cuenta",
      tags: ["Users"],
    })
    .output(adminUserOutputSchema),

  updateAccount: base
    .route({
      method: "POST",
      path: "/users/account/update",
      summary: "Actualizar mi cuenta",
      tags: ["Users"],
    })
    .input(updateOwnAccountInputSchema)
    .output(adminUserOutputSchema),

  enableAccountTwoFactor: base
    .route({
      method: "POST",
      path: "/users/account/two-factor/enable",
      summary: "Activar doble factor de mi cuenta",
      tags: ["Users"],
    })
    .output(twoFactorSetupOutputSchema),

  disableAccountTwoFactor: base
    .route({
      method: "POST",
      path: "/users/account/two-factor/disable",
      summary: "Desactivar doble factor de mi cuenta",
      tags: ["Users"],
    })
    .output(adminUserOutputSchema),

  create: base
    .route({
      method: "POST",
      path: "/users/create",
      summary: "Registrar cuenta",
      tags: ["Users"],
    })
    .input(createUserInputSchema)
    .output(adminUserOutputSchema),

  update: base
    .route({
      method: "POST",
      path: "/users/update",
      summary: "Editar usuario",
      tags: ["Users"],
    })
    .input(updateUserInputSchema)
    .output(adminUserOutputSchema),

  changePassword: base
    .route({
      method: "POST",
      path: "/users/change-password",
      summary: "Cambiar contraseña de un usuario",
      tags: ["Users"],
    })
    .input(changePasswordInputSchema)
    .output(z.object({ id: z.string() })),

  approve: base
    .route({
      method: "POST",
      path: "/users/approve",
      summary: "Aceptar solicitud de cuenta",
      tags: ["Users"],
    })
    .input(userIdInputSchema)
    .output(adminUserOutputSchema),

  revokeAccess: base
    .route({
      method: "POST",
      path: "/users/revoke-access",
      summary: "Revocar acceso de usuario",
      tags: ["Users"],
    })
    .input(userIdInputSchema)
    .output(adminUserOutputSchema),

  restoreAccess: base
    .route({
      method: "POST",
      path: "/users/restore-access",
      summary: "Restaurar acceso de usuario",
      tags: ["Users"],
    })
    .input(userIdInputSchema)
    .output(adminUserOutputSchema),

  delete: base
    .route({
      method: "POST",
      path: "/users/delete",
      summary: "Eliminar usuario",
      tags: ["Users"],
    })
    .input(userIdInputSchema)
    .output(z.object({ id: z.string() })),

  enableTwoFactor: base
    .route({
      method: "POST",
      path: "/users/two-factor/enable",
      summary: "Activar doble factor de un usuario",
      tags: ["Users"],
    })
    .input(userIdInputSchema)
    .output(twoFactorSetupOutputSchema),

  disableTwoFactor: base
    .route({
      method: "POST",
      path: "/users/two-factor/disable",
      summary: "Desactivar doble factor de un usuario",
      tags: ["Users"],
    })
    .input(userIdInputSchema)
    .output(adminUserOutputSchema),
};
