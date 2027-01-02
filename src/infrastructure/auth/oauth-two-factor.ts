import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { generateRandomString, makeSignature } from "better-auth/crypto";
import { auth } from "./auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import { users } from "@/infrastructure/persistence/drizzle/schema";

const TWO_FACTOR_COOKIE = "two_factor";
const TWO_FACTOR_MAX_AGE = 600;

const getSetCookies = (headers: Headers): string[] => {
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }

  const header = headers.get("set-cookie");
  return header ? header.split(/,(?=[^;,]+=)/).filter(Boolean) : [];
};

/**
 * Enforces 2FA after an OAuth callback succeeded. If the authenticated user
 * has 2FA enabled, the freshly created session is discarded and a two-factor
 * challenge (verification record + signed cookie) is created instead, using
 * the same format expected by the Better Auth two-factor plugin.
 */
export const enforceOAuthTwoFactor = async (
  response: Response,
  request: Request,
): Promise<Response> => {
  if (!response.headers.get("location")) return response;

  const setCookies = getSetCookies(response.headers);
  const cookieHeader = setCookies
    .map((cookie) => cookie.split(";")[0])
    .filter(Boolean)
    .join("; ");

  if (!cookieHeader) return response;

  const session = await auth.api.getSession({
    headers: new Headers({ cookie: cookieHeader }),
  });

  if (!session) return response;

  const [user] = await db
    .select({ twoFactorEnabled: users.twoFactorEnabled })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  if (!user?.twoFactorEnabled) return response;

  const context = await auth.$context;
  const identifier = `2fa-${generateRandomString(20)}`;
  const expiresAt = new Date(Date.now() + TWO_FACTOR_MAX_AGE * 1000);

  const challengeCreated =
    await context.internalAdapter.createVerificationValue({
      value: session.user.id,
      identifier,
      expiresAt,
    });

  if (!challengeCreated) {
    throw new Error("TWO_FACTOR_CHALLENGE_FAILED");
  }

  await context.internalAdapter.createVerificationValue({
    value: "0",
    identifier: `2fa-attempts-${identifier}`,
    expiresAt,
  });

  await context.internalAdapter.deleteSession(session.session.token);

  const signature = await makeSignature(identifier, context.secret);
  const twoFactorCookie = context.createAuthCookie(TWO_FACTOR_COOKIE, {
    maxAge: TWO_FACTOR_MAX_AGE,
  });

  const nextResponse = NextResponse.redirect(
    new URL("/login?two_factor=1", request.url),
  );

  const sessionCookieNames = new Set([
    context.authCookies.sessionToken.name,
    context.authCookies.sessionData.name,
  ]);

  for (const rawCookie of setCookies) {
    const name = rawCookie.split("=")[0]?.trim();
    if (name && !sessionCookieNames.has(name)) {
      nextResponse.headers.append("set-cookie", rawCookie);
    }
  }

  const cookieAttributes = twoFactorCookie.attributes;
  const sameSite =
    cookieAttributes.sameSite === "strict"
      ? "strict"
      : cookieAttributes.sameSite === "none"
        ? "none"
        : "lax";

  nextResponse.cookies.set({
    name: twoFactorCookie.name,
    value: `${identifier}.${signature}`,
    maxAge: TWO_FACTOR_MAX_AGE,
    ...(cookieAttributes.domain ? { domain: cookieAttributes.domain } : {}),
    path: cookieAttributes.path ?? "/",
    httpOnly: cookieAttributes.httpOnly ?? true,
    secure: cookieAttributes.secure ?? false,
    sameSite,
  });

  return nextResponse;
};
