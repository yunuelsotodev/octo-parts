import { CatalogsPage } from "@/features/catalog/ui/catalogs-page";
import { orpcServer } from "@/lib/orpc/server";
import {
  getQueryClient,
  HydrateClient,
  prefetch,
} from "@/lib/query/hydration";

export default async function CatalogsRoute() {
  await Promise.all([
    prefetch(orpcServer.catalog.brands.queryOptions()),
    prefetch(orpcServer.catalog.models.queryOptions()),
    prefetch(orpcServer.purchases.establishments.queryOptions()),
  ]);

  return (
    <HydrateClient client={getQueryClient()}>
      <CatalogsPage />
    </HydrateClient>
  );
}
