import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, twoFactor } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "@/infrastructure/persistence/drizzle/client";
import {
  accounts,
  activityLogs,
  sessions,
  twoFactorAuth,
  users,
  verifications,
} from "@/infrastructure/persistence/drizzle/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
      twoFactor: twoFactorAuth,
    },
  }),
  baseURL: {
    allowedHosts: [
      "localhost:3000",
      "127.0.0.1:3000",
      "octo-parts.yunuel.dev",
      "*.trycloudflare.com",
    ],
    fallback: process.env.BETTER_AUTH_URL!,
    protocol: "auto",
  },
  advanced: {
    trustedProxyHeaders: true,
  },
  secret: process.env.BETTER_AUTH_SECRET!,
  trustedOrigins: [
    "http://localhost:3000",
    "https://octo-parts.yunuel.dev",
    "https://*.trycloudflare.com",
    ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
  ],
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "user" },
      isSuperAdmin: { type: "boolean", defaultValue: false, input: false },
      phoneNumber: { type: "string", required: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            role: "admin",
            isSuperAdmin: false,
            banned: true,
            banReason: "pending_approval",
            banExpires: null,
          },
        }),
        after: async (user) => {
          try {
            await db.insert(activityLogs).values({
              userId: user.id,
              actorName: user.name ?? null,
              actorEmail: user.email ?? null,
              action: "account.request",
              entityType: "user",
              entityId: user.id,
              description: "Solicitó una cuenta",
            });
          } catch (error) {
            console.error("No se pudo registrar la solicitud de cuenta", error);
          }
        },
      },
    },
    session: {
      create: {
        after: async (session) => {
          try {
            const [actor] = await db
              .select({
                name: users.name,
                email: users.email,
                twoFactorEnabled: users.twoFactorEnabled,
              })
              .from(users)
              .where(eq(users.id, session.userId))
              .limit(1);

            // En cuentas con 2FA el inicio de sesión se registra al verificar el código.
            if (actor?.twoFactorEnabled) return;

            await db.insert(activityLogs).values({
              userId: session.userId,
              actorName: actor?.name ?? null,
              actorEmail: actor?.email ?? null,
              action: "auth.login",
              entityType: "session",
              entityId: session.id,
              description: "Inició sesión",
            });
          } catch (error) {
            console.error("No se pudo registrar la actividad de inicio de sesión", error);
          }
        },
      },
    },
  },
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
      bannedUserMessage: (user) => {
        const reason = (user as { banReason?: string | null }).banReason;

        if (reason === "pending_approval") {
          return "Tu solicitud de cuenta está pendiente de aprobación.";
        }

        if (reason === "access_revoked") {
          return "Tu acceso ha sido revocado por un administrador.";
        }

        return "Tu cuenta está bloqueada.";
      },
    }),
    twoFactor({
      issuer: "Octo Parts",
    }),
  ],
  socialProviders: {
    facebook: {
      clientId: process.env.FACEBOOK_CLIENT_ID as string,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET as string,
    },
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google", "facebook"],
      allowDifferentEmails: false,
      requireLocalEmailVerified: false,
    },
  },
});
