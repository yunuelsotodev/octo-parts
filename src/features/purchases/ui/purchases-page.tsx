"use client";

import { useEffect, useRef, useState } from "react";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Filter,
  FilterX,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { formatCurrency } from "@/shared/lib/format-currency";
import { formatDateKeyLong } from "@/shared/lib/date-only";
import { parseProductFilters } from "@/shared/lib/product-filters";
import { AlertDialogDelete } from "@/shared/ui/alert-dialog-delete";
import { Button } from "@/shared/ui/button";
import { CustomSelect } from "@/shared/ui/custom-select";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/ui/empty";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { ModalAdd } from "@/shared/ui/modal-add";
import SearchInput from "@/shared/ui/search-input";
import SheetCustom from "@/shared/ui/sheet-custom";
import { Spinner } from "@/shared/ui/spinner";
import type { PurchaseRecord, PurchaseType } from "../domain/purchase.type";
import { PurchaseForm } from "./purchase-form";

type TypeFilter = "all" | PurchaseType;

const typeFilters: ReadonlyArray<Readonly<{ value: TypeFilter; label: string }>> = [
  { value: "all", label: "Todos" },
  { value: "producto", label: "Productos" },
  { value: "gasto", label: "Gastos" },
];

export function PurchasesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [placeFilter, setPlaceFilter] = useState("all");
  const [editingPurchase, setEditingPurchase] = useState<PurchaseRecord | null>(
    null,
  );

  const filterInput = {
    ...(search ? { search } : {}),
    ...(typeFilter !== "all" ? { type: typeFilter } : {}),
    ...(fromDate ? { from: fromDate } : {}),
    ...(toDate ? { to: toDate } : {}),
    ...(placeFilter !== "all" ? { placeId: placeFilter } : {}),
  };

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const purchasesQuery = useInfiniteQuery({
    ...orpc.purchases.list.infiniteOptions({
      input: (page) => ({ ...filterInput, page, take: 10 }),
      initialPageParam: 1,
      getNextPageParam: (lastPage) => lastPage.nextPage ?? undefined,
    }),
    placeholderData: keepPreviousData,
  });
  const establishmentsQuery = useQuery(
    orpc.purchases.establishments.queryOptions(),
  );
  const productsQuery = useQuery(
    orpc.products.list.queryOptions({
      input: { filters: parseProductFilters({}), take: 100 },
    }),
  );
  const deletePurchaseMutation = useMutation(
    orpc.purchases.delete.mutationOptions({
      onSuccess: () => {
        toast.success("Registro eliminado.", {
          position: "top-center",
          richColors: true,
        });
        queryClient.invalidateQueries();
      },
      onError: (error) =>
        toast.error(error.message, {
          position: "top-center",
          richColors: true,
        }),
    }),
  );

  const purchases =
    purchasesQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = purchasesQuery;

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
  const establishments = establishmentsQuery.data ?? [];
  const products = productsQuery.data?.items ?? [];

  const placeOptions = [
    { value: "all", label: "Todos los lugares" },
    ...establishments.map((place) => ({
      value: place.id,
      label: place.address ? `${place.name} - ${place.address}` : place.name,
    })),
  ];

  const hasFilters =
    search !== "" ||
    typeFilter !== "all" ||
    fromDate !== "" ||
    toDate !== "" ||
    placeFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setFromDate("");
    setToDate("");
    setPlaceFilter("all");
  };

  const summary = purchasesQuery.data?.pages[0]?.summary;
  const overallCount = summary?.overallCount ?? 0;
  const overallTotal = summary?.overallTotal ?? 0;
  const filteredCount = summary?.filteredCount ?? 0;
  const filteredTotal = summary?.filteredTotal ?? 0;
  const isInitialLoading =
    !purchasesQuery.data ||
    !establishmentsQuery.data ||
    !productsQuery.data;

  if (isInitialLoading) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }

  const isFetching = purchasesQuery.isFetching && !isFetchingNextPage;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <section className="mx-2 my-2 flex shrink-0 flex-row items-center justify-between gap-2">
        <div className="flex flex-row items-center gap-1">
          <SheetCustom
            title="Filtros"
            side="top"
            button={
              <button type="button" aria-label="Abrir filtros">
                {hasFilters ? (
                  <Filter className="size-6" />
                ) : (
                  <FilterX className="size-6" />
                )}
              </button>
            }
            body={
              <div className="mb-5 flex flex-col gap-4 px-2">
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Tipo
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {typeFilters.map((option) => (
                      <Button
                        key={option.value}
                        type="button"
                        size="sm"
                        variant={
                          typeFilter === option.value ? "default" : "outline"
                        }
                        aria-pressed={typeFilter === option.value}
                        onClick={() => setTypeFilter(option.value)}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Desde
                  </span>
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(event) => setFromDate(event.target.value)}
                    aria-label="Fecha inicial"
                    className="h-11 text-base"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Hasta
                  </span>
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(event) => setToDate(event.target.value)}
                    aria-label="Fecha final"
                    className="h-11 text-base"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Lugar / establecimiento
                  </span>
                  <CustomSelect
                    options={placeOptions}
                    title="Lugares"
                    value={placeFilter}
                    onChange={setPlaceFilter}
                  />
                </div>

                <SearchInput
                  placeholder="Buscar registro o producto"
                  searchFunction={(value) => setSearch(value.trim())}
                  value={search}
                  animate={false}
                />

                <Field>
                  <Button type="button" onClick={clearFilters}>
                    <FilterX className="size-5" />
                    Eliminar filtros
                  </Button>
                </Field>
              </div>
            }
          />
          <SearchInput
            placeholder="Buscar registro o producto"
            searchFunction={(value) => setSearch(value.trim())}
            value={search}
            animate
          />
        </div>

        <ModalAdd
          hideFooter
          button={
            <Button type="button" className="text-base">
              <Plus />
              Nuevo registro
            </Button>
          }
          title="Nuevo registro de compra"
          formBody={
            <PurchaseForm
              products={products}
              establishments={establishments}
            />
          }
        />
      </section>

      <p className="mx-3 mb-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <span>
          {hasFilters
            ? `${filteredCount} de ${overallCount} registros · Filtrado: ${formatCurrency(filteredTotal)} · Total: ${formatCurrency(overallTotal)}`
            : `${overallCount} ${overallCount === 1 ? "registro" : "registros"} · Total: ${formatCurrency(overallTotal)}`}
        </span>
        {isFetching ? (
          <>
            <Spinner /> Actualizando...
          </>
        ) : null}
      </p>

      <section
        className={`flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-6 transition-opacity ${
          isFetching ? "opacity-60" : "opacity-100"
        }`}
        aria-busy={isFetching}
      >
        {purchases.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {hasFilters
                  ? "Sin resultados"
                  : "No hay registros de compra"}
              </EmptyTitle>
              <EmptyDescription>
                {hasFilters
                  ? "No se encontraron registros con esos filtros."
                  : "Agrega tu primera compra o gasto con el botón Nuevo registro."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            {purchases.map((purchase) => {
              const isProduct = purchase.type === "producto";
            const title = isProduct
              ? purchase.productName ?? "Producto"
              : purchase.description ?? "Gasto";

            return (
              <article
                key={purchase.id}
                className="h-auto w-full rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300"
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Abrir registro: ${title}`}
                  onClick={() => setEditingPurchase(purchase)}
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setEditingPurchase(purchase);
                    }
                  }}
                  className="cursor-pointer rounded-xl outline-none transition-colors hover:bg-muted/30 active:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <header className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isProduct
                            ? "bg-success/10 text-success"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {isProduct ? "Producto" : "Gasto"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDateKeyLong(purchase.purchaseDate)}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-lg font-semibold">
                      {title}
                    </h3>
                    {isProduct && purchase.description ? (
                      <p className="text-xs text-muted-foreground">
                        {purchase.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-[11px] font-medium uppercase text-muted-foreground">
                      Total
                    </p>
                    <p className="text-lg font-semibold text-destructive">
                      {formatCurrency(purchase.total)}
                    </p>
                  </div>
                </header>

                <div className="mt-2 flex flex-col gap-2 border-t border-border pt-2 text-sm">
                  {isProduct ? (
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                      <p>
                        <span className="text-muted-foreground">
                          Cantidad:{" "}
                        </span>
                        <span className="font-medium">{purchase.amount}</span>
                      </p>
                      <p>
                        <span className="text-muted-foreground">
                          Precio compra:{" "}
                        </span>
                        <span className="font-medium">
                          {formatCurrency(purchase.price)}
                        </span>
                      </p>
                      <p>
                        <span className="text-muted-foreground">
                          Precio venta:{" "}
                        </span>
                        <span className="font-medium">
                          {purchase.salePrice !== null
                            ? formatCurrency(purchase.salePrice)
                            : "-"}
                        </span>
                      </p>
                    </div>
                  ) : null}

                  {purchase.placeName ? (
                    <p className="flex items-start gap-1 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 size-3.5 shrink-0" />
                      <span>
                        {purchase.placeName}
                        {purchase.placeAddress
                          ? ` · ${purchase.placeAddress}`
                          : ""}
                      </span>
                    </p>
                  ) : null}
                </div>
                </div>

                <div className="mt-2 flex justify-end border-t border-border pt-2">
                  <AlertDialogDelete
                    id={purchase.id}
                    title="¿Eliminar registro?"
                    body={
                      isProduct
                        ? "Se eliminará el registro y se revertirán el stock, el precio y las imágenes que agregó al producto."
                        : "Se eliminará este gasto permanentemente."
                    }
                    onDelete={(id) => deletePurchaseMutation.mutate({ id })}
                    button={
                      <Button type="button" size="sm" variant="destructive">
                        <Trash2 />
                        Eliminar
                      </Button>
                    }
                  />
                </div>
              </article>
            );
            })}
            <div ref={loadMoreRef} className="h-1 w-full" aria-hidden="true" />
            {isFetchingNextPage ? (
              <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
                <Spinner />
                Cargando más registros...
              </div>
            ) : null}
            {!hasNextPage ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Ya no hay más registros.
              </p>
            ) : null}
          </>
        )}
      </section>

      {editingPurchase ? (
        <ModalAdd
          open
          onOpenChange={(open) => {
            if (!open) setEditingPurchase(null);
          }}
          hideFooter
          title="Editar registro de compra"
          formBody={
            <PurchaseForm
              key={editingPurchase.id}
              purchase={editingPurchase}
              products={products}
              establishments={establishments}
            />
          }
        />
      ) : null}
    </main>
  );
}
