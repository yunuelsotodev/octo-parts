import type { LucideIcon } from "lucide-react";

export type Menu = Readonly<{
  icon: LucideIcon;
  url: string;
  name: string;
  position?: number;
}>;
