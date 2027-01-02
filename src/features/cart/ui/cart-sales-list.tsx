"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  CheckCircle2,
  Filter,
  FilterX,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/infrastructure/auth/auth-client";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { formatCurrency } from "@/shared/lib/format-currency";
import { parseProductFilters } from "@/shared/lib/product-filters";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import { AlertDialogDelete } from "@/shared/ui/alert-dialog-delete";
import { Button } from "@/shared/ui/button";
import { CustomSelect } from "@/shared/ui/custom-select";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/ui/empty";
import { Field, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { ModalAdd } from "@/shared/ui/modal-add";
import SearchInput from "@/shared/ui/search-input";
import SheetCustom from "@/shared/ui/sheet-custom";
import { Spinner } from "@/shared/ui/spinner";
import type { Option } from "@/shared/types/option";
import type { CartDto } from "../application/cart.queries";
import {
  deliverSaleReceipt,
  isValidPhoneNumber,
  normalizePhoneNumber,
} from "../lib/sale-receipt";
import { CartEditForm } from "./cart-edit-form";

type SortField = "name" | "items" | "total";
type SortDirection = "desc" | "asc";
type SortState = Readonly<{ field: SortField; direction: SortDirection }> | null;
type StatusFilter = "no_vendido" | "vendido" | "all";

const sortFields: ReadonlyArray<Readonly<{ field: SortField; label: string }>> = [
  { field: "name", label: "Nombre" },
  { field: "items", label: "Cantidad de productos" },
  { field: "total", label: "Total" },
];

const statusOptions: Option[] = [
  { value: "no_vendido", label: "No vendidos" },
  { value: "vendido", label: "Vendidos" },
  { value: "all", label: "Todos" },
];

const normalizeText = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const cartDate = (cart: CartDto): number => {
  if (!cart.createdAt) return 0;
  const time = new Date(cart.createdAt).getTime();
  return Number.isNaN(time) ? 0 : time;
};

const cartProductCount = (cart: CartDto): number =>
  cart.items.reduce((total, item) => total + item.amount, 0);

const cartName = (cart: CartDto): string => cart.name ?? "Sin nombre";

const isCartItemUnavailable = (
  item: CartDto["items"][number],
): boolean => item.amount > item.productStock;

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "short",
  timeStyle: "short",
});

const formatCartDate = (cart: CartDto): string => {
  if (!cart.createdAt) return "Sin fecha";
  const date = new Date(cart.createdAt);
  return Number.isNaN(date.getTime()) ? "Sin fecha" : dateFormatter.format(date);
};

const sortCarts = (carts: readonly CartDto[], sort: SortState): CartDto[] => {
  return [...carts].sort((a, b) => {
    const recent = cartDate(b) - cartDate(a);

    if (!sort) return recent;

    const direction = sort.direction === "desc" ? -1 : 1;

    switch (sort.field) {
      case "name":
        return (
          direction *
            cartName(a).localeCompare(cartName(b), "es", {
              sensitivity: "base",
            }) || recent
        );
      case "items":
        return (
          direction * (cartProductCount(a) - cartProductCount(b)) || recent
        );
      case "total":
        return direction * (a.total - b.total) || recent;
    }
  });
};

const sortDirectionText = (sort: SortState, field: SortField): string => {
  if (!sort || sort.field !== field) return "sin ordenar";
  return sort.direction === "desc" ? "de mayor a menor" : "de menor a mayor";
};

interface SellCartDialogProps {
  cart: CartDto;
  phoneNumber: string;
  onPhoneNumberChange: (value: string) => void;
  isSelling: boolean;
  disabled: boolean;
  onConfirm: (cartId: string, phoneNumber: string) => void;
}

function SellCartDialog({
  cart,
  phoneNumber,
  onPhoneNumberChange,
  isSelling,
  disabled,
  onConfirm,
}: SellCartDialogProps) {
  const [open, setOpen] = useState(false);

  const handleConfirm = () => {
    if (phoneNumber.trim() !== "" && !isValidPhoneNumber(phoneNumber)) {
      toast.error(
        "Ingresa un número de teléfono válido (entre 8 y 15 dígitos) o déjalo vacío para elegir el contacto.",
        { position: "top-center", richColors: true },
      );
      return;
    }

    setOpen(false);
    onConfirm(cart.id, phoneNumber);
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            size="sm"
            variant="default"
            disabled={disabled}
          >
            {isSelling ? (
              <>
                <Spinner />
                Vendiendo
              </>
            ) : (
              <>
                <CheckCircle2 />
                Se vendió
              </>
            )}
          </Button>
        }
      />
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-primary/10 text-primary">
            <CheckCircle2 />
          </AlertDialogMedia>
          <AlertDialogTitle>¿Se vendió {cartName(cart)}?</AlertDialogTitle>
          <AlertDialogDescription>
            Se descontarán los productos vendidos del inventario y el carrito
            quedará registrado como vendido. Se generará una imagen con el
            desglose y el total.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <Field>
          <FieldLabel htmlFor={`sale-phone-${cart.id}`}>
            Número de teléfono para enviar la foto
          </FieldLabel>
          <Input
            id={`sale-phone-${cart.id}`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Ej. 5215512345678"
            value={phoneNumber}
            onChange={(event) => onPhoneNumberChange(event.target.value)}
            disabled={isSelling}
          />
          <p className="text-xs text-muted-foreground">
            Si lo dejas vacío, podrás elegir el contacto al compartir la imagen.
          </p>
        </Field>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSelling}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={isSelling}>
            Confirmar venta
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function CartSalesList({
  defaultPhoneNumber = null,
}: Readonly<{ defaultPhoneNumber?: string | null }>) {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery({
    ...orpc.cart.list.queryOptions(),
    refetchInterval: 5000,
  });
  const productsQuery = useSuspenseQuery(
    orpc.products.list.queryOptions({
      input: { filters: parseProductFilters({}), take: 100 },
    }),
  );
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState>(null);
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("no_vendido");
  const [editingCart, setEditingCart] = useState<CartDto | null>(null);
  const [phoneNumber, setPhoneNumber] = useState(defaultPhoneNumber ?? "");
  const phoneByCartId = useRef(new Map<string, string>());

  const deleteMutation = useMutation(
    orpc.cart.delete.mutationOptions({
      onSuccess: () => {
        toast.success("Carrito eliminado.", {
          position: "top-center",
          richColors: true,
        });
        queryClient.invalidateQueries();
      },
      onError: (error) =>
        toast.error(getErrorMessage(error), {
          position: "top-center",
          richColors: true,
        }),
    }),
  );

  const sellMutation = useMutation(
    orpc.cart.sell.mutationOptions({
      onSuccess: async (soldCart, variables) => {
        const phone = phoneByCartId.current.get(variables.id) ?? "";
        phoneByCartId.current.delete(variables.id);
        queryClient.invalidateQueries();
        toast.success("Venta registrada.", {
          position: "top-center",
          richColors: true,
        });

        const normalizedPhone = normalizePhoneNumber(phone);

        if (normalizedPhone !== "") {
          setPhoneNumber(normalizedPhone);
          try {
            await authClient.updateUser({ phoneNumber: normalizedPhone });
          } catch (error) {
            console.error("No se pudo guardar el teléfono del usuario:", error);
          }
        }

        try {
          const delivery = await deliverSaleReceipt(
            soldCart,
            normalizedPhone,
          );
          if (delivery === "whatsapp") {
            toast.success(
              `Se abrió el chat de WhatsApp del ${normalizedPhone}. La imagen del comprobante está copiada/descargada: pégala en el chat para enviarla.`,
              { position: "top-center", richColors: true },
            );
          } else if (delivery === "downloaded") {
            toast.success("Imagen de la venta descargada.", {
              position: "top-center",
              richColors: true,
            });
          } else if (delivery === "shared") {
            toast.success("Imagen de la venta compartida.", {
              position: "top-center",
              richColors: true,
            });
          }
        } catch (error) {
          console.error(error);
          toast.error(
            "La venta se registró, pero no se pudo generar la imagen.",
            {
              position: "top-center",
              richColors: true,
            },
          );
        }
      },
      onError: (error) => {
        queryClient.invalidateQueries();
        toast.error(getErrorMessage(error), {
          position: "top-center",
          richColors: true,
        });
      },
    }),
  );

  const carts = data.items;
  const products = productsQuery.data.items;

  const handleSell = (cartId: string, rawPhoneNumber: string) => {
    phoneByCartId.current.set(cartId, rawPhoneNumber);
    sellMutation.mutate({ id: cartId });
  };

  const toggleSort = (field: SortField) => {
    setSort((current) => {
      if (!current || current.field !== field) {
        return { field, direction: "desc" };
      }

      if (current.direction === "desc") {
        return { field, direction: "asc" };
      }

      return null;
    });
  };

  const visibleCarts = useMemo(
    () =>
      carts.filter(
        (cart) => statusFilter === "all" || cart.status === statusFilter,
      ),
    [carts, statusFilter],
  );

  const filteredCarts = useMemo(() => {
    const terms = normalizeText(search)
      .split(/\s+/)
      .map((term) =>
        term.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""),
      )
      .filter(Boolean);

    const productsById = new Map(
      products.map((product) => [product.id, product]),
    );

    const filtered =
      terms.length === 0
        ? visibleCarts
        : visibleCarts.filter((cart) => {
            const searchable = [normalizeText(cartName(cart))];

            for (const item of cart.items) {
              searchable.push(normalizeText(item.productName));
              const product = productsById.get(item.productId);
              if (!product) continue;

              searchable.push(
                normalizeText(product.brand ?? ""),
                normalizeText(product.model ?? ""),
                normalizeText(product.year ? String(product.year) : ""),
                normalizeText(product.code ?? ""),
                normalizeText(product.description ?? ""),
              );
            }

            return terms.every((term) =>
              searchable.some((field) => field.includes(term)),
            );
          });

    return sortCarts(filtered, sort);
  }, [visibleCarts, search, sort, products]);

  const hasActiveFilters =
    search.trim() !== "" || statusFilter !== "no_vendido" || sort !== null;

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("no_vendido");
    setSort(null);
  };

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <section className="mx-2 my-2 flex shrink-0 flex-row items-center justify-between gap-2">
        <div className="flex flex-row items-center gap-1">
          <SheetCustom
            title="Filtros"
            side="top"
            button={
              <button type="button" aria-label="Abrir filtros">
                {hasActiveFilters ? (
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
                    Estado
                  </span>
                  <CustomSelect
                    options={statusOptions}
                    title="Estado"
                    value={statusFilter}
                    onChange={(value) =>
                      setStatusFilter(value as StatusFilter)
                    }
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Ordenar por
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {sortFields.map(({ field, label }) => {
                      const isActive = sort?.field === field;
                      const direction = sort?.direction;

                      return (
                        <Button
                          key={field}
                          type="button"
                          size="sm"
                          variant={isActive ? "default" : "outline"}
                          aria-pressed={isActive}
                          aria-label={`Ordenar por ${label}, ${sortDirectionText(sort, field)}`}
                          onClick={() => toggleSort(field)}
                        >
                          {isActive ? (
                            direction === "desc" ? (
                              <ArrowDown />
                            ) : (
                              <ArrowUp />
                            )
                          ) : (
                            <ArrowDownUp />
                          )}
                          {label}
                        </Button>
                      );
                    })}
                  </div>
                </div>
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
            placeholder="Buscar carrito o producto"
            searchFunction={(value) => setSearch(value)}
            value={search}
            animate={false}
          />
        </div>
      </section>
      <p className="mx-3 mb-1 text-xs text-muted-foreground">
        {filteredCarts.length} de {visibleCarts.length} carritos
        {sort
          ? ` · ${sort.direction === "desc" ? "mayor a menor" : "menor a mayor"}`
          : " · más recientes primero"}
      </p>

      <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-6">
        {visibleCarts.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {statusFilter === "vendido"
                  ? "No hay carritos vendidos"
                  : statusFilter === "no_vendido"
                    ? "No hay carritos pendientes"
                    : "No hay carritos"}
              </EmptyTitle>
              <EmptyDescription>
                {statusFilter === "vendido"
                  ? "Cuando concretes una venta aparecerá aquí."
                  : "Agrega productos a un carrito para verlos aquí."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : filteredCarts.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Sin resultados</EmptyTitle>
              <EmptyDescription>
                No se encontraron carritos que coincidan con tu búsqueda.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          filteredCarts.map((cart) => {
            const productCount = cartProductCount(cart);
            const isDeleting =
              deleteMutation.isPending &&
              deleteMutation.variables?.id === cart.id;
            const isSelling =
              sellMutation.isPending && sellMutation.variables?.id === cart.id;
            const actionsDisabled = isDeleting || isSelling;
            const unavailableItems = cart.items.filter(isCartItemUnavailable);
            const hasUnavailableItems =
              cart.status === "no_vendido" &&
              unavailableItems.length > 0;
            const isCartEmpty = cart.items.length === 0;
            const sellDisabled =
              actionsDisabled || hasUnavailableItems || isCartEmpty;

            return (
              <article
                key={cart.id}
                className={`h-auto w-full rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300 ${
                  cart.status === "no_vendido"
                    ? "cursor-pointer transition-colors hover:bg-muted/30"
                    : ""
                }`}
                onClick={() => {
                  if (cart.status === "no_vendido" && !actionsDisabled) {
                    setEditingCart(cart);
                  }
                }}
              >
                <header className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="min-w-0 truncate text-xl font-semibold">
                        {cartName(cart)}
                      </h2>
                      {cart.status === "vendido" ? (
                        <span className="shrink-0 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
                          Vendido
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatCartDate(cart)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[11px] font-medium uppercase text-muted-foreground">
                      Total
                    </p>
                    <p className="text-lg font-semibold text-success">
                      {formatCurrency(cart.total)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {productCount}{" "}
                      {productCount === 1 ? "producto" : "productos"}
                    </p>
                  </div>
                </header>

                {hasUnavailableItems ? (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                    <p>
                      Producto ya no disponible:{" "}
                      {unavailableItems
                        .map(
                          (item) =>
                            `${item.productName} (stock actual: ${item.productStock})`,
                        )
                        .join(", ")}
                      . Elimínalo del carrito para poder registrar la venta.
                    </p>
                  </div>
                ) : null}

                {cart.items.length > 0 ? (
                  <div className="mt-3 border-t border-border pt-2">
                    <p className="mb-1 text-xs font-medium text-muted-foreground">
                      Desglose
                    </p>
                    <ul className="flex flex-col gap-2">
                      {cart.items.map((item) => {
                        const itemUnavailable =
                          cart.status === "no_vendido" &&
                          isCartItemUnavailable(item);

                        return (
                          <li
                            key={item.id}
                            className={`flex items-center gap-2 ${
                              itemUnavailable
                                ? "rounded-md bg-destructive/5 p-1"
                                : ""
                            }`}
                          >
                            {item.productImageUrl ? (
                              <Image
                                src={item.productImageUrl}
                                alt={item.productName}
                                width={44}
                                height={44}
                                className="size-11 shrink-0 rounded-md object-cover"
                              />
                            ) : null}
                            <div className="min-w-0 flex-1">
                              <p className="flex items-center gap-2 truncate text-sm font-medium">
                                <span className="truncate">
                                  {item.productName}
                                </span>
                                {itemUnavailable ? (
                                  <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive">
                                    No disponible
                                  </span>
                                ) : null}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {item.amount} × {formatCurrency(item.price)}
                                {itemUnavailable
                                  ? ` · Stock actual: ${item.productStock}`
                                  : ""}
                              </p>
                            </div>
                            <span className="shrink-0 text-sm font-medium">
                              {formatCurrency(item.amount * item.price)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : cart.status === "no_vendido" ? (
                  <p className="mt-3 rounded-md border border-dashed border-border p-2 text-xs text-muted-foreground">
                    El carrito está vacío. Agrega productos para poder venderlo.
                  </p>
                ) : null}

                <footer
                  className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2"
                  onClick={(event) => event.stopPropagation()}
                >
                  <AlertDialogDelete
                    onDelete={(id) => deleteMutation.mutate({ id })}
                    id={cart.id}
                    button={
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={actionsDisabled}
                      >
                        {isDeleting ? (
                          <>
                            <Spinner />
                            Eliminando
                          </>
                        ) : (
                          <>
                            <Trash2 />
                            Eliminar
                          </>
                        )}
                      </Button>
                    }
                    title={`¿Eliminar ${cartName(cart)}?`}
                    body={
                      cart.status === "vendido"
                        ? "Se eliminará el registro del carrito vendido. El inventario no se modificará."
                        : "Se eliminará el carrito y sus productos. Esta acción no se puede deshacer."
                    }
                  />
                  {cart.status === "no_vendido" ? (
                    <SellCartDialog
                      cart={cart}
                      phoneNumber={phoneNumber}
                      onPhoneNumberChange={setPhoneNumber}
                      isSelling={isSelling}
                      disabled={sellDisabled}
                      onConfirm={handleSell}
                    />
                  ) : null}
                </footer>
              </article>
            );
          })
        )}
      </section>

      {editingCart ? (
        <ModalAdd
          open
          onOpenChange={(open) => {
            if (!open) setEditingCart(null);
          }}
          title="Editar carrito"
          hideFooter
          formBody={
            <CartEditForm
              key={editingCart.id}
              cart={editingCart}
              products={products}
              onCancel={() => setEditingCart(null)}
            />
          }
        />
      ) : null}
    </main>
  );
}
