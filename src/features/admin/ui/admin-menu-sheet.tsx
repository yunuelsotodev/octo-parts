"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, type LucideIcon } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Menubar, MenubarMenu } from "@/shared/ui/menubar";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";
import { resolveTitle } from "@/shared/lib/resolve-title";
import { adminMenu, menu } from "@/features/admin/config/menu";
import { CartCountBadge } from "@/features/cart/ui/cart-count-badge";
import { authClient } from "@/infrastructure/auth/auth-client";

type MenuLink = Readonly<{
  url: string;
  name: string;
  icon: LucideIcon;
}>;

function MenuItems({
  items,
  activeName,
  onNavigate,
}: Readonly<{
  items: readonly MenuLink[];
  activeName?: string;
  onNavigate: () => void;
}>) {
  return (
    <div className="grid gap-1 text-lg">
      {items.map(({ url, name, icon: Icon }) => (
        <Link
          key={url}
          href={url}
          onClick={onNavigate}
          className={`z-10 m-2 flex flex-row items-center gap-2 transition-all duration-75 ${
            name === activeName ? "scale-[1.05]" : ""
          }`}
        >
          <Icon className="size-5" />
          <span>{name}</span>
        </Link>
      ))}
    </div>
  );
}

export function AdminMenuSheet({
  isAdmin,
  isSuperAdmin = false,
}: Readonly<{ isAdmin: boolean; isSuperAdmin?: boolean }>) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const visibleAdminMenu = adminMenu.filter(
    (item) => item.url !== "/admin/users" || isSuperAdmin,
  );
  const allMenu = [...menu, ...visibleAdminMenu];
  const menuState = resolveTitle(pathname, allMenu);
  const activePosition = menuState?.position;

  const signOut = async () => {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Menubar className="z-40 h-12 w-full shrink-0 justify-between rounded-none bg-background">
        <MenubarMenu>
          <SheetTrigger
            render={
              <button
                type="button"
                aria-label="Abrir menu"
                className="cursor-pointer"
              >
                <Menu className="size-7" />
              </button>
            }
          />
        </MenubarMenu>
        <MenubarMenu>
          <span className="text-lg">{menuState?.name ?? ""}</span>
          <Link href="/admin/shell" className="relative inline-flex">
            <Image
              src="/favicon.ico"
              alt="logo de rueda"
              width={30}
              height={30}
            />
            <CartCountBadge />
          </Link>
        </MenubarMenu>
      </Menubar>

      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle className="text-xl">Menu</SheetTitle>
        </SheetHeader>

        <div className="relative grid flex-1 auto-rows-min gap-6 px-4">
          {activePosition != null ? (
            <div
              className="booble_animate"
              style={{
                transform: `translateY(${activePosition}px)`,
                transition: "transform 450ms cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            />
          ) : null}

          <MenuItems
            items={menu}
            activeName={menuState?.name}
            onNavigate={() => setOpen(false)}
          />

          {isAdmin ? (
            <>
              <span className="h-px w-full bg-gray-300" />
              <MenuItems
                items={visibleAdminMenu}
                activeName={menuState?.name}
                onNavigate={() => setOpen(false)}
              />
            </>
          ) : null}
        </div>

        <SheetFooter>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={signOut}
          >
            <LogOut /> Cerrar sesion
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
