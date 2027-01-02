import { redirect } from "next/navigation";
import { UsersAdminPage } from "@/features/users/ui/users-admin-page";
import { getSessionUser } from "@/infrastructure/auth/get-session-user";

export default async function UsersRoute() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/");
  }

  if (!user.isSuperAdmin) {
    redirect("/admin/account");
  }

  return <UsersAdminPage currentUserId={user.id} />;
}
