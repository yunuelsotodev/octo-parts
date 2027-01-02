"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { nanoid } from "nanoid";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { AlertDialogDelete } from "@/shared/ui/alert-dialog-delete";
import { Button } from "@/shared/ui/button";
import { CustomCombobox } from "@/shared/ui/custom-combobox";
import { CustomEmptyFile, type ExistingImage } from "@/shared/ui/custom-empty-file";
import { CustomSelect } from "@/shared/ui/custom-select";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupTextarea,
} from "@/shared/ui/input-group";
import { Spinner } from "@/shared/ui/spinner";
import type { BrandDto, ModelDto } from "@/features/catalog/application/catalog.dto";
import { orpc } from "@/lib/orpc/client";
import { fileToBase64 } from "@/shared/lib/file-to-base64";
import type { Option } from "@/shared/types/option";
import type { ProductDto } from "../application/product.dto";
import {
  ACCEPTED_IMAGE_TYPES,
  productFormSchema,
  type ProductFormType,
} from "../application/product.schema";

type AcceptedMime = (typeof ACCEPTED_IMAGE_TYPES)[number];
type AddPanel = "brand" | "model" | null;

const normalizeCatalogValue = (value: string) =>
  value.trim().toLocaleLowerCase();

const cloneBrands = (list: readonly BrandDto[]): BrandDto[] =>
  list.map((brand) => ({
    id: brand.id,
    name: brand.name,
    models: brand.models.map((model) => ({ ...model })),
  }));

const cloneModels = (list: readonly ModelDto[]): ModelDto[] =>
  list.map((model) => ({ ...model }));

interface Props {
  product?: ProductDto;
  models: readonly ModelDto[];
  brands: readonly BrandDto[];
  years: readonly Option[];
  onSuccess?: () => void;
}

export function ProductForm({
  models,
  brands,
  product,
  years,
  onSuccess,
}: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [brandsState, setBrandsState] = useState<BrandDto[]>(() =>
    cloneBrands(brands),
  );
  const [allModelsState, setAllModelsState] = useState<ModelDto[]>(() =>
    cloneModels(models),
  );
  const [addPanel, setAddPanel] = useState<AddPanel>(null);
  const [newBrandName, setNewBrandName] = useState("");
  const [newModelName, setNewModelName] = useState("");
  const [newModelBrand, setNewModelBrand] = useState("");
  const [isSavingCatalog, setIsSavingCatalog] = useState(false);

  const [existImages, setExistImages] = useState<readonly ExistingImage[]>(
    product?.images ?? [],
  );

  useEffect(() => {
    setBrandsState(cloneBrands(brands));
  }, [brands]);

  useEffect(() => {
    setAllModelsState(cloneModels(models));
  }, [models]);

  const handleMutationSuccess = (message: string) => {
    toast.success(message, { position: "top-center", richColors: true });
    queryClient.invalidateQueries();
    router.refresh();
    onSuccess?.();
  };

  const createMutation = useMutation(
    orpc.products.create.mutationOptions({
      onSuccess: () => handleMutationSuccess("Producto guardado con exito."),
      onError: (error) =>
        toast.error(error.message, {
          position: "top-center",
          richColors: true,
        }),
    }),
  );

  const updateMutation = useMutation(
    orpc.products.update.mutationOptions({
      onSuccess: () => handleMutationSuccess("Producto actualizado con exito."),
      onError: (error) =>
        toast.error(error.message, {
          position: "top-center",
          richColors: true,
        }),
    }),
  );

  const deleteMutation = useMutation(
    orpc.products.delete.mutationOptions({
      onSuccess: () => handleMutationSuccess("Producto eliminado."),
      onError: (error) =>
        toast.error(error.message, {
          position: "top-center",
          richColors: true,
        }),
    }),
  );

  const createBrandMutation = useMutation(
    orpc.catalog.createBrand.mutationOptions(),
  );

  const createModelMutation = useMutation(
    orpc.catalog.createModel.mutationOptions(),
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormType>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      brand: product?.brand ?? "",
      code: product?.code ?? "",
      description: product?.description ?? "",
      model: product?.model ?? "",
      name: product?.name ?? "",
      price: product?.price ?? 0,
      stock: product?.stock ?? 0,
      year: product?.year ?? undefined,
      images: [],
      imageRemoves: [],
    },
  });

  const {
    fields: imageFields,
    append: appendImage,
    remove: removeImage,
  } = useFieldArray({
    control,
    name: "images",
    keyName: "fieldKey",
  });

  const addFiles = (list: FileList | null) => {
    if (!list) return;

    const available = 5 - imageFields.length - existImages.length;

    if (available <= 0) {
      toast.error("Solo puedes tener 5 imagenes por articulo");
      return;
    }

    Array.from(list)
      .slice(0, available)
      .forEach((file) => appendImage({ id: nanoid(), file }));
  };

  const handleRemoveImage = (imageId: string) => {
    setExistImages((prev) => prev.filter((img) => img.id !== imageId));

    const currentRemoves = getValues("imageRemoves") ?? [];
    setValue("imageRemoves", [...currentRemoves, { id: imageId }]);
  };

  const onSubmit = async (values: ProductFormType) => {
    try {
      if (values.images.length === 0 && existImages.length === 0) {
        toast.error(
          product
            ? "El producto no puede quedarse sin imagen de referencia"
            : "Debes seleccionar al menos una imagen",
          { position: "top-center", richColors: true },
        );
        return;
      }

      const images = await Promise.all(
        values.images.map(async ({ id, file }) => ({
          id,
          fileName: file.name,
          mimeType: file.type as AcceptedMime,
          base64: await fileToBase64(file),
        })),
      );

      const payload = {
        name: values.name,
        brand: values.brand,
        model: values.model,
        year: values.year,
        description: values.description,
        price: values.price,
        stock: values.stock,
        code: values.code,
        images,
      };

      if (product) {
        updateMutation.mutate({
          ...payload,
          id: product.id,
          imageRemoves: values.imageRemoves.map((image) => image.id),
        });
      } else {
        createMutation.mutate(payload);
      }
    } catch (error) {
      console.error(error);
      toast.error("No se pudieron procesar las imagenes", {
        position: "top-center",
        richColors: true,
      });
    }
  };

  const isPending =
    isSubmitting || createMutation.isPending || updateMutation.isPending;

  const selectedBrand = watch("brand");
  const selectedBrandEntry = brandsState.find(
    (brand) =>
      normalizeCatalogValue(brand.name) ===
      normalizeCatalogValue(selectedBrand ?? ""),
  );

  const brandList: Option[] = brandsState.map((brand) => ({
    value: brand.name,
    label: brand.name,
  }));

  const availableModelNames = selectedBrandEntry
    ? selectedBrandEntry.models.map((model) => model.name)
    : allModelsState.map((model) => model.name);

  const modelList: Option[] = Array.from(new Set(availableModelNames)).map(
    (name) => ({ value: name, label: name }),
  );

  const openBrandPanel = (typedValue = "") => {
    if (isSavingCatalog) return;
    setNewBrandName(typedValue.trim());
    setAddPanel("brand");
  };

  const openModelPanel = (typedValue = "") => {
    if (isSavingCatalog) return;
    setNewModelName(typedValue.trim());
    setNewModelBrand((getValues("brand") ?? "").trim());
    setAddPanel("model");
  };

  const closeCatalogPanel = () => {
    if (isSavingCatalog) return;
    setAddPanel(null);
  };

  const handleCatalogPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement && event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();

      if (addPanel === "brand") void handleAddBrand();
      if (addPanel === "model") void handleAddModel();
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeCatalogPanel();
    }
  };

  const handleAddBrand = async () => {
    const name = newBrandName.trim();

    if (!name) {
      toast.error("Escribe el nombre de la nueva marca.", {
        position: "top-center",
        richColors: true,
      });
      return;
    }

    const alreadyExists = brandsState.some(
      (brand) =>
        normalizeCatalogValue(brand.name) === normalizeCatalogValue(name),
    );

    setIsSavingCatalog(true);

    try {
      const brand = await createBrandMutation.mutateAsync({ name });

      setBrandsState((prev) => {
        const index = prev.findIndex(
          (item) =>
            normalizeCatalogValue(item.name) ===
            normalizeCatalogValue(brand.name),
        );

        if (index === -1) return [...prev, brand];
        return prev.map((item, i) => (i === index ? brand : item));
      });

      setValue("brand", brand.name, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("model", "", { shouldValidate: true, shouldDirty: true });
      setNewBrandName("");
      setAddPanel(null);
      queryClient.invalidateQueries();
      toast.success(
        alreadyExists
          ? `La marca ${brand.name} ya existía y fue seleccionada.`
          : `Marca ${brand.name} agregada al catálogo.`,
        { position: "top-center", richColors: true },
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo agregar la marca, favor de intentar más tarde.",
        { position: "top-center", richColors: true },
      );
    } finally {
      setIsSavingCatalog(false);
    }
  };

  const handleAddModel = async () => {
    const name = newModelName.trim();
    const brandName = newModelBrand.trim();

    if (!name) {
      toast.error("Escribe el nombre del nuevo modelo.", {
        position: "top-center",
        richColors: true,
      });
      return;
    }

    if (!brandName) {
      toast.error("Escribe la marca del nuevo modelo.", {
        position: "top-center",
        richColors: true,
      });
      return;
    }

    const existingBrand = brandsState.find(
      (brand) =>
        normalizeCatalogValue(brand.name) ===
        normalizeCatalogValue(brandName),
    );
    const modelExists =
      existingBrand?.models.some(
        (model) =>
          normalizeCatalogValue(model.name) === normalizeCatalogValue(name),
      ) ?? false;

    setIsSavingCatalog(true);

    try {
      const { brand, model } = await createModelMutation.mutateAsync({
        modelName: name,
        brandName,
      });

      setBrandsState((prev) => {
        const index = prev.findIndex(
          (item) =>
            normalizeCatalogValue(item.name) ===
            normalizeCatalogValue(brand.name),
        );

        if (index === -1) return [...prev, brand];
        return prev.map((item, i) => (i === index ? brand : item));
      });

      setAllModelsState((prev) => {
        const exists = prev.some((item) => item.id === model.id);
        return exists ? prev : [...prev, model];
      });

      setValue("brand", brand.name, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("model", model.name, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setNewModelName("");
      setNewModelBrand("");
      setAddPanel(null);
      queryClient.invalidateQueries();
      toast.success(
        modelExists
          ? `El modelo ${model.name} ya existía para ${brand.name} y fue seleccionado.`
          : `Modelo ${model.name} agregado a ${brand.name}.`,
        { position: "top-center", richColors: true },
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo agregar el modelo, favor de intentar más tarde.",
        { position: "top-center", richColors: true },
      );
    } finally {
      setIsSavingCatalog(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} method="POST">
      <div className="-mx-4 mb-0 max-h-[60vh] overflow-y-auto px-4 no-scrollbar">
        <FieldGroup>
          <CustomEmptyFile
            handleRemoveImage={handleRemoveImage}
            removeImage={removeImage}
            fields={imageFields}
            existFields={existImages}
            error={!!errors.images}
            inputFile={
              <input
                type="file"
                multiple
                accept="image/*"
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
                className="absolute h-8 w-30 cursor-pointer opacity-0"
                capture="environment"
                onChange={(event) => {
                  addFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            }
          />
          {typeof errors.images?.message === "string" ? (
            <FieldError>*{errors.images.message}</FieldError>
          ) : null}

          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor="name">Nombre</FieldLabel>
            <Input
              id="name"
              placeholder="Ejem: Chasis"
              {...register("name")}
              aria-invalid={errors.name ? true : undefined}
            />
            {errors.name ? (
              <FieldError>*{errors.name.message}</FieldError>
            ) : null}
          </Field>

          <Controller
            name="brand"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="brand">Marca</FieldLabel>
                <CustomCombobox
                  list={brandList}
                  value={field.value}
                  onChange={field.onChange}
                  invalid={fieldState.invalid}
                  placeholder="Marca"
                  allowCustomValue
                  addAction={
                    addPanel === "brand"
                      ? undefined
                      : { label: "+ Agregar marca", onSelect: openBrandPanel }
                  }
                />
                {fieldState.error ? (
                  <FieldError>*{fieldState.error.message}</FieldError>
                ) : null}
                {addPanel === "brand" ? (
                  <div
                    className="flex flex-col gap-2 rounded-md border border-input p-2"
                    onKeyDown={handleCatalogPanelKeyDown}
                  >
                    <Field>
                      <FieldLabel htmlFor="new-brand-name">Nueva marca</FieldLabel>
                      <Input
                        id="new-brand-name"
                        placeholder="Ejem: Ferrari"
                        value={newBrandName}
                        onChange={(event) => setNewBrandName(event.target.value)}
                        disabled={isSavingCatalog}
                        autoFocus
                      />
                    </Field>
                    <div className="flex flex-row justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={closeCatalogPanel}
                        disabled={isSavingCatalog}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleAddBrand()}
                        disabled={isSavingCatalog || !newBrandName.trim()}
                      >
                        {isSavingCatalog ? (
                          <>
                            <Spinner />
                            Agregando
                          </>
                        ) : (
                          "Agregar marca"
                        )}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </Field>
            )}
          />

          <div className="grid grid-cols-2 gap-2">
            <Controller
              name="model"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="model">Modelo</FieldLabel>
                  <CustomCombobox
                    list={modelList}
                    value={field.value}
                    onChange={field.onChange}
                    invalid={fieldState.invalid}
                    placeholder="Modelo"
                    allowCustomValue
                    addAction={
                      addPanel === "model"
                        ? undefined
                        : { label: "+ Agregar modelo", onSelect: openModelPanel }
                    }
                  />
                  {fieldState.error ? (
                    <FieldError>*{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />
            <Controller
              name="year"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.error ? true : undefined}>
                  <FieldLabel htmlFor="year">Año</FieldLabel>
                  <CustomSelect
                    options={[...years]}
                    title="Año"
                    value={field.value == null ? "" : `${field.value}`}
                    onChange={(selectedValue) => {
                      if (!selectedValue) {
                        field.onChange(undefined);
                        return;
                      }

                      field.onChange(Number.parseInt(selectedValue, 10));
                    }}
                    invalid={fieldState.invalid}
                  />
                  {fieldState.error ? (
                    <FieldError>*{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />
          </div>

          {addPanel === "model" ? (
            <div
              className="flex flex-col gap-3 rounded-md border border-input p-3"
              onKeyDown={handleCatalogPanelKeyDown}
            >
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">Agregar modelo nuevo</p>
                <p className="text-xs text-muted-foreground">
                  Si la marca no existe, también se agrega al catálogo.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="new-model-name">Modelo</FieldLabel>
                  <Input
                    id="new-model-name"
                    placeholder="Ejem: Corolla"
                    value={newModelName}
                    onChange={(event) => setNewModelName(event.target.value)}
                    disabled={isSavingCatalog}
                    autoFocus={!newModelBrand.trim()}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="new-model-brand">Marca</FieldLabel>
                  <Input
                    id="new-model-brand"
                    placeholder="Ejem: Toyota"
                    list="new-model-brand-options"
                    value={newModelBrand}
                    onChange={(event) => setNewModelBrand(event.target.value)}
                    disabled={isSavingCatalog}
                    autoFocus={!!newModelBrand.trim()}
                  />
                  <datalist id="new-model-brand-options">
                    {brandsState.map((brand) => (
                      <option key={brand.id} value={brand.name} />
                    ))}
                  </datalist>
                </Field>
              </div>
              <div className="flex flex-row justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={closeCatalogPanel}
                  disabled={isSavingCatalog}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleAddModel()}
                  disabled={
                    isSavingCatalog ||
                    !newModelName.trim() ||
                    !newModelBrand.trim()
                  }
                >
                  {isSavingCatalog ? (
                    <>
                      <Spinner />
                      Agregando
                    </>
                  ) : (
                    "Agregar modelo"
                  )}
                </Button>
              </div>
            </div>
          ) : null}

          <Field data-invalid={errors.description ? true : undefined}>
            <FieldLabel htmlFor="description">Descripción (opcional)</FieldLabel>
            <InputGroup>
              <InputGroupTextarea
                id="description"
                placeholder="Ejem: Chasis de Tsuru color gris"
                {...register("description")}
                aria-invalid={errors.description ? true : undefined}
              />
              <InputGroupAddon align="block-end">
                <InputGroupText>0/250</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
            {errors.description ? (
              <FieldError>*{errors.description.message}</FieldError>
            ) : null}
            <FieldDescription>
              En este apartado puede ingresar caracteristicas fisicas
            </FieldDescription>
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field data-invalid={errors.price ? true : undefined}>
              <FieldLabel htmlFor="price">Precio de venta</FieldLabel>
              <Input
                type="number"
                step={0.01}
                id="price"
                placeholder="0.0"
                {...register("price", { valueAsNumber: true })}
                aria-invalid={errors.price ? true : undefined}
              />
              {errors.price ? (
                <FieldError>*{errors.price.message}</FieldError>
              ) : null}
            </Field>
            <Field data-invalid={errors.stock ? true : undefined}>
              <FieldLabel htmlFor="stock">Cantidad</FieldLabel>
              <Input
                type="number"
                step={1}
                id="stock"
                placeholder="0"
                {...register("stock", { valueAsNumber: true })}
                aria-invalid={errors.stock ? true : undefined}
              />
              {errors.stock ? (
                <FieldError>*{errors.stock.message}</FieldError>
              ) : null}
            </Field>
          </div>

          <Field data-invalid={errors.code ? true : undefined}>
            <FieldLabel htmlFor="code">Numero de parte</FieldLabel>
            <Input
              id="code"
              placeholder=""
              {...register("code")}
              aria-invalid={errors.code ? true : undefined}
            />
            {errors.code ? (
              <FieldError>*{errors.code.message}</FieldError>
            ) : null}
          </Field>
        </FieldGroup>

        <div className="sticky bottom-0 z-10 mt-4 grid w-full grid-cols-1 gap-2 bg-white">
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <>
                <Spinner />
                Guardando producto
              </>
            ) : (
              "Guardar producto"
            )}
          </Button>
          {product ? (
            <AlertDialogDelete
              onDelete={(id) => deleteMutation.mutate({ id })}
              id={product.id}
              button={
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isPending || deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? (
                    <>
                      <Spinner />
                      Eliminando producto
                    </>
                  ) : (
                    "Eliminar producto"
                  )}
                </Button>
              }
              title={`¿Eliminar ${product.name}?`}
              body="Deseas eliminar este producto"
            />
          ) : null}
        </div>
      </div>
    </form>
  );
}
