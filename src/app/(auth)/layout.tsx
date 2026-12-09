import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/get-session-user";

export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser();

  if (user) {
    redirect("/admin");
  }

  return <div className="layout-auth min-h-svh">{children}</div>;
}
