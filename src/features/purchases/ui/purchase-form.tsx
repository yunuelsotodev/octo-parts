"use client";

import {
  useState,
  type KeyboardEvent,
} from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Package, Plus } from "lucide-react";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { formatCurrency } from "@/shared/lib/format-currency";
import { Button } from "@/shared/ui/button";
import { CustomSelect } from "@/shared/ui/custom-select";
import { EasyDatePicker } from "@/shared/ui/easy-date-picker";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import type { ProductDto } from "@/features/products/application/product.dto";
import type { Establishment, PurchaseType } from "../domain/purchase.type";
import {
  purchaseFormSchema,
  type PurchaseFormType,
} from "../application/purchase.schema";

interface Props {
  products: readonly ProductDto[];
  establishments: readonly Establishment[];
  onSuccess?: () => void;
}

export function PurchaseForm({
  products,
  establishments,
  onSuccess,
}: Props) {
  const queryClient = useQueryClient();
  const [establishmentsState, setEstablishmentsState] = useState<
    Establishment[]
  >(() => [...establishments]);
  const [showPlacePanel, setShowPlacePanel] = useState(false);
  const [newPlaceName, setNewPlaceName] = useState("");
  const [newPlaceAddress, setNewPlaceAddress] = useState("");
  const [isSavingPlace, setIsSavingPlace] = useState(false);

  const createPurchaseMutation = useMutation(
    orpc.purchases.create.mutationOptions({
      onSuccess: () => {
        toast.success("Registro guardado.", {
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

  const createEstablishmentMutation = useMutation(
    orpc.purchases.createEstablishment.mutationOptions(),
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PurchaseFormType>({
    resolver: zodResolver(purchaseFormSchema),
    defaultValues: {
      type: "producto",
      purchaseDate: "",
      placeId: "",
      productId: "",
      amount: 1,
      price: 0,
      salePrice: 0,
      description: "",
    },
  });

  const type = watch("type");
  const productId = watch("productId");
  const amount = watch("amount");
  const price = watch("price");
  const selectedProduct = products.find((product) => product.id === productId);

  const productOptions = [
    { value: "", label: "Seleccionar producto" },
    ...products.map((product) => ({
      value: product.id,
      label: product.name,
    })),
  ];

  const placeOptions = [
    { value: "none", label: "Sin lugar" },
    ...establishmentsState.map((place) => ({
      value: place.id,
      label: place.address ? `${place.name} - ${place.address}` : place.name,
    })),
  ];

  const parsedAmount = Number(amount);
  const parsedPrice = Number(price);
  const total =
    type === "producto"
      ? (Number.isFinite(parsedAmount) ? parsedAmount : 0) *
        (Number.isFinite(parsedPrice) ? parsedPrice : 0)
      : Number.isFinite(parsedPrice)
        ? parsedPrice
        : 0;

  const switchType = (nextType: PurchaseType) => {
    if (type === nextType) return;

    setValue("type", nextType, { shouldValidate: true, shouldDirty: true });
    setValue("productId", "");
    setValue("amount", 1);
    setValue("price", 0);
    setValue("salePrice", 0);
    setValue("description", "");
  };

  const handlePlacePanelKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
  ) => {
    if (event.target instanceof HTMLInputElement && event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      void handleSavePlace();
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setShowPlacePanel(false);
    }
  };

  const handleSavePlace = async () => {
    const name = newPlaceName.trim();

    if (!name) {
      toast.error("Escribe el nombre del lugar.", {
        position: "top-center",
        richColors: true,
      });
      return;
    }

    setIsSavingPlace(true);

    try {
      const place = await createEstablishmentMutation.mutateAsync({
        name,
        address: newPlaceAddress.trim(),
      });

      setEstablishmentsState((prev) => {
        if (prev.some((item) => item.id === place.id)) return prev;
        return [...prev, place].sort((a, b) =>
          a.name.localeCompare(b.name, "es", { sensitivity: "base" }),
        );
      });
      setValue("placeId", place.id, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setNewPlaceName("");
      setNewPlaceAddress("");
      setShowPlacePanel(false);
      queryClient.invalidateQueries();
      toast.success(`Lugar "${place.name}" listo.`, {
        position: "top-center",
        richColors: true,
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el lugar.",
        { position: "top-center", richColors: true },
      );
    } finally {
      setIsSavingPlace(false);
    }
  };

  const onSubmit = (values: PurchaseFormType) => {
    const placeId = values.placeId.trim() || null;

    if (values.type === "producto") {
      createPurchaseMutation.mutate({
        type: "producto",
        productId: values.productId,
        amount: values.amount,
        price: values.price,
        salePrice: values.salePrice,
        description: values.description.trim(),
        purchaseDate: values.purchaseDate,
        placeId,
      });
      return;
    }

    createPurchaseMutation.mutate({
      type: "gasto",
      description: values.description.trim(),
      price: values.price,
      purchaseDate: values.purchaseDate,
      placeId,
    });
  };

  const isPending = isSubmitting || createPurchaseMutation.isPending;

  return (
    <form onSubmit={handleSubmit(onSubmit)} method="POST">
      <div className="-mx-4 mb-0 max-h-[60vh] overflow-y-auto px-4 no-scrollbar">
        <FieldGroup>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Tipo de registro</span>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="lg"
                    variant={field.value === "producto" ? "default" : "outline"}
                    aria-pressed={field.value === "producto"}
                    onClick={() => switchType("producto")}
                  >
                    Producto
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant={field.value === "gasto" ? "default" : "outline"}
                    aria-pressed={field.value === "gasto"}
                    onClick={() => switchType("gasto")}
                  >
                    Gasto
                  </Button>
                </div>
              )}
            />
          </div>

          <Controller
            name="purchaseDate"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="purchase-date">
                  Fecha de compra
                </FieldLabel>
                <EasyDatePicker
                  id="purchase-date"
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Toca para elegir la fecha"
                  invalid={fieldState.invalid}
                />
                {fieldState.error ? (
                  <FieldError>*{fieldState.error.message}</FieldError>
                ) : null}
              </Field>
            )}
          />

          <Controller
            name="placeId"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="purchase-place">
                  Lugar / establecimiento
                </FieldLabel>
                <CustomSelect
                  options={placeOptions}
                  title="Lugares"
                  value={field.value || "none"}
                  onChange={(value) =>
                    field.onChange(value === "none" ? "" : value)
                  }
                  invalid={fieldState.invalid}
                />

                <div className="flex flex-col gap-2">
                  {!showPlacePanel ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="w-fit px-2 text-muted-foreground"
                      onClick={() => setShowPlacePanel(true)}
                    >
                      <Plus />
                      Agregar lugar
                    </Button>
                  ) : (
                    <div
                      className="flex flex-col gap-2 rounded-md border border-input p-2"
                      onKeyDown={handlePlacePanelKeyDown}
                    >
                      <Field>
                        <FieldLabel htmlFor="new-place-name">
                          Nombre del lugar
                        </FieldLabel>
                        <Input
                          id="new-place-name"
                          placeholder="Ej. Ferretería El Tornillo"
                          value={newPlaceName}
                          onChange={(event) =>
                            setNewPlaceName(event.target.value)
                          }
                          disabled={isSavingPlace}
                          autoFocus
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="new-place-address">
                          Dirección (opcional)
                        </FieldLabel>
                        <Input
                          id="new-place-address"
                          placeholder="Ej. Av. Juárez 123"
                          value={newPlaceAddress}
                          onChange={(event) =>
                            setNewPlaceAddress(event.target.value)
                          }
                          disabled={isSavingPlace}
                        />
                      </Field>
                      <div className="flex flex-row justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (isSavingPlace) return;
                            setShowPlacePanel(false);
                            setNewPlaceName("");
                            setNewPlaceAddress("");
                          }}
                          disabled={isSavingPlace}
                        >
                          Cancelar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void handleSavePlace()}
                          disabled={isSavingPlace || !newPlaceName.trim()}
                        >
                          {isSavingPlace ? (
                            <>
                              <Spinner />
                              Guardando
                            </>
                          ) : (
                            "Guardar lugar"
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </Field>
            )}
          />

          {type === "producto" ? (
            <>
              <Controller
                name="productId"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="purchase-product">
                      Producto
                    </FieldLabel>
                    <CustomSelect
                      options={productOptions}
                      title="Productos"
                      value={field.value}
                      onChange={(value) => {
                        field.onChange(value);
                        const product = products.find(
                          (item) => item.id === value,
                        );
                        if (product) {
                          setValue("salePrice", product.price, {
                            shouldValidate: true,
                            shouldDirty: true,
                          });
                        }
                      }}
                      invalid={fieldState.invalid}
                    />
                    {selectedProduct ? (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Package className="size-3.5" />
                        Stock actual: {selectedProduct.stock} · Precio de venta
                        actual: {formatCurrency(selectedProduct.price)}
                      </p>
                    ) : null}
                    {fieldState.error ? (
                      <FieldError>*{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />

              <div className="grid grid-cols-2 gap-2">
                <Field data-invalid={errors.amount ? true : undefined}>
                  <FieldLabel htmlFor="purchase-amount">Cantidad</FieldLabel>
                  <Input
                    id="purchase-amount"
                    type="number"
                    min={1}
                    step={1}
                    {...register("amount", { valueAsNumber: true })}
                    aria-invalid={errors.amount ? true : undefined}
                  />
                  {errors.amount ? (
                    <FieldError>*{errors.amount.message}</FieldError>
                  ) : null}
                </Field>

                <Field data-invalid={errors.price ? true : undefined}>
                  <FieldLabel htmlFor="purchase-price">
                    Precio de compra
                  </FieldLabel>
                  <Input
                    id="purchase-price"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    {...register("price", { valueAsNumber: true })}
                    aria-invalid={errors.price ? true : undefined}
                  />
                  {errors.price ? (
                    <FieldError>*{errors.price.message}</FieldError>
                  ) : null}
                </Field>
              </div>

              <Field data-invalid={errors.salePrice ? true : undefined}>
                <FieldLabel htmlFor="purchase-sale-price">
                  Precio de venta
                </FieldLabel>
                <Input
                  id="purchase-sale-price"
                  type="number"
                  min={0}
                  step={0.01}
                  placeholder="0.00"
                  {...register("salePrice", { valueAsNumber: true })}
                  aria-invalid={errors.salePrice ? true : undefined}
                />
                <p className="text-xs text-muted-foreground">
                  Se actualizará el precio de venta del producto en el catálogo.
                </p>
                {errors.salePrice ? (
                  <FieldError>*{errors.salePrice.message}</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={errors.description ? true : undefined}>
                <FieldLabel htmlFor="purchase-description">
                  Descripción (opcional)
                </FieldLabel>
                <Input
                  id="purchase-description"
                  placeholder="Ej. Compra de puertas para reposición"
                  {...register("description")}
                  aria-invalid={errors.description ? true : undefined}
                />
                {errors.description ? (
                  <FieldError>*{errors.description.message}</FieldError>
                ) : null}
              </Field>
            </>
          ) : (
            <>
              <Field data-invalid={errors.description ? true : undefined}>
                <FieldLabel htmlFor="expense-description">
                  Descripción / concepto
                </FieldLabel>
                <Input
                  id="expense-description"
                  placeholder="Ej. Palapa para el taller"
                  {...register("description")}
                  aria-invalid={errors.description ? true : undefined}
                />
                {errors.description ? (
                  <FieldError>*{errors.description.message}</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={errors.price ? true : undefined}>
                <FieldLabel htmlFor="expense-price">Costo total</FieldLabel>
                <Input
                  id="expense-price"
                  type="number"
                  min={0}
                  step={0.01}
                  placeholder="0.00"
                  {...register("price", { valueAsNumber: true })}
                  aria-invalid={errors.price ? true : undefined}
                />
                {errors.price ? (
                  <FieldError>*{errors.price.message}</FieldError>
                ) : null}
              </Field>
            </>
          )}

          <div className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2">
            <span className="text-sm font-medium">Costo total</span>
            <span className="text-2xl font-semibold text-destructive">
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
              Guardando registro
            </>
          ) : (
            "Guardar registro"
          )}
        </Button>
      </div>
    </form>
  );
}
