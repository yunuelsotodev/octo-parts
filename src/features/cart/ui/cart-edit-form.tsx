"use client";

import { useState } from "react";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { formatCurrency } from "@/shared/lib/format-currency";
import { Button } from "@/shared/ui/button";
import { CustomSelect } from "@/shared/ui/custom-select";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import type { ProductDto } from "@/features/products/application/product.dto";
import type { CartDto } from "../application/cart.queries";
import {
  updateCartFormSchema,
  type UpdateCartFormType,
} from "../application/cart.schema";

interface Props {
  cart: CartDto;
  products: readonly ProductDto[];
  onSuccess?: () => void;
}

export function CartEditForm({ cart, products, onSuccess }: Props) {
  const queryClient = useQueryClient();
  const [selectedProductId, setSelectedProductId] = useState("");

  const updateMutation = useMutation(
    orpc.cart.update.mutationOptions({
      onSuccess: () => {
        toast.success("Carrito actualizado.", {
          position: "top-center",
          richColors: true,
        });
        queryClient.invalidateQueries();
        onSuccess?.();
      },
      onError: (error) =>
        toast.error(error.message, {
          position: "top-center",
          richColors: true,
        }),
    }),
  );

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UpdateCartFormType>({
    resolver: zodResolver(updateCartFormSchema),
    defaultValues: {
      name: cart.name ?? "",
      items: cart.items.map((item) => ({
        productId: item.productId,
        amount: item.amount,
        price: item.price,
      })),
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
    keyName: "fieldKey",
  });

  const watchedItems = watch("items");
  const productById = new Map(products.map((product) => [product.id, product]));
  const cartItemById = new Map(
    cart.items.map((item) => [item.productId, item]),
  );

  const availableProducts = products.filter(
    (product) =>
      !watchedItems.some((item) => item.productId === product.id),
  );

  const productOptions = availableProducts.map((product) => ({
    value: product.id,
    label: `${product.name} - ${formatCurrency(product.price)}`,
  }));

  const total = watchedItems.reduce((sum, item) => {
    const amount = Number(item.amount);
    const price = Number(item.price);
    if (!Number.isFinite(amount) || !Number.isFinite(price)) return sum;
    return sum + amount * price;
  }, 0);

  const itemsError = errors.items as
    | { message?: string; root?: { message?: string } }
    | undefined;
  const itemsErrorMessage = itemsError?.root?.message ?? itemsError?.message;

  const addProduct = () => {
    const product = products.find((item) => item.id === selectedProductId);

    if (!product) {
      toast.error("Selecciona un producto para agregar.", {
        position: "top-center",
        richColors: true,
      });
      return;
    }

    append({ productId: product.id, amount: 1, price: product.price });
    setSelectedProductId("");
  };

  const onSubmit = (values: UpdateCartFormType) => {
    updateMutation.mutate({
      id: cart.id,
      name: values.name,
      items: values.items,
    });
  };

  const isPending = isSubmitting || updateMutation.isPending;

  return (
    <form onSubmit={handleSubmit(onSubmit)} method="POST">
      <div className="-mx-4 mb-0 max-h-[60vh] overflow-y-auto px-4 no-scrollbar">
        <FieldGroup>
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor="cart-edit-name">Nombre del carrito</FieldLabel>
            <Input
              id="cart-edit-name"
              placeholder="Nombre del carrito"
              {...register("name")}
              aria-invalid={errors.name ? true : undefined}
            />
            {errors.name ? (
              <FieldError>*{errors.name.message}</FieldError>
            ) : null}
          </Field>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Productos del carrito</span>
              <span className="text-xs text-muted-foreground">
                {fields.length} {fields.length === 1 ? "artículo" : "artículos"}
              </span>
            </div>

            {fields.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                El carrito está vacío. Agrega un producto.
              </p>
            ) : null}

            {fields.map((field, index) => {
              const product = productById.get(field.productId);
              const cartItem = cartItemById.get(field.productId);
              const productName =
                product?.name ?? cartItem?.productName ?? field.productId;
              const imageUrl =
                product?.images[0]?.url ?? cartItem?.productImageUrl ?? null;
              const amountValue = Number(watchedItems[index]?.amount);
              const priceValue = Number(watchedItems[index]?.price);
              const lineTotal =
                (Number.isFinite(amountValue) ? amountValue : 0) *
                (Number.isFinite(priceValue) ? priceValue : 0);
              const amountError = errors.items?.[index]?.amount;
              const priceError = errors.items?.[index]?.price;

              return (
                <div
                  key={field.fieldKey}
                  className="flex flex-col gap-2 rounded-xl border border-border p-3"
                >
                  <div className="flex items-center gap-2">
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt={productName}
                        width={44}
                        height={44}
                        className="size-11 shrink-0 rounded-md object-cover"
                      />
                    ) : null}
                    <p className="min-w-0 flex-1 truncate text-sm font-medium">
                      {productName}
                    </p>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-sm"
                      aria-label={`Quitar ${productName}`}
                      onClick={() => remove(index)}
                      disabled={isPending}
                    >
                      <Trash2 />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Field data-invalid={amountError ? true : undefined}>
                      <FieldLabel htmlFor={`cart-amount-${field.fieldKey}`}>
                        Cantidad
                      </FieldLabel>
                      <Input
                        id={`cart-amount-${field.fieldKey}`}
                        type="number"
                        min={1}
                        step={1}
                        {...register(`items.${index}.amount`, {
                          valueAsNumber: true,
                        })}
                        aria-invalid={amountError ? true : undefined}
                      />
                      {amountError?.message ? (
                        <FieldError>*{amountError.message}</FieldError>
                      ) : null}
                    </Field>

                    <Field data-invalid={priceError ? true : undefined}>
                      <FieldLabel htmlFor={`cart-price-${field.fieldKey}`}>
                        Precio en esta venta
                      </FieldLabel>
                      <Input
                        id={`cart-price-${field.fieldKey}`}
                        type="number"
                        min={0}
                        step={0.01}
                        {...register(`items.${index}.price`, {
                          valueAsNumber: true,
                        })}
                        aria-invalid={priceError ? true : undefined}
                      />
                      {priceError?.message ? (
                        <FieldError>*{priceError.message}</FieldError>
                      ) : null}
                    </Field>
                  </div>

                  <div className="flex justify-end text-sm font-medium">
                    Subtotal: {formatCurrency(lineTotal)}
                  </div>
                </div>
              );
            })}

            {itemsErrorMessage ? (
              <FieldError>*{itemsErrorMessage}</FieldError>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
            <span className="text-sm font-medium">Agregar artículo</span>
            {availableProducts.length > 0 ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <CustomSelect
                    options={productOptions}
                    title="Productos"
                    value={selectedProductId}
                    onChange={setSelectedProductId}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={addProduct}
                  disabled={!selectedProductId || isPending}
                >
                  <Plus />
                  Agregar
                </Button>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Todos los productos del catálogo ya están en el carrito.
              </p>
            )}
          </div>

          <div className="sticky bottom-0 z-10 flex items-center justify-between rounded-md bg-background px-2 py-2">
            <span className="text-sm font-medium">Total</span>
            <span className="text-2xl font-semibold text-success">
              {formatCurrency(total)}
            </span>
          </div>
        </FieldGroup>
      </div>

      <div className="mt-4 flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner />
              Guardando carrito
            </>
          ) : (
            "Guardar carrito"
          )}
        </Button>
      </div>
    </form>
  );
}
