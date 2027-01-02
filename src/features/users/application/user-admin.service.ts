import type { UserAdminRepository } from "../domain/user-admin.repository";
import type { AdminUser } from "../domain/user-admin.type";
import type {
  ChangePasswordInput,
  CreateUserInput,
  UpdateOwnAccountInput,
  UpdateUserInput,
} from "./user-admin.schema";
import { createTwoFactorSetup } from "./two-factor";

export type TwoFactorSetupResult = Readonly<{
  user: AdminUser;
  secret: string;
  totpURI: string;
  backupCodes: string[];
}>;

const ensureEmailAvailable = async (
  repo: UserAdminRepository,
  email: string,
  excludeId?: string,
) => {
  const existing = await repo.findByEmail(email);
  if (existing && existing.id !== excludeId) {
    throw new Error("EMAIL_TAKEN");
  }
};

export const createAccount = async (
  repo: UserAdminRepository,
  input: CreateUserInput,
  pending: boolean,
): Promise<AdminUser> => {
  await ensureEmailAvailable(repo, input.email);

  return repo.createUser({
    name: input.name,
    email: input.email,
    password: input.password,
    pending,
  });
};

export const updateUserAccount = async (
  repo: UserAdminRepository,
  input: UpdateUserInput | (UpdateOwnAccountInput & { id: string }),
): Promise<AdminUser> => {
  const existing = await repo.findById(input.id);
  if (!existing) throw new Error("USER_NOT_FOUND");

  await ensureEmailAvailable(repo, input.email, input.id);
  const updated = await repo.updateUser({
    id: input.id,
    name: input.name,
    email: input.email,
    ...("isSuperAdmin" in input
      ? { isSuperAdmin: input.isSuperAdmin }
      : {}),
  });

  if ("newPassword" in input && input.newPassword) {
    await repo.setPassword(input.id, input.newPassword);
  }

  return updated;
};

export const changeUserPassword = async (
  repo: UserAdminRepository,
  input: ChangePasswordInput,
): Promise<void> => {
  await repo.setPassword(input.id, input.newPassword);
};

export const enableTwoFactor = async (
  repo: UserAdminRepository,
  user: AdminUser,
): Promise<TwoFactorSetupResult> => {
  const setup = await createTwoFactorSetup(user.email);
  const updated = await repo.setTwoFactor(user.id, {
    enabled: true,
    secret: setup.encryptedSecret,
    backupCodes: setup.encryptedBackupCodes,
  });

  return {
    user: updated,
    secret: setup.setupKey,
    totpURI: setup.totpURI,
    backupCodes: [...setup.backupCodes],
  };
};

export const disableTwoFactor = async (
  repo: UserAdminRepository,
  user: AdminUser,
): Promise<AdminUser> => repo.setTwoFactor(user.id, { enabled: false });
