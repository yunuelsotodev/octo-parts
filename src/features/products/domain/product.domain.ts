import { slugConverter } from "@/shared/lib/slug";

export const buildProductSlug = (name: string): string => slugConverter(name);

export const normalizeCatalogValue = (value: string): string | null => {
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
};
