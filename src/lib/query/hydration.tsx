import { cache } from "react";
import {
  dehydrate,
  HydrationBoundary,
  type QueryClient,
} from "@tanstack/react-query";
import { createQueryClient } from "./client";

export const getQueryClient = cache(createQueryClient);

type PrefetchQueryOptions = {
  queryKey: readonly unknown[];
};

export async function prefetch<T extends PrefetchQueryOptions>(
  queryOptions: T,
): Promise<void> {
  const queryClient = getQueryClient();

  if (
    queryOptions.queryKey[1] &&
    (queryOptions.queryKey[1] as { type?: string }).type === "infinite"
  ) {
    await queryClient.prefetchInfiniteQuery(queryOptions as never);
  } else {
    await queryClient.prefetchQuery(queryOptions as never);
  }
}

export function HydrateClient({
  children,
  client,
}: Readonly<{
  children: React.ReactNode;
  client: QueryClient;
}>) {
  return (
    <HydrationBoundary state={dehydrate(client)}>{children}</HydrationBoundary>
  );
}
