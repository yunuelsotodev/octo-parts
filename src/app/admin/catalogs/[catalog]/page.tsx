import { notFound } from "next/navigation";
import { BrandsCatalog } from "@/features/catalog/ui/brands-catalog";
import { ModelsCatalog } from "@/features/catalog/ui/models-catalog";
import { PlacesCatalog } from "@/features/catalog/ui/places-catalog";
import { orpcServer } from "@/lib/orpc/server";
import {
  getQueryClient,
  HydrateClient,
  prefetch,
} from "@/lib/query/hydration";

const catalogs = ["brands", "models", "places"] as const;

type CatalogKey = (typeof catalogs)[number];

const isCatalogKey = (value: string): value is CatalogKey =>
  catalogs.includes(value as CatalogKey);

export default async function CatalogDetailRoute({
  params,
}: Readonly<{
  params: Promise<{ catalog: string }>;
}>) {
  const { catalog } = await params;

  if (!isCatalogKey(catalog)) {
    notFound();
  }

  await Promise.all([
    prefetch(orpcServer.catalog.brands.queryOptions()),
    prefetch(orpcServer.catalog.models.queryOptions()),
    prefetch(orpcServer.purchases.establishments.queryOptions()),
  ]);

  return (
    <HydrateClient client={getQueryClient()}>
      {catalog === "brands" ? (
        <BrandsCatalog />
      ) : catalog === "models" ? (
        <ModelsCatalog />
      ) : (
        <PlacesCatalog />
      )}
    </HydrateClient>
  );
}
