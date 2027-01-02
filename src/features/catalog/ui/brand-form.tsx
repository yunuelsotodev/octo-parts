"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { DialogClose } from "@/shared/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import type { BrandDto } from "../application/catalog.dto";

interface Props {
  brand?: BrandDto;
  onSuccess?: () => void;
}

const toastOptions = { position: "top-center", richColors: true } as const;

export function BrandForm({ brand, onSuccess }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(brand?.name ?? "");
  const [error, setError] = useState("");

  const handleMutationSuccess = (message: string) => {
    toast.success(message, toastOptions);
    queryClient.invalidateQueries();
    onSuccess?.();
  };

  const createBrandMutation = useMutation(
    orpc.catalog.createBrand.mutationOptions({
      onSuccess: () => handleMutationSuccess("Marca guardada."),
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const updateBrandMutation = useMutation(
    orpc.catalog.updateBrand.mutationOptions({
      onSuccess: () => handleMutationSuccess("Marca actualizada."),
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const isPending = createBrandMutation.isPending || updateBrandMutation.isPending;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = name.trim();

    if (!trimmed) {
      setError("El nombre de la marca es obligatorio");
      return;
    }

    setError("");

    if (brand) {
      updateBrandMutation.mutate({ id: brand.id, name: trimmed });
    } else {
      createBrandMutation.mutate({ name: trimmed });
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="brand-name">Nombre</FieldLabel>
        <Input
          id="brand-name"
          placeholder="Ej. Dodge"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError("");
          }}
          aria-invalid={error ? true : undefined}
          autoFocus
        />
        {error ? <FieldError>*{error}</FieldError> : null}
      </Field>

      <div className="mt-4 flex flex-col gap-2">
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner />
              Guardando marca
            </>
          ) : (
            "Guardar marca"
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
