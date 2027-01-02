"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, ShieldOff, UserCog } from "lucide-react";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { AlertDialogDelete } from "@/shared/ui/alert-dialog-delete";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { Spinner } from "@/shared/ui/spinner";
import type { AdminUser } from "../domain/user-admin.type";
import {
  TwoFactorSetupDialog,
  type TwoFactorSetup,
} from "./two-factor-setup-dialog";

const toastOptions = { position: "top-center", richColors: true } as const;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AccountSettings({ user }: Readonly<{ user: AdminUser }>) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);

  const invalidate = () => queryClient.invalidateQueries();

  const updateMutation = useMutation(
    orpc.users.updateAccount.mutationOptions({
      onSuccess: () => {
        toast.success("Cuenta actualizada.", toastOptions);
        setPassword("");
        invalidate();
      },
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const enableTwoFactorMutation = useMutation(
    orpc.users.enableAccountTwoFactor.mutationOptions({
      onSuccess: (result) => {
        setSetup({
          email: result.user.email,
          secret: result.secret,
          totpURI: result.totpURI,
          backupCodes: result.backupCodes,
        });
        toast.success("Doble factor activado.", toastOptions);
        invalidate();
      },
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const disableTwoFactorMutation = useMutation(
    orpc.users.disableAccountTwoFactor.mutationOptions({
      onSuccess: () => {
        toast.success("Doble factor desactivado.", toastOptions);
        invalidate();
      },
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setError("El nombre es obligatorio");
      return;
    }

    if (!emailPattern.test(trimmedEmail)) {
      setError("Ingresa un correo válido");
      return;
    }

    if (password !== "" && password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres");
      return;
    }

    setError("");
    updateMutation.mutate({
      name: trimmedName,
      email: trimmedEmail,
      newPassword: password,
    });
  };

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <section className="mx-2 my-2 flex shrink-0 items-center gap-2">
        <UserCog className="size-5" />
        <h1 className="text-xl font-semibold">Mi cuenta</h1>
      </section>

      <section className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-2 pb-6">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300"
        >
          <div>
            <p className="text-sm font-semibold">Datos de la cuenta</p>
            <p className="text-xs text-muted-foreground">
              {user.isSuperAdmin ? "Super administrador" : "Administrador"}
            </p>
          </div>

          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="account-name">Nombre</FieldLabel>
            <Input
              id="account-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError("");
              }}
            />
          </Field>

          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="account-email">Correo electrónico</FieldLabel>
            <Input
              id="account-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError("");
              }}
            />
          </Field>

          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="account-password">
              Nueva contraseña (opcional)
            </FieldLabel>
            <PasswordInput
              id="account-password"
              placeholder="Déjala vacía para conservarla"
              value={password}
              onChange={(value) => {
                setPassword(value);
                if (error) setError("");
              }}
              showGenerator
            />
            {error ? <FieldError>*{error}</FieldError> : null}
          </Field>

          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? (
              <>
                <Spinner />
                Guardando
              </>
            ) : (
              "Guardar cambios"
            )}
          </Button>
        </form>

        <div className="flex flex-col gap-3 rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300">
          <div>
            <p className="text-sm font-semibold">Doble factor (2FA)</p>
            <p className="text-xs text-muted-foreground">
              {user.twoFactorEnabled
                ? "Tu cuenta tiene verificación en dos pasos activada."
                : "Protege tu cuenta con una aplicación de autenticación."}
            </p>
          </div>

          {user.twoFactorEnabled ? (
            <AlertDialogDelete
              id={user.id}
              title="¿Desactivar doble factor?"
              body="Se desactivará la verificación en dos pasos de tu cuenta."
              confirmLabel="Desactivar 2FA"
              onDelete={() => disableTwoFactorMutation.mutate()}
              button={
                <Button
                  type="button"
                  variant="outline"
                  disabled={disableTwoFactorMutation.isPending}
                >
                  <ShieldOff />
                  Desactivar 2FA
                </Button>
              }
            />
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={enableTwoFactorMutation.isPending}
              onClick={() => enableTwoFactorMutation.mutate()}
            >
              <ShieldCheck />
              Activar 2FA
            </Button>
          )}
        </div>
      </section>

      <TwoFactorSetupDialog setup={setup} onClose={() => setSetup(null)} />
    </main>
  );
}

export function AccountPage() {
  const accountQuery = useQuery(orpc.users.account.queryOptions());

  if (!accountQuery.data) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }

  return <AccountSettings key={accountQuery.data.id} user={accountQuery.data} />;
}
