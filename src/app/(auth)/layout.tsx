import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/get-session-user";

export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser();

  if (user) {
    redirect("/admin");
  }

  return (
    <div className="layout-auth h-full overflow-y-auto">
      {children}
    </div>
  );
}
