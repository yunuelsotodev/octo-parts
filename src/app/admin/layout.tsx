import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/get-session-user";
import { AdminMenuSheet } from "@/features/admin/ui/admin-menu-sheet";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/");
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <AdminMenuSheet isAdmin />
      {children}
    </div>
  );
}
