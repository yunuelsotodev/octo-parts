"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DialogClose } from "@/shared/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { PasswordInput } from "@/shared/ui/password-input";
import { Spinner } from "@/shared/ui/spinner";
import type { AdminUser } from "../domain/user-admin.type";

interface Props {
  user?: AdminUser;
  currentUserId?: string;
  onSuccess?: () => void;
}

const toastOptions = { position: "top-center", richColors: true } as const;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function UserForm({ user, currentUserId, onSuccess }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [isSuperAdmin, setIsSuperAdmin] = useState(
    user?.isSuperAdmin ?? false,
  );
  const [errors, setErrors] = useState<
    Partial<Record<"name" | "email" | "password", string>>
  >({});
  const isSelf = Boolean(user && currentUserId === user.id);

  const handleSuccess = (message: string) => {
    toast.success(message, toastOptions);
    queryClient.invalidateQueries();
    onSuccess?.();
  };

  const createMutation = useMutation(
    orpc.users.create.mutationOptions({
      onSuccess: () => handleSuccess("Cuenta registrada."),
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  const updateMutation = useMutation(
    orpc.users.update.mutationOptions({
      onSuccess: () => handleSuccess("Usuario actualizado."),
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: Partial<Record<"name" | "email" | "password", string>> = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) nextErrors.name = "El nombre es obligatorio";
    if (!trimmedEmail) {
      nextErrors.email = "El correo es obligatorio";
    } else if (!emailPattern.test(trimmedEmail)) {
      nextErrors.email = "Ingresa un correo válido";
    }

    if (!user && password.length < 8) {
      nextErrors.password = "La contraseña debe tener al menos 8 caracteres";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    if (user) {
      updateMutation.mutate({
        id: user.id,
        name: trimmedName,
        email: trimmedEmail,
        isSuperAdmin: isSelf ? user.isSuperAdmin : isSuperAdmin,
      });
    } else {
      createMutation.mutate({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4">
        <Field data-invalid={errors.name ? true : undefined}>
          <FieldLabel htmlFor="user-name">Nombre</FieldLabel>
          <Input
            id="user-name"
            placeholder="Ej. Juan Pérez"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            aria-invalid={errors.name ? true : undefined}
          />
          {errors.name ? <FieldError>*{errors.name}</FieldError> : null}
        </Field>

        <Field data-invalid={errors.email ? true : undefined}>
          <FieldLabel htmlFor="user-email">Correo electrónico</FieldLabel>
          <Input
            id="user-email"
            type="email"
            placeholder="correo@ejemplo.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            aria-invalid={errors.email ? true : undefined}
          />
          {errors.email ? <FieldError>*{errors.email}</FieldError> : null}
        </Field>

        {user ? (
          <div className="flex items-start gap-3 rounded-xl border border-border p-3">
            <Checkbox
              id="user-super-admin"
              checked={isSelf ? true : isSuperAdmin}
              disabled={isSelf || isPending}
              onCheckedChange={(checked) => setIsSuperAdmin(Boolean(checked))}
            />
            <div className="flex flex-col gap-1">
              <Label htmlFor="user-super-admin">Rol de super administrador</Label>
              <p className="text-xs text-muted-foreground">
                {isSelf
                  ? "No puedes quitarte el rol de super administrador a ti mismo."
                  : "Puede administrar usuarios, aprobar solicitudes y ver la actividad global."}
              </p>
            </div>
          </div>
        ) : (
          <Field data-invalid={errors.password ? true : undefined}>
            <FieldLabel htmlFor="user-password">Contraseña</FieldLabel>
            <PasswordInput
              id="user-password"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(value) => {
                setPassword(value);
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              aria-invalid={errors.password ? true : undefined}
              showGenerator
            />
            {errors.password ? (
              <FieldError>*{errors.password}</FieldError>
            ) : null}
          </Field>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner />
              Guardando
            </>
          ) : user ? (
            "Guardar cambios"
          ) : (
            "Registrar cuenta"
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
