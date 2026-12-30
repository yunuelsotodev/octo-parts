"use client";

import { useEffect, useRef, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { Filter, FilterX, Plus } from "lucide-react";
import { orpc } from "@/lib/orpc/client";
import {
  buildProductFilterParams,
  hasActiveFilters,
  parseProductFiltersFromSearchParams,
} from "@/shared/lib/product-filters";
import { getYears } from "@/shared/lib/years";
import { Button } from "@/shared/ui/button";
import { ModalAdd } from "@/shared/ui/modal-add";
import SearchInput from "@/shared/ui/search-input";
import SheetCustom from "@/shared/ui/sheet-custom";
import { Spinner } from "@/shared/ui/spinner";
import type { ProductFilters as ProductFiltersType } from "@/shared/types/product-filters";
import { ProductFilters } from "./product-filters";
import { ProductForm } from "./product-form";
import { ProductList } from "./product-list";

export function ProductsPage({ filters }: Readonly<{ filters: ProductFiltersType }>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const productsQuery = useSuspenseInfiniteQuery(
    orpc.products.list.infiniteOptions({
      input: (page) => ({ filters, page, take: 10 }),
      initialPageParam: 1,
      getNextPageParam: (lastPage) => lastPage.nextPage ?? undefined,
    }),
  );
  const brandsQuery = useSuspenseQuery(orpc.catalog.brands.queryOptions());
  const modelsQuery = useSuspenseQuery(orpc.catalog.models.queryOptions());

  const products = productsQuery.data.pages.flatMap((page) => page.items);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = productsQuery;
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchNextPage();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const years = getYears();

  const applyFilters = (patch: Partial<ProductFiltersType>) => {
    const currentFilters = parseProductFiltersFromSearchParams(
      new URLSearchParams(searchParams.toString()),
    );
    const nextFilters = { ...currentFilters, ...patch };
    const params = buildProductFilterParams(nextFilters);
    const query = params.toString();

    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  };

  const clearFilters = () => {
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  };

  const activeFilters = hasActiveFilters(filters);

  return (
    <>
      <section className="mx-2 my-2 flex shrink-0 flex-row items-center justify-between gap-2">
        <div className="flex flex-row items-center gap-1">
          <SheetCustom
            title="Filtros"
            side="top"
            button={
              <button type="button" aria-label="Abrir filtros">
                {activeFilters ? (
                  <Filter className="size-6" />
                ) : (
                  <FilterX className="size-6" />
                )}
              </button>
            }
            body={
              <ProductFilters
                years={years}
                models={modelsQuery.data}
                brands={brandsQuery.data}
                filters={filters}
                onFiltersChange={applyFilters}
                onClear={clearFilters}
              />
            }
          />
          <SearchInput
            placeholder="Buscar parte"
            searchFunction={(value) => applyFilters({ search: value })}
            value={filters.search}
            animate
          />
        </div>
        <ModalAdd
          button={
            <Button className="text-base">
              <Plus className="size-4" /> Pieza nueva
            </Button>
          }
          formBody={
            <ProductForm
              brands={brandsQuery.data}
              models={modelsQuery.data}
              years={years}
            />
          }
          title="Agregar producto"
        />
      </section>

      <section
        className={`min-h-0 flex-1 overflow-y-scroll px-2 transition-opacity ${
          isPending ? "opacity-60" : "opacity-100"
        }`}
        aria-busy={isPending}
      >
        <ProductList
          products={products}
          brands={brandsQuery.data}
          models={modelsQuery.data}
          years={years}
        />
        <div ref={loadMoreRef} className="h-1 w-full" aria-hidden="true" />
        {isFetchingNextPage ? (
          <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
            <Spinner />
            Cargando más productos...
          </div>
        ) : null}
        {!hasNextPage ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {products.length === 0
              ? "No hay productos para mostrar."
              : "Ya no hay más productos."}
          </p>
        ) : null}
        <br />
        <br />
        <br />
      </section>
    </>
  );
}
