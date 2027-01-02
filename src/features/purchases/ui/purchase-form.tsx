"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { nanoid } from "nanoid";
import { Controller, useForm } from "react-hook-form";
import { Package } from "lucide-react";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { fileToBase64 } from "@/shared/lib/file-to-base64";
import { formatCurrency } from "@/shared/lib/format-currency";
import { Button } from "@/shared/ui/button";
import { CustomCombobox } from "@/shared/ui/custom-combobox";
import {
  CustomEmptyFile,
  type ExistingImage,
} from "@/shared/ui/custom-empty-file";
import { DialogClose } from "@/shared/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import type { ProductDto } from "@/features/products/application/product.dto";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_FILE_SIZE,
} from "@/features/products/application/product.schema";
import type {
  Establishment,
  PurchaseRecord,
  PurchaseType,
} from "../domain/purchase.type";
import {
  purchaseFormSchema,
  type PurchaseFormType,
} from "../application/purchase.schema";

type AcceptedMime = (typeof ACCEPTED_IMAGE_TYPES)[number];

type NewImage = Readonly<{
  id: string;
  file: File;
}>;

type NewProductDraft = Readonly<{
  name: string;
  brand: string;
  model: string;
  year: string;
  code: string;
  description: string;
}>;

const NEW_PRODUCT_VALUE = "__new_product__";

const emptyNewProductDraft: NewProductDraft = {
  name: "",
  brand: "",
  model: "",
  year: "",
  code: "",
  description: "",
};

const formatProductLabel = (product: ProductDto): string => {
  const details = [product.brand, product.model, product.year]
    .filter((value) => value !== null && value !== "")
    .join(" · ");

  return details ? `${product.name} · ${details}` : product.name;
};

interface Props {
  purchase?: PurchaseRecord;
  products: readonly ProductDto[];
  establishments: readonly Establishment[];
  onSuccess?: () => void;
}

const toastOptions = { position: "top-center", richColors: true } as const;

export function PurchaseForm({
  purchase,
  products,
  establishments,
  onSuccess,
}: Props) {
  const queryClient = useQueryClient();
  const [establishmentsState, setEstablishmentsState] = useState<
    Establishment[]
  >(() => [...establishments]);
  const [newImages, setNewImages] = useState<NewImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const [newProductDraft, setNewProductDraft] = useState<NewProductDraft>(() => ({
    ...emptyNewProductDraft,
  }));

  const handleMutationSuccess = (message: string) => {
    toast.success(message, toastOptions);
    queryClient.invalidateQueries();
    onSuccess?.();
  };

  const createPurchaseMutation = useMutation(
    orpc.purchases.create.mutationOptions({
      onSuccess: () => handleMutationSuccess("Registro guardado."),
      onError: (error) => toast.error(error.message, toastOptions),
    }),
  );

  const updatePurchaseMutation = useMutation(
    orpc.purchases.update.mutationOptions({
      onSuccess: () => handleMutationSuccess("Registro actualizado."),
      onError: (error) => toast.error(error.message, toastOptions),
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
      type: purchase?.type ?? "producto",
      purchaseDate: purchase?.purchaseDate ?? "",
      placeId: purchase?.placeId ?? "",
      productId: purchase?.productId ?? "",
      amount: purchase?.amount ?? 1,
      price: purchase?.price ?? 0,
      salePrice: purchase?.salePrice ?? 0,
      description: purchase?.description ?? "",
    },
  });

  const type = watch("type");
  const productId = watch("productId");
  const amount = watch("amount");
  const price = watch("price");
  const selectedProduct = products.find((product) => product.id === productId);

  const existImages = useMemo<ExistingImage[]>(() => {
    if (type !== "producto" || !selectedProduct) return [];

    return selectedProduct.images
      .filter((image) => !removedImageIds.includes(image.id))
      .map((image) => ({ id: image.id, url: image.url }));
  }, [removedImageIds, selectedProduct, type]);

  const productOptions = [
    ...products.map((product) => ({
      value: product.id,
      label: formatProductLabel(product),
    })),
    ...(isCreatingProduct
      ? [
          {
            value: NEW_PRODUCT_VALUE,
            label: newProductDraft.name.trim() || "Nuevo producto",
          },
        ]
      : []),
  ];

  const placeOptions = [
    { value: "__none__", label: "Sin lugar" },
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
    setNewImages([]);
    setRemovedImageIds([]);
    setIsCreatingProduct(false);
    setNewProductDraft({ ...emptyNewProductDraft });
  };

  const updateNewProductDraft = (
    field: keyof NewProductDraft,
    value: string,
  ) => {
    setNewProductDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleStartNewProduct = (
    typedValue: string,
    onChangeProduct: (value: string) => void,
  ) => {
    setNewProductDraft({
      ...emptyNewProductDraft,
      name: typedValue.trim(),
    });
    setIsCreatingProduct(true);
    setNewImages([]);
    setRemovedImageIds([]);
    setValue("salePrice", 0, {
      shouldValidate: true,
      shouldDirty: true,
    });
    onChangeProduct(NEW_PRODUCT_VALUE);
  };

  const cancelNewProduct = () => {
    setIsCreatingProduct(false);
    setNewProductDraft({ ...emptyNewProductDraft });
    setNewImages([]);
    setRemovedImageIds([]);
    setValue("productId", "", {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const handleSelectExistingProduct = (value: string) => {
    if (isCreatingProduct) {
      setIsCreatingProduct(false);
      setNewProductDraft({ ...emptyNewProductDraft });
    }
    setNewImages([]);
    setRemovedImageIds([]);
    const product = products.find((item) => item.id === value);
    if (product) {
      setValue("salePrice", product.price, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  };

  const handleAddPlace = async (typedName: string) => {
    const name = typedName.trim();

    if (!name) return;

    try {
      const place = await createEstablishmentMutation.mutateAsync({
        name,
        address: "",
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
      queryClient.invalidateQueries();
      toast.success(`Lugar "${place.name}" agregado.`, toastOptions);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el lugar.",
        toastOptions,
      );
    }
  };

  const addFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;

    const available = 5 - newImages.length - existImages.length;

    if (available <= 0) {
      toast.error(
        "Solo puedes tener hasta 5 imagenes por producto.",
        toastOptions,
      );
      return;
    }

    const validFiles: File[] = [];

    for (const file of Array.from(list)) {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type as AcceptedMime)) {
        toast.error(
          `${file.name}: formato no permitido (usa JPG, PNG o WebP).`,
          toastOptions,
        );
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        toast.error(`${file.name}: supera el limite de 5 MB.`, toastOptions);
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length > available) {
      toast.error(
        "Solo puedes tener hasta 5 imagenes por producto.",
        toastOptions,
      );
    }

    const nextImages = validFiles.slice(0, available).map((file) => ({
      id: nanoid(),
      file,
    }));

    if (nextImages.length > 0) {
      setNewImages((prev) => [...prev, ...nextImages]);
    }
  };

  const removeNewImage = (index?: number | number[]) => {
    if (typeof index !== "number") return;
    setNewImages((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleRemoveImage = (imageId: string) => {
    setRemovedImageIds((prev) =>
      prev.includes(imageId) ? prev : [...prev, imageId],
    );
  };

  const onSubmit = async (values: PurchaseFormType) => {
    const placeId = values.placeId.trim() || null;

    try {
      if (values.type === "producto") {
        let newProductPayload: {
          name: string;
          brand: string;
          model: string;
          year: number | null;
          description: string;
          code: string;
        } | null = null;

        if (isCreatingProduct) {
          const name = newProductDraft.name.trim();

          if (!name) {
            toast.error("Escribe el nombre del producto.", toastOptions);
            return;
          }

          const yearText = newProductDraft.year.trim();
          let year: number | null = null;

          if (yearText !== "") {
            const parsedYear = Number(yearText);

            if (!Number.isInteger(parsedYear)) {
              toast.error("Escribe un año válido.", toastOptions);
              return;
            }

            year = parsedYear;
          }

          newProductPayload = {
            name,
            brand: newProductDraft.brand.trim(),
            model: newProductDraft.model.trim(),
            year,
            description: newProductDraft.description.trim(),
            code: newProductDraft.code.trim(),
          };
        }

        const images = await Promise.all(
          newImages.map(async ({ id, file }) => ({
            id,
            fileName: file.name,
            mimeType: file.type as AcceptedMime,
            base64: await fileToBase64(file),
          })),
        );

        const payload = {
          type: "producto" as const,
          productId: newProductPayload ? "" : values.productId,
          newProduct: newProductPayload,
          amount: values.amount,
          price: values.price,
          salePrice: values.salePrice,
          description: values.description.trim(),
          purchaseDate: values.purchaseDate,
          placeId,
          images,
          imageRemoves: newProductPayload ? [] : removedImageIds,
        };

        if (purchase) {
          updatePurchaseMutation.mutate({ ...payload, id: purchase.id });
        } else {
          createPurchaseMutation.mutate(payload);
        }
        return;
      }

      const expensePayload = {
        type: "gasto" as const,
        description: values.description.trim(),
        price: values.price,
        purchaseDate: values.purchaseDate,
        placeId,
      };

      if (purchase) {
        updatePurchaseMutation.mutate({ ...expensePayload, id: purchase.id });
      } else {
        createPurchaseMutation.mutate(expensePayload);
      }
    } catch (error) {
      console.error(error);
      toast.error("No se pudieron procesar las imagenes.", toastOptions);
    }
  };

  const isPending =
    isSubmitting ||
    createPurchaseMutation.isPending ||
    updatePurchaseMutation.isPending;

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
                <Input
                  id="purchase-date"
                  type="date"
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                  aria-invalid={fieldState.invalid || undefined}
                  className="h-11 text-base"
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
                <CustomCombobox
                  list={placeOptions}
                  value={field.value || "__none__"}
                  onChange={(value) =>
                    field.onChange(value === "__none__" ? "" : value)
                  }
                  invalid={fieldState.invalid}
                  placeholder="Buscar o agregar lugar"
                  addAction={{
                    label: "+ Agregar lugar",
                    onSelect: (typedValue) => {
                      void handleAddPlace(typedValue);
                    },
                  }}
                />
                {fieldState.error ? (
                  <FieldError>*{fieldState.error.message}</FieldError>
                ) : null}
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
                    <CustomCombobox
                      list={productOptions}
                      value={isCreatingProduct ? NEW_PRODUCT_VALUE : field.value}
                      onChange={(value) => {
                        if (value === NEW_PRODUCT_VALUE) return;
                        field.onChange(value);
                        handleSelectExistingProduct(value);
                      }}
                      invalid={fieldState.invalid}
                      placeholder="Buscar o agregar producto"
                      addActionAlwaysVisible
                      addAction={{
                        label: "+ Agregar producto",
                        onSelect: (typedValue) => {
                          handleStartNewProduct(typedValue, field.onChange);
                        },
                      }}
                    />
                    {selectedProduct ? (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Package className="size-3.5" />
                        Stock actual: {selectedProduct.stock} · Precio de venta
                        actual: {formatCurrency(selectedProduct.price)}
                      </p>
                    ) : null}
                    {isCreatingProduct ? (
                      <div className="flex flex-col gap-3 rounded-md border border-input p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium">
                              Nuevo producto
                            </span>
                            <span className="text-xs text-muted-foreground">
                              El precio de venta, la cantidad y las imágenes se
                              toman de este formulario.
                            </span>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={cancelNewProduct}
                          >
                            Quitar
                          </Button>
                        </div>

                        <Field>
                          <FieldLabel htmlFor="new-product-name">
                            Nombre
                          </FieldLabel>
                          <Input
                            id="new-product-name"
                            placeholder="Ej. Calabera"
                            value={newProductDraft.name}
                            onChange={(event) =>
                              updateNewProductDraft("name", event.target.value)
                            }
                          />
                        </Field>

                        <div className="grid grid-cols-2 gap-2">
                          <Field>
                            <FieldLabel htmlFor="new-product-brand">
                              Marca
                            </FieldLabel>
                            <Input
                              id="new-product-brand"
                              placeholder="Ej. Dodge"
                              value={newProductDraft.brand}
                              onChange={(event) =>
                                updateNewProductDraft(
                                  "brand",
                                  event.target.value,
                                )
                              }
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor="new-product-model">
                              Modelo
                            </FieldLabel>
                            <Input
                              id="new-product-model"
                              placeholder="Ej. Attitude"
                              value={newProductDraft.model}
                              onChange={(event) =>
                                updateNewProductDraft(
                                  "model",
                                  event.target.value,
                                )
                              }
                            />
                          </Field>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Field>
                            <FieldLabel htmlFor="new-product-year">
                              Año (opcional)
                            </FieldLabel>
                            <Input
                              id="new-product-year"
                              type="number"
                              min={1900}
                              max={2100}
                              step={1}
                              placeholder="2020"
                              value={newProductDraft.year}
                              onChange={(event) =>
                                updateNewProductDraft(
                                  "year",
                                  event.target.value,
                                )
                              }
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor="new-product-code">
                              Número de parte (opcional)
                            </FieldLabel>
                            <Input
                              id="new-product-code"
                              placeholder="Ej. 12345"
                              value={newProductDraft.code}
                              onChange={(event) =>
                                updateNewProductDraft(
                                  "code",
                                  event.target.value,
                                )
                              }
                            />
                          </Field>
                        </div>

                        <Field>
                          <FieldLabel htmlFor="new-product-description">
                            Descripción del producto (opcional)
                          </FieldLabel>
                          <Input
                            id="new-product-description"
                            placeholder="Ej. Lateral izquierdo"
                            value={newProductDraft.description}
                            onChange={(event) =>
                              updateNewProductDraft(
                                "description",
                                event.target.value,
                              )
                            }
                          />
                        </Field>
                      </div>
                    ) : null}
                    {fieldState.error ? (
                      <FieldError>*{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />

              <Field>
                <FieldLabel>Imagenes del producto</FieldLabel>
                <CustomEmptyFile
                  fields={newImages.map((image) => ({
                    fieldKey: image.id,
                    id: image.id,
                    file: image.file,
                  }))}
                  existFields={existImages}
                  removeImage={removeNewImage}
                  handleRemoveImage={handleRemoveImage}
                  error={false}
                  inputFile={
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      aria-label="Subir imagenes del producto"
                      className="absolute h-8 w-30 cursor-pointer opacity-0"
                      onChange={(event) => {
                        addFiles(event.target.files);
                        event.target.value = "";
                      }}
                    />
                  }
                  capture={
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      aria-label="Tomar foto del producto"
                      className="absolute h-8 w-30 cursor-pointer opacity-0"
                      onChange={(event) => {
                        addFiles(event.target.files);
                        event.target.value = "";
                      }}
                    />
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {isCreatingProduct
                    ? "Las imágenes se guardarán en el nuevo producto."
                    : selectedProduct
                      ? "Puedes agregar hasta 5 imagenes o eliminar las existentes; se guardaran en el producto."
                      : "Selecciona o agrega un producto para ver y editar sus imagenes."}
                </p>
              </Field>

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

      <div className="mt-4 flex flex-col gap-2">
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner />
              Guardando registro
            </>
          ) : (
            "Guardar registro"
          )}
        </Button>
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={isPending}
            >
              Cancelar
            </Button>
          }
        />
      </div>
    </form>
  );
}
