import {
  BookOpen,
  Globe,
  Landmark,
  Package,
  ReceiptText,
  ShoppingCart,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Menu } from "@/shared/types/menu";

export const menu: Menu[] = [
  {
    url: "/admin/products",
    name: "Productos",
    icon: Package,
    position: 1,
  },
  {
    url: "/admin/shell",
    name: "Ventas",
    icon: ShoppingCart,
    position: 48,
  },
  {
    url: "/admin/purchase-orders",
    name: "Registro de compra",
    icon: ReceiptText,
    position: 96,
  },
  {
    url: "/admin/statements",
    name: "Estados de cuenta",
    icon: Landmark,
    position: 144,
  },
  {
    url: "/admin/catalogs",
    name: "Catalogos",
    icon: BookOpen,
    position: 192,
  },
];

export const adminMenu: Menu[] = [
  {
    url: "/admin/users",
    name: "Usuarios",
    icon: Users,
  },
  {
    url: "/admin/account",
    name: "Mi cuenta",
    icon: UserCog,
  },
  {
    url: "/admin/",
    name: "Administrar web",
    icon: Globe,
  },
];

export type MenuIcon = LucideIcon;
