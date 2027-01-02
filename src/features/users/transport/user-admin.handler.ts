import { implement } from "@orpc/server";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import type { AppContext } from "@/lib/orpc/context";
import { logActivity, logSessionActivity } from "../application/activity-logger";
import {
  changeUserPassword,
  createAccount,
  disableTwoFactor,
  enableTwoFactor,
  updateUserAccount,
} from "../application/user-admin.service";
import { makeDrizzleUserAdminRepository } from "../infrastructure/drizzle-user-admin.repository";
import { userAdminContract } from "./user-admin.contract";

const userAdminRepo = makeDrizzleUserAdminRepository(db);
const os = implement({ users: userAdminContract }).$context<AppContext>();

const requireAdmin = os.middleware(async ({ context, next, errors }) => {
  const session = await auth.api.getSession({ headers: context.headers });

  if (!session) {
    throw errors.UNAUTHORIZED();
  }

  if ((session.user as { role?: string }).role !== "admin") {
    throw errors.FORBIDDEN();
  }

  return next();
});

const requireSuperAdmin = os.middleware(async ({ context, next, errors }) => {
  const session = await auth.api.getSession({ headers: context.headers });

  if (!session) {
    throw errors.UNAUTHORIZED();
  }

  if ((session.user as { role?: string }).role !== "admin") {
    throw errors.FORBIDDEN();
  }

  if ((session.user as { isSuperAdmin?: boolean }).isSuperAdmin !== true) {
    throw errors.FORBIDDEN();
  }

  return next();
});

type UserErrorHelpers = Readonly<{
  NOT_FOUND: (options: {
    data: { resource: string; id: string };
  }) => Error;
  VALIDATION: (options: { data: { detail: string } }) => Error;
  INTERNAL: () => Error;
}>;

const mapUserError = (
  error: unknown,
  errors: UserErrorHelpers,
  userId = "",
): never => {
  if (error instanceof Error) {
    if (error.message === "USER_NOT_FOUND") {
      throw errors.NOT_FOUND({
        data: { resource: "user", id: userId },
      });
    }

    if (error.message === "EMAIL_TAKEN") {
      throw errors.VALIDATION({
        data: { detail: "Ya existe una cuenta con ese correo electrónico" },
      });
    }

    if (error.message === "SELF_ACTION") {
      throw errors.VALIDATION({
        data: { detail: "No puedes realizar esta acción sobre tu propia cuenta" },
      });
    }

    if (error.message === "SELF_DEMOTE") {
      throw errors.VALIDATION({
        data: {
          detail: "No puedes quitarte el rol de super administrador a ti mismo",
        },
      });
    }

    if (error.message === "SUPER_ADMIN_PROTECTED") {
      throw errors.VALIDATION({
        data: { detail: "No puedes realizar esta acción sobre un super administrador" },
      });
    }

    if (error.message === "TWO_FACTOR_ALREADY_ENABLED") {
      throw errors.VALIDATION({
        data: { detail: "La cuenta ya tiene doble factor activado" },
      });
    }

    if (error.message === "TWO_FACTOR_NOT_ENABLED") {
      throw errors.VALIDATION({
        data: { detail: "La cuenta no tiene doble factor activado" },
      });
    }
  }

  throw errors.INTERNAL();
};

const getSessionUserId = async (headers: Headers): Promise<string> => {
  const session = await auth.api.getSession({ headers });
  if (!session) throw new Error("UNAUTHORIZED");
  return session.user.id;
};

const ensureTargetUser = async (id: string) => {
  const target = await userAdminRepo.findById(id);
  if (!target) throw new Error("USER_NOT_FOUND");
  return target;
};

export const logLogin = os.users.logLogin.handler(async ({ context, errors }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session) {
    throw errors.UNAUTHORIZED();
  }

  await logSessionActivity(context.headers, {
    action: "auth.login",
    entityType: "session",
    entityId: session.session.id,
    description: "Inició sesión",
  });

  return { success: true };
});

export const requestAccount = os.users.requestAccount.handler(
  async ({ input, errors }) => {
    try {
      const name = input.email.split("@")[0].trim() || input.email;
      const user = await createAccount(
        userAdminRepo,
        {
          name,
          email: input.email,
          password: input.password,
        },
        true,
      );
      await logActivity({
        userId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        action: "account.request",
        entityType: "user",
        entityId: user.id,
        description: "Solicitó una cuenta",
      });
      return { id: user.id };
    } catch (error) {
      return mapUserError(error, errors);
    }
  },
);

export const getOwnAccount = os.users.account
  .use(requireAdmin)
  .handler(async ({ context, errors }) => {
    try {
      const userId = await getSessionUserId(context.headers);
      const user = await userAdminRepo.findById(userId);
      if (!user) throw new Error("USER_NOT_FOUND");
      return user;
    } catch (error) {
      return mapUserError(error, errors);
    }
  });

export const updateOwnAccount = os.users.updateAccount
  .use(requireAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const userId = await getSessionUserId(context.headers);
      const updated = await updateUserAccount(userAdminRepo, {
        ...input,
        id: userId,
      });
      await logSessionActivity(context.headers, {
        action: "account.update",
        entityType: "user",
        entityId: userId,
        description: input.newPassword
          ? "Actualizó su cuenta y cambió su contraseña"
          : "Actualizó los datos de su cuenta",
      });
      return updated;
    } catch (error) {
      return mapUserError(error, errors);
    }
  });

export const enableOwnTwoFactor = os.users.enableAccountTwoFactor
  .use(requireAdmin)
  .handler(async ({ context, errors }) => {
    try {
      const userId = await getSessionUserId(context.headers);
      const user = await ensureTargetUser(userId);
      if (user.twoFactorEnabled) throw new Error("TWO_FACTOR_ALREADY_ENABLED");
      const setup = await enableTwoFactor(userAdminRepo, user);
      await logSessionActivity(context.headers, {
        action: "user.two_factor_enable",
        entityType: "user",
        entityId: user.id,
        description: "Activó doble factor (2FA) en su cuenta",
      });
      return setup;
    } catch (error) {
      return mapUserError(error, errors);
    }
  });

export const disableOwnTwoFactor = os.users.disableAccountTwoFactor
  .use(requireAdmin)
  .handler(async ({ context, errors }) => {
    try {
      const userId = await getSessionUserId(context.headers);
      const user = await ensureTargetUser(userId);
      if (!user.twoFactorEnabled) throw new Error("TWO_FACTOR_NOT_ENABLED");
      const updated = await disableTwoFactor(userAdminRepo, user);
      await logSessionActivity(context.headers, {
        action: "user.two_factor_disable",
        entityType: "user",
        entityId: user.id,
        description: "Desactivó doble factor (2FA) en su cuenta",
      });
      return updated;
    } catch (error) {
      return mapUserError(error, errors);
    }
  });

export const listUsers = os.users.list
  .use(requireSuperAdmin)
  .handler(async () => [...(await userAdminRepo.listUsers())]);

export const listActivity = os.users.listActivity
  .use(requireSuperAdmin)
  .handler(async ({ input }) => {
    const result = await userAdminRepo.listActivity({
      userId: input.userId,
      page: input.page,
      take: input.take,
    });
    return {
      items: [...result.items],
      nextPage: result.nextPage,
    };
  });

export const createUser = os.users.create
  .use(requireSuperAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const user = await createAccount(userAdminRepo, input, false);
      await logSessionActivity(context.headers, {
        action: "user.create",
        entityType: "user",
        entityId: user.id,
        description: `Registró la cuenta de ${user.email}`,
        metadata: { targetUserId: user.id, targetEmail: user.email },
      });
      return user;
    } catch (error) {
      return mapUserError(error, errors);
    }
  });

export const updateUser = os.users.update
  .use(requireSuperAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const actorId = await getSessionUserId(context.headers);
      const target = await ensureTargetUser(input.id);
      if (input.id === actorId && target.isSuperAdmin && !input.isSuperAdmin) {
        throw new Error("SELF_DEMOTE");
      }
      const updated = await updateUserAccount(userAdminRepo, input);
      const roleChange =
        input.isSuperAdmin === target.isSuperAdmin
          ? ""
          : input.isSuperAdmin
            ? " y le otorgó el rol de super administrador"
            : " y le quitó el rol de super administrador";
      await logSessionActivity(context.headers, {
        action: "user.update",
        entityType: "user",
        entityId: updated.id,
        description: `Editó la cuenta de ${target.email}${roleChange}`,
        metadata: { targetUserId: updated.id, targetEmail: updated.email },
      });
      return updated;
    } catch (error) {
      return mapUserError(error, errors, input.id);
    }
  });

export const changePassword = os.users.changePassword
  .use(requireSuperAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const target = await ensureTargetUser(input.id);
      await changeUserPassword(userAdminRepo, input);
      await logSessionActivity(context.headers, {
        action: "user.change_password",
        entityType: "user",
        entityId: target.id,
        description: `Cambió la contraseña de ${target.email}`,
        metadata: { targetUserId: target.id, targetEmail: target.email },
      });
      return { id: input.id };
    } catch (error) {
      return mapUserError(error, errors, input.id);
    }
  });

export const approveUser = os.users.approve
  .use(requireSuperAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const target = await ensureTargetUser(input.id);
      const updated = await userAdminRepo.approveUser(input.id);
      await logSessionActivity(context.headers, {
        action: "user.approve",
        entityType: "user",
        entityId: updated.id,
        description: `Aceptó la solicitud de cuenta de ${target.email}`,
        metadata: { targetUserId: updated.id, targetEmail: target.email },
      });
      return updated;
    } catch (error) {
      return mapUserError(error, errors, input.id);
    }
  });

export const revokeAccess = os.users.revokeAccess
  .use(requireSuperAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const actorId = await getSessionUserId(context.headers);
      if (input.id === actorId) throw new Error("SELF_ACTION");
      const target = await ensureTargetUser(input.id);
      if (target.isSuperAdmin) throw new Error("SUPER_ADMIN_PROTECTED");
      const updated = await userAdminRepo.setRevoked(input.id, true);
      await logSessionActivity(context.headers, {
        action: "user.revoke_access",
        entityType: "user",
        entityId: updated.id,
        description: `Revocó el acceso de ${target.email}`,
        metadata: { targetUserId: updated.id, targetEmail: target.email },
      });
      return updated;
    } catch (error) {
      return mapUserError(error, errors, input.id);
    }
  });

export const restoreAccess = os.users.restoreAccess
  .use(requireSuperAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const target = await ensureTargetUser(input.id);
      const updated = await userAdminRepo.setRevoked(input.id, false);
      await logSessionActivity(context.headers, {
        action: "user.restore_access",
        entityType: "user",
        entityId: updated.id,
        description: `Restauró el acceso de ${target.email}`,
        metadata: { targetUserId: updated.id, targetEmail: target.email },
      });
      return updated;
    } catch (error) {
      return mapUserError(error, errors, input.id);
    }
  });

export const deleteUser = os.users.delete
  .use(requireSuperAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const actorId = await getSessionUserId(context.headers);
      if (input.id === actorId) throw new Error("SELF_ACTION");
      const target = await ensureTargetUser(input.id);
      if (target.isSuperAdmin) throw new Error("SUPER_ADMIN_PROTECTED");
      await userAdminRepo.deleteUser(input.id);
      await logSessionActivity(context.headers, {
        action: "user.delete",
        entityType: "user",
        entityId: target.id,
        description: `Eliminó la cuenta de ${target.email}`,
        metadata: { targetUserId: target.id, targetEmail: target.email },
      });
      return { id: input.id };
    } catch (error) {
      return mapUserError(error, errors, input.id);
    }
  });

export const enableUserTwoFactor = os.users.enableTwoFactor
  .use(requireSuperAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const target = await ensureTargetUser(input.id);
      if (target.twoFactorEnabled) throw new Error("TWO_FACTOR_ALREADY_ENABLED");
      const setup = await enableTwoFactor(userAdminRepo, target);
      await logSessionActivity(context.headers, {
        action: "user.two_factor_enable",
        entityType: "user",
        entityId: target.id,
        description: `Activó doble factor (2FA) para ${target.email}`,
        metadata: { targetUserId: target.id, targetEmail: target.email },
      });
      return setup;
    } catch (error) {
      return mapUserError(error, errors, input.id);
    }
  });

export const disableUserTwoFactor = os.users.disableTwoFactor
  .use(requireSuperAdmin)
  .handler(async ({ input, context, errors }) => {
    try {
      const target = await ensureTargetUser(input.id);
      if (!target.twoFactorEnabled) throw new Error("TWO_FACTOR_NOT_ENABLED");
      const updated = await disableTwoFactor(userAdminRepo, target);
      await logSessionActivity(context.headers, {
        action: "user.two_factor_disable",
        entityType: "user",
        entityId: target.id,
        description: `Desactivó doble factor (2FA) de ${target.email}`,
        metadata: { targetUserId: target.id, targetEmail: target.email },
      });
      return updated;
    } catch (error) {
      return mapUserError(error, errors, input.id);
    }
  });
