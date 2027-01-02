"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ReceiptText,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { orpc } from "@/lib/orpc/client";
import { formatCurrency } from "@/shared/lib/format-currency";
import { Button } from "@/shared/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/ui/empty";
import { Spinner } from "@/shared/ui/spinner";
import type { StatementPeriod } from "../domain/statement.type";

const periodOptions: readonly Readonly<{
  value: StatementPeriod;
  label: string;
}>[] = [
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
  { value: "year", label: "Año" },
];

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "short",
  timeStyle: "short",
});

const formatDate = (value: Date | null): string => {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Sin fecha"
    : dateTimeFormatter.format(date);
};

const formatRangeDate = (value: Date): string => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
};

const toggleButtonClass = (
  active: boolean,
  activeColorClass = "border-primary bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus-visible:border-primary",
): string =>
  active
    ? `border shadow-xs focus-visible:ring-0 ${activeColorClass}`
    : "border border-border bg-transparent text-primary shadow-xs hover:bg-transparent focus-visible:border-border focus-visible:ring-0";

export function StatementsPage() {
  const [period, setPeriod] = useState<StatementPeriod>("month");
  const [activeTab, setActiveTab] = useState<"sales" | "purchases">("sales");

  const statementQuery = useQuery({
    ...orpc.statements.get.queryOptions({ input: { period } }),
    placeholderData: keepPreviousData,
  });

  const summary = statementQuery.data;

  if (!summary) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }

  const rangeEnd = new Date(summary.end.getTime() - 1);
  const isFetching = statementQuery.isFetching;
  const isPositiveBalance = summary.balance >= 0;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <section className="mx-2 my-2 flex shrink-0 flex-col gap-2">
        <div className="flex flex-wrap justify-center gap-2">
          {periodOptions.map((option) => {
            const isActive = period === option.value;

            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant="ghost"
                aria-pressed={isActive}
                onClick={() => setPeriod(option.value)}
                className={toggleButtonClass(isActive)}
              >
                {option.label}
              </Button>
            );
          })}
          {isFetching ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Spinner /> Actualizando
            </span>
          ) : null}
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {formatRangeDate(summary.start)} – {formatRangeDate(rangeEnd)} ·{" "}
          {summary.sales.length}{" "}
          {summary.sales.length === 1 ? "venta" : "ventas"} ·{" "}
          {summary.purchases.length}{" "}
          {summary.purchases.length === 1 ? "compra" : "compras"}
        </p>
      </section>

      <section
        className={`flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-2 pb-6 transition-opacity ${
          isFetching ? "opacity-60" : "opacity-100"
        }`}
        aria-busy={isFetching}
      >
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-border bg-card p-3 shadow-xs">
            <p className="flex items-center gap-1 text-[11px] font-medium uppercase text-muted-foreground">
              <ShoppingCart className="size-3.5 text-success" />
              Total vendido
            </p>
            <p className="mt-1 text-xl font-bold text-success">
              {formatCurrency(summary.totalSales)}
            </p>
            <p className="text-xs text-muted-foreground">
              {summary.sales.length}{" "}
              {summary.sales.length === 1 ? "carrito" : "carritos"}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-3 shadow-xs">
            <p className="flex items-center gap-1 text-[11px] font-medium uppercase text-muted-foreground">
              <ReceiptText className="size-3.5 text-destructive" />
              Total compras
            </p>
            <p className="mt-1 text-xl font-bold text-destructive">
              {formatCurrency(summary.totalPurchases)}
            </p>
            <p className="text-xs text-muted-foreground">
              {summary.purchases.length}{" "}
              {summary.purchases.length === 1 ? "compra" : "compras"}
            </p>
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 ${
            isPositiveBalance
              ? "border-success/30 bg-success/10"
              : "border-destructive/30 bg-destructive/10"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Balance total
              </p>
              <p className="text-[11px] text-muted-foreground">
                Ventas − Compras
              </p>
            </div>
            <span
              className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${
                isPositiveBalance
                  ? "bg-success/15 text-success"
                  : "bg-destructive/15 text-destructive"
              }`}
            >
              {isPositiveBalance ? (
                <TrendingUp className="size-3.5" />
              ) : (
                <TrendingDown className="size-3.5" />
              )}
              {isPositiveBalance ? "Ganancia" : "Pérdida"}
            </span>
          </div>
          <p
            className={`mt-2 text-3xl font-bold ${
              isPositiveBalance ? "text-success" : "text-destructive"
            }`}
          >
            {formatCurrency(summary.balance)}
          </p>
        </div>

        <div className="sticky top-0 z-20 -mx-2 bg-background px-2 py-2">
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-pressed={activeTab === "sales"}
              onClick={() => setActiveTab("sales")}
              className={toggleButtonClass(
                activeTab === "sales",
                "border-success bg-success text-white hover:bg-success hover:text-white focus-visible:border-success",
              )}
            >
              Ventas
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-pressed={activeTab === "purchases"}
              onClick={() => setActiveTab("purchases")}
              className={toggleButtonClass(
                activeTab === "purchases",
                "border-destructive bg-destructive text-white hover:bg-destructive hover:text-white focus-visible:border-destructive",
              )}
            >
              Compras
            </Button>
          </div>
        </div>

        {activeTab === "sales" ? (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Ventas por carrito</h2>
            <span className="text-xs text-muted-foreground">
              {summary.sales.length}{" "}
              {summary.sales.length === 1 ? "carrito" : "carritos"}
            </span>
          </div>

          {summary.sales.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No hay ventas en este periodo</EmptyTitle>
                <EmptyDescription>
                  Cuando se venda un carrito aparecerá aquí con su desglose de
                  productos.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            summary.sales.map((sale) => {
              const productCount = sale.items.reduce(
                (total, item) => total + item.amount,
                0,
              );

              return (
                <article
                  key={sale.id}
                  className="rounded-2xl border border-border bg-card p-3 shadow-xs"
                >
                  <header className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-semibold">
                        {sale.name?.trim() || "Sin nombre"}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(sale.soldAt)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[11px] font-medium uppercase text-muted-foreground">
                        Total
                      </p>
                      <p className="text-lg font-semibold text-success">
                        {formatCurrency(sale.total)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {productCount}{" "}
                        {productCount === 1 ? "producto" : "productos"}
                      </p>
                    </div>
                  </header>

                  {sale.items.length > 0 ? (
                    <div className="mt-3 border-t border-border pt-2">
                      <p className="mb-1 text-xs font-medium text-muted-foreground">
                        Desglose por producto
                      </p>
                      <ul className="flex flex-col gap-2">
                        {sale.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {item.productName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {item.amount} × {formatCurrency(item.price)}
                              </p>
                            </div>
                            <span className="shrink-0 text-sm font-medium">
                              {formatCurrency(item.subtotal)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="mt-3 border-t border-border pt-2 text-xs text-muted-foreground">
                      Sin productos registrados en este carrito.
                    </p>
                  )}
                </article>
              );
            })
          )}
          </section>
        ) : (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Compras realizadas</h2>
            <span className="text-xs text-muted-foreground">
              {summary.purchases.length}{" "}
              {summary.purchases.length === 1 ? "compra" : "compras"}
            </span>
          </div>

          {summary.purchases.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No hay compras en este periodo</EmptyTitle>
                <EmptyDescription>
                  Las compras registradas durante este periodo aparecerán aquí.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            summary.purchases.map((purchase) => (
              <article
                key={purchase.id}
                className="flex items-start justify-between gap-2 rounded-2xl border border-border bg-card p-3 shadow-xs"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold">
                    {purchase.description}
                  </h3>
                  {purchase.productName &&
                  purchase.productName !== purchase.description ? (
                    <p className="truncate text-xs text-muted-foreground">
                      Producto: {purchase.productName}
                    </p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {formatDate(purchase.purchasedAt)} · {purchase.amount} ×{" "}
                    {formatCurrency(purchase.price)}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-destructive">
                  {formatCurrency(purchase.total)}
                </span>
              </article>
            ))
          )}
          </section>
        )}
      </section>
    </main>
  );
}
