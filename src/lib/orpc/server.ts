import "server-only";

import { headers } from "next/headers";
import { createRouterClient, type RouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { router } from "./router";

type GlobalWithClient = typeof globalThis & {
  $client?: RouterClient<typeof router>;
};

const globalWithClient = globalThis as GlobalWithClient;

const serverClient = createRouterClient(router, {
  context: async () => ({ headers: await headers() }),
});

globalWithClient.$client = serverClient;

const staticClient = createRouterClient(router, {
  context: async () => ({ headers: new Headers() }),
});

export const orpcServer = createTanstackQueryUtils(serverClient);
export const orpcStatic = createTanstackQueryUtils(staticClient);
