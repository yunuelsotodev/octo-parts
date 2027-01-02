import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/infrastructure/auth/auth";
import { enforceOAuthTwoFactor } from "@/infrastructure/auth/oauth-two-factor";

const handlers = toNextJsHandler(auth);

const isOAuthCallback = (request: Request): boolean => {
  try {
    const { pathname } = new URL(request.url);
    return /^\/api\/auth\/callback\/[^/]+$/.test(pathname);
  } catch {
    return false;
  }
};

const withOAuthTwoFactor =
  (handler: (request: Request) => Promise<Response>) =>
  async (request: Request): Promise<Response> => {
    const response = await handler(request);

    if (!isOAuthCallback(request) || !response.headers.get("location")) {
      return response;
    }

    try {
      return await enforceOAuthTwoFactor(response, request);
    } catch (error) {
      console.error(
        "No se pudo aplicar doble factor al inicio de sesión OAuth",
        error,
      );
      return NextResponse.redirect(
        new URL("/login?error=two_factor_setup_failed", request.url),
      );
    }
  };

export const GET = withOAuthTwoFactor(handlers.GET);
export const POST = withOAuthTwoFactor(handlers.POST);
