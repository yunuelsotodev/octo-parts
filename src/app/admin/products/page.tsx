import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/get-session-user";
import { ProductsPage } from "@/features/products/ui/products-page";
import { orpcServer } from "@/lib/orpc/server";
import { getQueryClient, HydrateClient, prefetch } from "@/lib/query/hydration";
import { parseProductFilters } from "@/shared/lib/product-filters";
import { Spinner } from "@/shared/ui/spinner";

export default async function ProductsRoute({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/");
  }

  const filters = parseProductFilters(await searchParams);
  const queryClient = getQueryClient();

  await Promise.all([
    prefetch(
      orpcServer.products.list.infiniteOptions({
        input: (page) => ({ filters, page, take: 10 }),
        initialPageParam: 1,
        getNextPageParam: (lastPage) => lastPage.nextPage ?? undefined,
      }),
    ),
    prefetch(orpcServer.catalog.brands.queryOptions()),
    prefetch(orpcServer.catalog.models.queryOptions()),
    prefetch(orpcServer.cart.list.queryOptions()),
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
        <ProductsPage filters={filters} />
      </Suspense>
    </HydrateClient>
  );
}
