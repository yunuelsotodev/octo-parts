import { headers } from "next/headers";
import { auth } from "./auth";

export type SessionUser = Readonly<{
  id: string;
  name: string;
  email: string;
  image: string | null;
  phoneNumber: string | null;
  role: "user" | "admin";
  isSuperAdmin: boolean;
}>;

export const getSessionUser = async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) return null;

  const role = (session.user as { role?: string }).role;
  const phoneNumber =
    (session.user as { phoneNumber?: string | null }).phoneNumber ?? null;
  const isSuperAdmin = Boolean(
    (session.user as { isSuperAdmin?: boolean }).isSuperAdmin,
  );

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image ?? null,
    phoneNumber,
    role: role === "admin" ? "admin" : "user",
    isSuperAdmin,
  };
};
