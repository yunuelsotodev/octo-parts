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
import type { Establishment } from "@/features/purchases/domain/purchase.type";

interface Props {
  place?: Establishment;
  onSuccess?: () => void;
}

const toastOptions = { position: "top-center", richColors: true } as const;

export function PlaceForm({ place, onSuccess }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(place?.name ?? "");
  const [address, setAddress] = useState(place?.address ?? "");
  const [error, setError] = useState("");

  const handleMutationSuccess = (message: string) => {
    toast.success(message, toastOptions);
    queryClient.invalidateQueries();
    onSuccess?.();
  };

  const createPlaceMutation = useMutation(
    orpc.purchases.createEstablishment.mutationOptions({
      onSuccess: () => handleMutationSuccess("Lugar guardado."),
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const updatePlaceMutation = useMutation(
    orpc.purchases.updateEstablishment.mutationOptions({
      onSuccess: () => handleMutationSuccess("Lugar actualizado."),
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const isPending = createPlaceMutation.isPending || updatePlaceMutation.isPending;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("El nombre del lugar es obligatorio");
      return;
    }

    setError("");

    if (place) {
      updatePlaceMutation.mutate({
        id: place.id,
        name: trimmedName,
        address: address.trim(),
      });
    } else {
      createPlaceMutation.mutate({
        name: trimmedName,
        address: address.trim(),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4">
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="place-name">Nombre</FieldLabel>
          <Input
            id="place-name"
            placeholder="Ej. Ferretería El Tornillo"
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

        <Field>
          <FieldLabel htmlFor="place-address">Dirección (opcional)</FieldLabel>
          <Input
            id="place-address"
            placeholder="Ej. Blvd. Independencia 502"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
          />
        </Field>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner />
              Guardando lugar
            </>
          ) : (
            "Guardar lugar"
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
