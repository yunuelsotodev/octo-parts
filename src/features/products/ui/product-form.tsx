"use client";

import { useState } from "react";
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

interface Props {
  product?: ProductDto;
  models: readonly ModelDto[];
  brands: readonly BrandDto[];
  years: readonly Option[];
  onSuccess?: () => void;
}

const toOptionList = (models: readonly ModelDto[]): Option[] =>
  models.map((model) => ({ label: model.name, value: model.name }));

export function ProductForm({
  models,
  brands,
  product,
  years,
  onSuccess,
}: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [modelListState, setModelListState] = useState<Option[]>(
    toOptionList(models),
  );
  const [existImages, setExistImages] = useState<readonly ExistingImage[]>(
    product?.images ?? [],
  );

  const brandList: Option[] = brands.map((brand) => ({
    value: brand.name,
    label: brand.name,
  }));

  const handleModel = (brandName: string | null) => {
    const brand = brands.find((item) => item.name === brandName);
    setModelListState(
      brand ? toOptionList(brand.models) : toOptionList(models),
    );
  };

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

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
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
                  functionChange={handleModel}
                  allowCustomValue
                />
                {fieldState.error ? (
                  <FieldError>*{fieldState.error.message}</FieldError>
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
                    list={modelListState}
                    value={field.value}
                    onChange={field.onChange}
                    invalid={fieldState.invalid}
                    allowCustomValue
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

          <Field data-invalid={errors.description ? true : undefined}>
            <FieldLabel htmlFor="description">Descripción</FieldLabel>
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
