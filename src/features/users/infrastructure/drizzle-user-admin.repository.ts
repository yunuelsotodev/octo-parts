import {
  and,
  asc,
  desc,
  eq,
  ne,
  sql,
  type SQL,
} from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { nanoid } from "nanoid";
import type { Db } from "@/infrastructure/persistence/drizzle/client";
import {
  accounts,
  activityLogs,
  sessions,
  twoFactorAuth,
  users,
} from "@/infrastructure/persistence/drizzle/schema";
import type {
  TwoFactorSetupData,
  UserAdminRepository,
} from "../domain/user-admin.repository";
import type {
  ActivityListParams,
  ActivityListResult,
  ActivityLogEntry,
  ActivityLogInput,
  AdminUser,
  CreateUserData,
  UpdateUserData,
} from "../domain/user-admin.type";

type UserRow = typeof users.$inferSelect;
type ActivityRow = typeof activityLogs.$inferSelect;

const toAdminUser = (row: UserRow): AdminUser => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role === "admin" ? "admin" : "user",
  isSuperAdmin: row.isSuperAdmin,
  status: row.banned
    ? row.banReason === "pending_approval"
      ? "pending"
      : "revoked"
    : "active",
  banned: row.banned,
  banReason: row.banReason,
  emailVerified: row.emailVerified,
  twoFactorEnabled: row.twoFactorEnabled,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const toActivity = (row: ActivityRow): ActivityLogEntry => ({
  id: row.id,
  userId: row.userId,
  actorName: row.actorName,
  actorEmail: row.actorEmail,
  action: row.action,
  entityType: row.entityType,
  entityId: row.entityId,
  description: row.description,
  metadata: row.metadata ?? null,
  createdAt: row.createdAt,
});

export const makeDrizzleUserAdminRepository = (
  db: Db,
): UserAdminRepository => {
  const findById = async (id: string): Promise<AdminUser | null> => {
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return row ? toAdminUser(row) : null;
  };

  return Object.freeze({
    listUsers: async (): Promise<readonly AdminUser[]> => {
      const rows = await db
        .select()
        .from(users)
        .orderBy(desc(users.isSuperAdmin), asc(users.name));

      return rows.map(toAdminUser);
    },

    findById,

    findByEmail: async (email: string): Promise<AdminUser | null> => {
      const [row] = await db
        .select()
        .from(users)
        .where(eq(sql`lower(${users.email})`, email.trim().toLowerCase()))
        .limit(1);

      return row ? toAdminUser(row) : null;
    },

    createUser: async (data: CreateUserData): Promise<AdminUser> => {
      const email = data.email.trim().toLowerCase();
      const passwordHash = await hashPassword(data.password);
      const userId = nanoid();
      const now = new Date();

      return db.transaction(async (tx) => {
        const [row] = await tx
          .insert(users)
          .values({
            id: userId,
            name: data.name.trim(),
            email,
            emailVerified: !data.pending,
            role: "admin",
            isSuperAdmin: false,
            banned: data.pending,
            banReason: data.pending ? "pending_approval" : null,
            createdAt: now,
            updatedAt: now,
          })
          .returning();

        await tx.insert(accounts).values({
          id: nanoid(),
          accountId: userId,
          providerId: "credential",
          userId,
          password: passwordHash,
          createdAt: now,
          updatedAt: now,
        });

        return toAdminUser(row);
      });
    },

    updateUser: async (data: UpdateUserData): Promise<AdminUser> => {
      const [row] = await db
        .update(users)
        .set({
          name: data.name.trim(),
          email: data.email.trim().toLowerCase(),
          ...(data.isSuperAdmin !== undefined
            ? { isSuperAdmin: data.isSuperAdmin }
            : {}),
          emailVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(users.id, data.id))
        .returning();

      if (!row) throw new Error("USER_NOT_FOUND");

      return toAdminUser(row);
    },

    setPassword: async (id: string, newPassword: string): Promise<void> => {
      const existing = await findById(id);
      if (!existing) throw new Error("USER_NOT_FOUND");

      const passwordHash = await hashPassword(newPassword);

      await db.transaction(async (tx) => {
        const [credentialAccount] = await tx
          .select({ id: accounts.id })
          .from(accounts)
          .where(
            and(eq(accounts.userId, id), eq(accounts.providerId, "credential")),
          )
          .limit(1);

        if (credentialAccount) {
          await tx
            .update(accounts)
            .set({ password: passwordHash, updatedAt: new Date() })
            .where(eq(accounts.id, credentialAccount.id));
        } else {
          const now = new Date();
          await tx.insert(accounts).values({
            id: nanoid(),
            accountId: id,
            providerId: "credential",
            userId: id,
            password: passwordHash,
            createdAt: now,
            updatedAt: now,
          });
        }

        await tx
          .update(users)
          .set({ updatedAt: new Date() })
          .where(eq(users.id, id));
      });
    },

    approveUser: async (id: string): Promise<AdminUser> => {
      const [row] = await db
        .update(users)
        .set({
          banned: false,
          banReason: null,
          banExpires: null,
          role: "admin",
          emailVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(users.id, id))
        .returning();

      if (!row) throw new Error("USER_NOT_FOUND");

      return toAdminUser(row);
    },

    setRevoked: async (id: string, revoked: boolean): Promise<AdminUser> => {
      return db.transaction(async (tx) => {
        const [row] = await tx
          .update(users)
          .set({
            banned: revoked,
            banReason: revoked ? "access_revoked" : null,
            banExpires: null,
            updatedAt: new Date(),
          })
          .where(eq(users.id, id))
          .returning();

        if (!row) throw new Error("USER_NOT_FOUND");

        if (revoked) {
          await tx.delete(sessions).where(eq(sessions.userId, id));
        }

        return toAdminUser(row);
      });
    },

    deleteUser: async (id: string): Promise<void> => {
      const [deleted] = await db
        .delete(users)
        .where(eq(users.id, id))
        .returning({ id: users.id });

      if (!deleted) throw new Error("USER_NOT_FOUND");
    },

    setTwoFactor: async (
      id: string,
      data: TwoFactorSetupData,
    ): Promise<AdminUser> => {
      return db.transaction(async (tx) => {
        await tx.delete(twoFactorAuth).where(eq(twoFactorAuth.userId, id));

        if (data.enabled) {
          await tx.insert(twoFactorAuth).values({
            id: nanoid(),
            userId: id,
            secret: data.secret,
            backupCodes: data.backupCodes,
            verified: true,
            failedVerificationCount: 0,
            lockedUntil: null,
          });
        }

        const [row] = await tx
          .update(users)
          .set({ twoFactorEnabled: data.enabled, updatedAt: new Date() })
          .where(eq(users.id, id))
          .returning();

        if (!row) throw new Error("USER_NOT_FOUND");

        return toAdminUser(row);
      });
    },

    listActivity: async ({
      userId,
      page,
      take,
    }: ActivityListParams): Promise<ActivityListResult> => {
      const conditions: SQL[] = [];
      if (userId) {
        conditions.push(eq(activityLogs.userId, userId));
      }

      const rows = await db
        .select()
        .from(activityLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
        .limit(take + 1)
        .offset((page - 1) * take);

      const hasMore = rows.length > take;
      const items = (hasMore ? rows.slice(0, take) : rows).map(toActivity);

      return {
        items,
        nextPage: hasMore ? page + 1 : null,
      };
    },

    createActivity: async (data: ActivityLogInput): Promise<void> => {
      await db.insert(activityLogs).values({
        userId: data.userId ?? null,
        actorName: data.actorName?.trim() || null,
        actorEmail: data.actorEmail?.trim() || null,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId ?? null,
        description: data.description,
        metadata: data.metadata ?? null,
      });
    },
  });
};
