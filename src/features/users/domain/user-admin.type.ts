export type AccountStatus = "pending" | "active" | "revoked";

export type AdminUser = Readonly<{
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  isSuperAdmin: boolean;
  status: AccountStatus;
  banned: boolean;
  banReason: string | null;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}>;

export type ActivityLogEntry = Readonly<{
  id: string;
  userId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  description: string;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}>;

export type CreateUserData = Readonly<{
  name: string;
  email: string;
  password: string;
  pending: boolean;
}>;

export type UpdateUserData = Readonly<{
  id: string;
  name: string;
  email: string;
  isSuperAdmin?: boolean;
}>;

export type ActivityListParams = Readonly<{
  userId?: string;
  page: number;
  take: number;
}>;

export type ActivityListResult = Readonly<{
  items: readonly ActivityLogEntry[];
  nextPage: number | null;
}>;

export type ActivityLogInput = Readonly<{
  userId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  description: string;
  metadata?: Record<string, unknown> | null;
}>;
