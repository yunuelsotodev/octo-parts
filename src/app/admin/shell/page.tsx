import { Suspense } from "react";
import { CartSalesList } from "@/features/cart/ui/cart-sales-list";
import { getSessionUser } from "@/infrastructure/auth/get-session-user";
import { orpcServer } from "@/lib/orpc/server";
import {
  getQueryClient,
  HydrateClient,
  prefetch,
} from "@/lib/query/hydration";
import { parseProductFilters } from "@/shared/lib/product-filters";
import { Spinner } from "@/shared/ui/spinner";

export default async function ShellPage() {
  const queryClient = getQueryClient();
  const user = await getSessionUser();

  await Promise.all([
    prefetch(orpcServer.cart.list.queryOptions()),
    prefetch(
      orpcServer.products.list.queryOptions({
        input: { filters: parseProductFilters({}), take: 100 },
      }),
    ),
  ]);

  return (
    <HydrateClient client={queryClient}>
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center">
            <Spinner />
          </div>
        }
      >
        <CartSalesList defaultPhoneNumber={user?.phoneNumber ?? null} />
      </Suspense>
    </HydrateClient>
  );
}
