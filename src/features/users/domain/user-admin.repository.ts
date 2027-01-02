import type {
  ActivityListParams,
  ActivityListResult,
  ActivityLogInput,
  AdminUser,
  CreateUserData,
  UpdateUserData,
} from "./user-admin.type";

export type TwoFactorSetupData =
  | Readonly<{
      enabled: true;
      secret: string;
      backupCodes: string;
    }>
  | Readonly<{
      enabled: false;
    }>;

export type UserAdminRepository = Readonly<{
  listUsers: () => Promise<readonly AdminUser[]>;
  findById: (id: string) => Promise<AdminUser | null>;
  findByEmail: (email: string) => Promise<AdminUser | null>;
  createUser: (data: CreateUserData) => Promise<AdminUser>;
  updateUser: (data: UpdateUserData) => Promise<AdminUser>;
  setPassword: (id: string, newPassword: string) => Promise<void>;
  approveUser: (id: string) => Promise<AdminUser>;
  setRevoked: (id: string, revoked: boolean) => Promise<AdminUser>;
  deleteUser: (id: string) => Promise<void>;
  setTwoFactor: (id: string, data: TwoFactorSetupData) => Promise<AdminUser>;
  listActivity: (params: ActivityListParams) => Promise<ActivityListResult>;
  createActivity: (data: ActivityLogInput) => Promise<void>;
}>;
