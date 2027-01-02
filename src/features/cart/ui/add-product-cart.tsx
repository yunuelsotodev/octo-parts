"use client";

import Image from "next/image";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { CustomCombobox } from "@/shared/ui/custom-combobox";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import type { ProductDto } from "@/features/products/application/product.dto";
import {
  productToCartSchema,
  type ProductToCartType,
} from "../application/cart.schema";
import { useCartUiStore } from "../store/cart-ui.store";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import type { Option } from "@/shared/types/option";

interface Props {
  product: ProductDto | null;
  onAdded?: () => void;
}

export function AddProductCart({ product, onAdded }: Props) {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(orpc.cart.list.queryOptions());
  const selectedCartName = useCartUiStore((state) => state.selectedCartName);
  const setSelectedCartName = useCartUiStore(
    (state) => state.setSelectedCartName,
  );

  const carts = data.items.filter((cart) => cart.status === "no_vendido");
  const lastCart = [...carts].sort(
    (a, b) =>
      new Date(b.createdAt ?? 0).getTime() -
      new Date(a.createdAt ?? 0).getTime(),
  )[0];

  const addMutation = useMutation(
    orpc.cart.add.mutationOptions({
      onSuccess: () => {
        toast.success("Articulo agregado al carrito", {
          position: "top-center",
          richColors: true,
        });
        queryClient.invalidateQueries();
        onAdded?.();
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
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProductToCartType>({
    resolver: zodResolver(productToCartSchema),
    defaultValues: {
      cartname: lastCart?.name ?? selectedCartName,
      amount: 1,
    },
  });

  const cartNameValue = watch("cartname");
  const amountValue = watch("amount");
  const normalizedCartName = (cartNameValue ?? "").trim();
  const existingItemAmount =
    carts
      .find((cart) => (cart.name ?? "").trim() === normalizedCartName)
      ?.items.find((item) => item.productId === product?.id)?.amount ?? 0;
  const stock = product?.stock ?? 0;
  const availableToAdd = Math.max(0, stock - existingItemAmount);
  const parsedAmount = Number(amountValue);
  const currentAmount = Number.isFinite(parsedAmount) ? parsedAmount : 1;

  const onSubmit = (values: ProductToCartType) => {
    if (!product) return;

    const amount = Number(values.amount);

    if (!Number.isFinite(amount) || amount < 1) {
      toast.error("La cantidad debe ser al menos 1.", {
        position: "top-center",
        richColors: true,
      });
      return;
    }

    if (amount > availableToAdd) {
      toast.error(
        availableToAdd <= 0
          ? "No hay más stock disponible para este producto en este carrito."
          : `Solo puedes agregar ${availableToAdd} unidad(es) de este producto.`,
        {
          position: "top-center",
          richColors: true,
        },
      );
      return;
    }

    setSelectedCartName(values.cartname);
    addMutation.mutate({
      cartName: values.cartname,
      productId: product.id,
      amount,
    });
  };

  const list: Option[] =
    carts.length > 0
      ? carts.map((cart) => ({
          label: cart.name ?? "",
          value: cart.name ?? "",
        }))
      : [{ label: "Nuevo carrito", value: "Nuevo carrito" }];

  const imageUrl = product?.images[0]?.url;
  const isPending = isSubmitting || addMutation.isPending;

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={handleSubmit(onSubmit)}
    >
      {product ? (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            {imageUrl ? (
              <div>
                <Image
                  src={imageUrl}
                  alt={product.name}
                  width={480}
                  height={320}
                  className="h-48 w-full rounded-xl object-cover"
                />
              </div>
            ) : null}

            <div className="mt-3 flex flex-col gap-2">
              <h2 className="text-lg font-semibold leading-tight">
                {product.name}
              </h2>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-border bg-muted/30 p-3 text-sm">
                {product.brand ? (
                  <div>
                    <dt className="text-xs text-muted-foreground">Marca</dt>
                    <dd className="font-medium">{product.brand}</dd>
                  </div>
                ) : null}
                {product.model ? (
                  <div>
                    <dt className="text-xs text-muted-foreground">Modelo</dt>
                    <dd className="font-medium">{product.model}</dd>
                  </div>
                ) : null}
                {product.year ? (
                  <div>
                    <dt className="text-xs text-muted-foreground">Año</dt>
                    <dd className="font-medium">{product.year}</dd>
                  </div>
                ) : null}
                {product.code ? (
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Número de parte
                    </dt>
                    <dd className="font-medium">{product.code}</dd>
                  </div>
                ) : null}
                {product.description ? (
                  <div className="col-span-2">
                    <dt className="text-xs text-muted-foreground">
                      Descripción
                    </dt>
                    <dd>{product.description}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-3 border-t border-border bg-popover px-2 pt-3 pb-4">
            <Controller
              name="cartname"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="cartname">Nombre del carrito</FieldLabel>
                  <CustomCombobox
                    list={list}
                    value={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      setSelectedCartName(value);
                    }}
                    invalid={fieldState.invalid}
                    placeholder="Nombre"
                    allowCustomValue
                  />
                  {fieldState.error ? (
                    <FieldError>*{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />

            <Field
              data-invalid={errors.amount ? true : undefined}
              className="flex flex-row gap-2"
            >
              <Button
                variant="default"
                className="flex-1"
                type="button"
                onClick={() =>
                  setValue("amount", Math.max(1, currentAmount - 1), {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                disabled={isPending || availableToAdd < 1 || currentAmount <= 1}
              >
                -
              </Button>
              <Input
                type="number"
                id="amount"
                {...register("amount", { valueAsNumber: true })}
                aria-invalid={errors.amount ? true : undefined}
                className="flex-3 text-center"
                min={1}
                max={Math.max(1, availableToAdd)}
                disabled={isPending || availableToAdd < 1}
              />
              <Button
                variant="default"
                className="flex-1"
                type="button"
                onClick={() =>
                  setValue(
                    "amount",
                    Math.min(availableToAdd, currentAmount + 1),
                    { shouldValidate: true, shouldDirty: true },
                  )
                }
                disabled={
                  isPending ||
                  availableToAdd < 1 ||
                  currentAmount >= availableToAdd
                }
              >
                +
              </Button>
            </Field>
            {stock <= 0 ? (
              <FieldError>*Este producto no tiene stock disponible.</FieldError>
            ) : availableToAdd <= 0 ? (
              <FieldError>
                *Ya agregaste todo el stock disponible en este carrito.
              </FieldError>
            ) : (
              <p className="text-xs text-muted-foreground">
                Stock disponible: {stock}. Puedes agregar hasta{" "}
                {availableToAdd} a este carrito.
              </p>
            )}
            {errors.amount ? (
              <FieldError>*{errors.amount.message}</FieldError>
            ) : null}

            <Button
              type="submit"
              variant="success"
              disabled={isPending || availableToAdd < 1}
            >
              {isPending ? (
                <>
                  <Spinner />
                  Agregando articulo
                </>
              ) : (
                "Agregar articulo"
              )}
            </Button>
          </div>
        </>
      ) : null}
    </form>
  );
}
