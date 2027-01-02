"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { CustomCombobox } from "@/shared/ui/custom-combobox";
import { DialogClose } from "@/shared/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import type { BrandDto, ModelDto } from "../application/catalog.dto";

interface Props {
  model?: ModelDto;
  brands: readonly BrandDto[];
  defaultBrandName?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const toastOptions = { position: "top-center", richColors: true } as const;

export function ModelForm({ model, brands, defaultBrandName, onSuccess, onCancel }: Props) {
  const queryClient = useQueryClient();
  const initialBrand = brands.find((brand) => brand.id === model?.brandId);
  const [modelName, setModelName] = useState(model?.name ?? "");
  const [brandName, setBrandName] = useState(
    initialBrand?.name ?? defaultBrandName ?? "",
  );
  const [errors, setErrors] = useState<{
    modelName?: string;
    brandName?: string;
  }>({});

  const handleMutationSuccess = (message: string) => {
    toast.success(message, toastOptions);
    queryClient.invalidateQueries();
    onSuccess?.();
  };

  const createModelMutation = useMutation(
    orpc.catalog.createModel.mutationOptions({
      onSuccess: () => handleMutationSuccess("Modelo guardado."),
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const updateModelMutation = useMutation(
    orpc.catalog.updateModel.mutationOptions({
      onSuccess: () => handleMutationSuccess("Modelo actualizado."),
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const isPending =
    createModelMutation.isPending || updateModelMutation.isPending;

  const brandOptions = brands.map((brand) => ({
    value: brand.name,
    label: brand.name,
  }));

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedModelName = modelName.trim();
    const trimmedBrandName = brandName.trim();
    const nextErrors: { modelName?: string; brandName?: string } = {};

    if (!trimmedModelName) {
      nextErrors.modelName = "El nombre del modelo es obligatorio";
    }

    if (!trimmedBrandName) {
      nextErrors.brandName = "La marca es obligatoria";
    }

    if (nextErrors.modelName || nextErrors.brandName) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    if (model) {
      updateModelMutation.mutate({
        id: model.id,
        modelName: trimmedModelName,
        brandName: trimmedBrandName,
      });
    } else {
      createModelMutation.mutate({
        modelName: trimmedModelName,
        brandName: trimmedBrandName,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4">
        <Field data-invalid={errors.modelName ? true : undefined}>
          <FieldLabel htmlFor="model-name">Modelo</FieldLabel>
          <Input
            id="model-name"
            placeholder="Ej. Attitude"
            value={modelName}
            onChange={(event) => {
              setModelName(event.target.value);
              if (errors.modelName) {
                setErrors((prev) => ({ ...prev, modelName: undefined }));
              }
            }}
            aria-invalid={errors.modelName ? true : undefined}
            autoFocus
          />
          {errors.modelName ? (
            <FieldError>*{errors.modelName}</FieldError>
          ) : null}
        </Field>

        <Field data-invalid={errors.brandName ? true : undefined}>
          <FieldLabel htmlFor="model-brand">Marca</FieldLabel>
          <CustomCombobox
            list={brandOptions}
            value={brandName}
            onChange={(value) => {
              setBrandName(value);
              if (errors.brandName) {
                setErrors((prev) => ({ ...prev, brandName: undefined }));
              }
            }}
            invalid={!!errors.brandName}
            placeholder="Selecciona o escribe una marca"
            allowCustomValue
          />
          <p className="text-xs text-muted-foreground">
            Si la marca no existe, se agrega al catálogo.
          </p>
          {errors.brandName ? (
            <FieldError>*{errors.brandName}</FieldError>
          ) : null}
        </Field>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner />
              Guardando modelo
            </>
          ) : (
            "Guardar modelo"
          )}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={isPending}
            onClick={onCancel}
          >
            Cancelar
          </Button>
        ) : (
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
        )}
      </div>
    </form>
  );
}
