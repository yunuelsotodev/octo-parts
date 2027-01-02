import { redirect } from "next/navigation";
import { AccountPage } from "@/features/users/ui/account-page";
import { getSessionUser } from "@/infrastructure/auth/get-session-user";

export default async function AccountRoute() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/");
  }

  return <AccountPage />;
}
