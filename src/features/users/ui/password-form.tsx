"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { DialogClose } from "@/shared/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { PasswordInput } from "@/shared/ui/password-input";
import { Spinner } from "@/shared/ui/spinner";
import type { AdminUser } from "../domain/user-admin.type";

interface Props {
  user: AdminUser;
  onSuccess?: () => void;
}

const toastOptions = { position: "top-center", richColors: true } as const;

export function PasswordForm({ user, onSuccess }: Props) {
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation(
    orpc.users.changePassword.mutationOptions({
      onSuccess: () => {
        toast.success("Contraseña actualizada.", toastOptions);
        queryClient.invalidateQueries();
        onSuccess?.();
      },
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setError("");
    mutation.mutate({ id: user.id, newPassword: password });
  };

  return (
    <form onSubmit={handleSubmit}>
      <p className="mb-3 text-sm text-muted-foreground">
        Cambiar la contraseña de <strong>{user.name}</strong> ({user.email})
      </p>
      <div className="flex flex-col gap-4">
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="new-password">Nueva contraseña</FieldLabel>
          <PasswordInput
            id="new-password"
            value={password}
            onChange={(value) => {
              setPassword(value);
              if (error) setError("");
            }}
            onGenerated={(generated) => {
              setConfirmPassword(generated);
              if (error) setError("");
            }}
            placeholder="Mínimo 8 caracteres"
            showGenerator
          />
        </Field>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="confirm-password">Confirmar contraseña</FieldLabel>
          <PasswordInput
            id="confirm-password"
            value={confirmPassword}
            onChange={(value) => {
              setConfirmPassword(value);
              if (error) setError("");
            }}
            placeholder="Repite la contraseña"
          />
          {error ? <FieldError>*{error}</FieldError> : null}
        </Field>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <Button type="submit" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <>
              <Spinner />
              Guardando
            </>
          ) : (
            "Cambiar contraseña"
          )}
        </Button>
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
          }
        />
      </div>
    </form>
  );
}
