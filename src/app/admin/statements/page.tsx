import { StatementsPage } from "@/features/statements/ui/statements-page";
import { orpcServer } from "@/lib/orpc/server";
import { getQueryClient, HydrateClient, prefetch } from "@/lib/query/hydration";

export default async function StatementsRoute() {
  const queryClient = getQueryClient();

  await prefetch(
    orpcServer.statements.get.queryOptions({ input: { period: "month" } }),
  );

  return (
    <HydrateClient client={queryClient}>
      <StatementsPage />
    </HydrateClient>
  );
}
