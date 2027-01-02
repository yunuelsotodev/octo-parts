"use client";

import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc/client";

export function CartCountBadge() {
  const { data } = useQuery({
    ...orpc.cart.list.queryOptions(),
    staleTime: 0,
    refetchOnMount: "always",
  });

  const count =
    data?.items.filter((cart) => cart.status === "no_vendido").length ?? 0;

  if (count === 0) return null;

  return (
    <span
      aria-label={`${count} carritos`}
      className="pointer-events-none absolute -left-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold leading-none text-white ring-2 ring-background"
    >
      {count}
    </span>
  );
}
