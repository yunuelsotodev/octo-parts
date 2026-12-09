import type { Menu } from "@/shared/types/menu";

export const resolveTitle = (
  pathname: string,
  allMenu: readonly Menu[],
): Menu | null => allMenu.find((menu) => menu.url === pathname) ?? null;
