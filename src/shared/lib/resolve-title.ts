import type { Menu } from "@/shared/types/menu";

export const resolveTitle = (
  pathname: string,
  allMenu: readonly Menu[],
): Menu | null => {
  const exact = allMenu.find((menu) => menu.url === pathname);
  if (exact) return exact;

  const prefixMatches = allMenu
    .filter(
      (menu) =>
        menu.url !== "/admin/" && pathname.startsWith(`${menu.url}/`),
    )
    .sort((a, b) => b.url.length - a.url.length);

  return prefixMatches[0] ?? null;
};
