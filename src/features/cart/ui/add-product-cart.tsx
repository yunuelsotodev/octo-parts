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
import type { Option } from "@/shared/types/option";

interface Props {
  product: ProductDto | null;
}

export function AddProductCart({ product }: Props) {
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
    formState: { errors, isSubmitting },
  } = useForm<ProductToCartType>({
    resolver: zodResolver(productToCartSchema),
    defaultValues: {
      cartname: lastCart?.name ?? selectedCartName,
      amount: 1,
    },
  });

  const onSubmit = (values: ProductToCartType) => {
    if (!product) return;

    setSelectedCartName(values.cartname);
    addMutation.mutate({
      cartName: values.cartname,
      productId: product.id,
      amount: values.amount,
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
      className="flex flex-col gap-4 p-2 pb-20"
      onSubmit={handleSubmit(onSubmit)}
    >
      {product ? (
        <>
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
            <Button variant="default" className="flex-1" type="button">
              -
            </Button>
            <Input
              type="number"
              id="amount"
              {...register("amount", { valueAsNumber: true })}
              aria-invalid={errors.amount ? true : undefined}
              className="flex-3 text-center"
            />
            <Button variant="default" className="flex-1" type="button">
              +
            </Button>
          </Field>
          {errors.amount ? (
            <FieldError>*{errors.amount.message}</FieldError>
          ) : null}

          <Button type="submit" variant="success" disabled={isPending}>
            {isPending ? (
              <>
                <Spinner />
                Agregando articulo
              </>
            ) : (
              "Agregar articulo"
            )}
          </Button>
        </>
      ) : null}
    </form>
  );
}
