import { PurchasesPage } from "@/features/purchases/ui/purchases-page";
import { orpcServer } from "@/lib/orpc/server";
import {
  getQueryClient,
  HydrateClient,
  prefetch,
} from "@/lib/query/hydration";
import { parseProductFilters } from "@/shared/lib/product-filters";

export default async function PurchaseOrdersRoute() {
  const queryClient = getQueryClient();

  await Promise.all([
    prefetch(orpcServer.purchases.list.queryOptions({ input: {} })),
    prefetch(orpcServer.purchases.establishments.queryOptions()),
    prefetch(
      orpcServer.products.list.queryOptions({
        input: { filters: parseProductFilters({}), take: 100 },
      }),
    ),
  ]);

  return (
    <HydrateClient client={queryClient}>
      <PurchasesPage />
    </HydrateClient>
  );
}
