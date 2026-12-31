"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { MapPin, Plus, ReceiptText, X } from "lucide-react";
import { orpc } from "@/lib/orpc/client";
import { formatCurrency } from "@/shared/lib/format-currency";
import {
  formatDateKeyLong,
} from "@/shared/lib/date-only";
import { parseProductFilters } from "@/shared/lib/product-filters";
import { Button } from "@/shared/ui/button";
import { CustomSelect } from "@/shared/ui/custom-select";
import { EasyDatePicker } from "@/shared/ui/easy-date-picker";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/ui/empty";
import { ModalAdd } from "@/shared/ui/modal-add";
import { Spinner } from "@/shared/ui/spinner";
import type { PurchaseType } from "../domain/purchase.type";
import { PurchaseForm } from "./purchase-form";

type TypeFilter = "all" | PurchaseType;

const typeFilters: ReadonlyArray<Readonly<{ value: TypeFilter; label: string }>> = [
  { value: "all", label: "Todos" },
  { value: "producto", label: "Productos" },
  { value: "gasto", label: "Gastos" },
];

export function PurchasesPage() {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [placeFilter, setPlaceFilter] = useState("all");

  const filterInput = {
    ...(typeFilter !== "all" ? { type: typeFilter } : {}),
    ...(fromDate ? { from: fromDate } : {}),
    ...(toDate ? { to: toDate } : {}),
    ...(placeFilter !== "all" ? { placeId: placeFilter } : {}),
  };

  const purchasesQuery = useQuery({
    ...orpc.purchases.list.queryOptions({ input: filterInput }),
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

  const purchases = purchasesQuery.data?.items ?? [];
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
    typeFilter !== "all" ||
    fromDate !== "" ||
    toDate !== "" ||
    placeFilter !== "all";

  const clearFilters = () => {
    setTypeFilter("all");
    setFromDate("");
    setToDate("");
    setPlaceFilter("all");
  };

  const totalShown = purchases.reduce(
    (sum, purchase) => sum + purchase.total,
    0,
  );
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

  const isFetching = purchasesQuery.isFetching;

  return (
    <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-2 pb-6">
      <section className="mx-0 mt-2 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-lg font-semibold">
              <ReceiptText className="size-5" />
              Registros de compra
            </h1>
            <p className="text-xs text-muted-foreground">
              {purchases.length}{" "}
              {purchases.length === 1 ? "registro" : "registros"} ·{" "}
              {formatCurrency(totalShown)}
            </p>
          </div>

          <ModalAdd
            button={
              <Button type="button" className="text-base">
                <Plus />
                Nuevo registro
              </Button>
            }
            title="Nuevo registro de compra"
            formBody={
              <PurchaseForm products={products} establishments={establishments} />
            }
          />
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-xs">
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
            <EasyDatePicker
              value={fromDate}
              onChange={setFromDate}
              placeholder="Fecha inicial (opcional)"
              allowClear
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Hasta
            </span>
            <EasyDatePicker
              value={toDate}
              onChange={setToDate}
              placeholder="Fecha final (opcional)"
              allowClear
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              {isFetching ? (
                <>
                  <Spinner /> Actualizando...
                </>
              ) : null}
            </span>
            {hasFilters ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={clearFilters}
              >
                <X />
                Limpiar filtros
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <section
        className={`flex flex-col gap-2 transition-opacity ${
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
          purchases.map((purchase) => {
            const isProduct = purchase.type === "producto";
            const title = isProduct
              ? purchase.productName ?? "Producto"
              : purchase.description ?? "Gasto";

            return (
              <article
                key={purchase.id}
                className="h-auto w-full rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300"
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
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
