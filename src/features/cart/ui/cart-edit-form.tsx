"use client";

import { useState } from "react";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { Plus, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { formatCurrency } from "@/shared/lib/format-currency";
import { Button } from "@/shared/ui/button";
import { CustomCombobox } from "@/shared/ui/custom-combobox";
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
  onCancel?: () => void;
}

export function CartEditForm({ cart, products, onSuccess, onCancel }: Props) {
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
        toast.error(getErrorMessage(error), {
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
      product.stock > 0 &&
      !watchedItems.some((item) => item.productId === product.id),
  );

  const productOptions = availableProducts.map((product) => ({
    value: product.id,
    label: `${product.name} - ${formatCurrency(product.price)} (Stock: ${product.stock})`,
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

    if (product.stock <= 0) {
      toast.error("Este producto no tiene stock disponible.", {
        position: "top-center",
        richColors: true,
      });
      return;
    }

    append({ productId: product.id, amount: 1, price: product.price });
    setSelectedProductId("");
  };

  const onSubmit = (values: UpdateCartFormType) => {
    const invalidItem = values.items.find((item) => {
      const product = productById.get(item.productId);
      const cartItem = cartItemById.get(item.productId);
      const stock = cartItem?.productStock ?? product?.stock ?? 0;
      return item.amount > stock;
    });

    if (invalidItem) {
      const product = productById.get(invalidItem.productId);
      const cartItem = cartItemById.get(invalidItem.productId);
      const name =
        product?.name ?? cartItem?.productName ?? invalidItem.productId;
      const stock = cartItem?.productStock ?? product?.stock ?? 0;

      toast.error(
        stock <= 0
          ? `El producto "${name}" ya no está disponible. Elimínalo del carrito para poder guardar.`
          : `El producto "${name}" solo tiene ${stock} unidad(es) disponible(s). Ajusta la cantidad o elimínalo.`,
        {
          position: "top-center",
          richColors: true,
        },
      );
      return;
    }

    updateMutation.mutate({
      id: cart.id,
      name: values.name,
      items: values.items,
    });
  };

  const isPending = isSubmitting || updateMutation.isPending;

  return (
    <form
      className="min-w-0"
      onSubmit={handleSubmit(onSubmit)}
      method="POST"
    >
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
              const productStock = cartItem?.productStock ?? product?.stock ?? 0;
              const itemUnavailable =
                Number.isFinite(amountValue) && amountValue > productStock;
              const lineTotal =
                (Number.isFinite(amountValue) ? amountValue : 0) *
                (Number.isFinite(priceValue) ? priceValue : 0);
              const amountError = errors.items?.[index]?.amount;
              const priceError = errors.items?.[index]?.price;

              return (
                <div
                  key={field.fieldKey}
                  className={`flex flex-col gap-2 rounded-xl border p-3 ${
                    itemUnavailable
                      ? "border-destructive/60 bg-destructive/5"
                      : "border-border"
                  }`}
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

                  {itemUnavailable ? (
                    <div className="flex items-start gap-2 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                      <span>
                        Ya no está disponible (stock actual: {productStock}).
                        Elimínalo o ajusta la cantidad para poder guardar.
                      </span>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-2">
                    <Field data-invalid={amountError ? true : undefined}>
                      <FieldLabel htmlFor={`cart-amount-${field.fieldKey}`}>
                        Cantidad
                      </FieldLabel>
                      <Input
                        id={`cart-amount-${field.fieldKey}`}
                        type="number"
                        min={1}
                        max={Math.max(productStock, 1)}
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
                <div className="min-w-0 flex-1">
                  <CustomCombobox
                    list={productOptions}
                    value={selectedProductId}
                    onChange={setSelectedProductId}
                    placeholder="Buscar producto"
                    allowCustomValue={false}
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
                No hay productos con stock disponible para agregar.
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

      <div className="mt-4 flex flex-col gap-2">
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner />
              Guardando carrito
            </>
          ) : (
            "Guardar carrito"
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={onCancel}
          disabled={isPending}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
