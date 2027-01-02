"use client";

import { useState } from "react";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Activity,
  Ban,
  Check,
  Clock,
  KeyRound,
  Pencil,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { AlertDialogDelete } from "@/shared/ui/alert-dialog-delete";
import { Button } from "@/shared/ui/button";
import { CustomSelect } from "@/shared/ui/custom-select";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/ui/empty";
import { ModalAdd } from "@/shared/ui/modal-add";
import { Spinner } from "@/shared/ui/spinner";
import type { AdminUser } from "../domain/user-admin.type";
import { PasswordForm } from "./password-form";
import {
  TwoFactorSetupDialog,
  type TwoFactorSetup,
} from "./two-factor-setup-dialog";
import { UserForm } from "./user-form";

type Tab = "users" | "activity";

const toastOptions = { position: "top-center", richColors: true } as const;

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "short",
  timeStyle: "short",
});

const formatDate = (value: Date | string | null): string => {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Sin fecha" : dateFormatter.format(date);
};

function StatusBadge({
  children,
  tone = "muted",
}: Readonly<{
  children: React.ReactNode;
  tone?: "muted" | "primary" | "success" | "danger";
}>) {
  const tones: Record<string, string> = {
    muted: "bg-muted text-muted-foreground",
    primary: "bg-primary text-primary-foreground",
    success: "bg-success/10 text-success",
    danger: "bg-destructive/10 text-destructive",
  };

  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function UsersAdminPage({
  currentUserId,
}: Readonly<{ currentUserId: string }>) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("users");
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [passwordUser, setPasswordUser] = useState<AdminUser | null>(null);
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [activityUserId, setActivityUserId] = useState("all");

  const usersQuery = useQuery(orpc.users.list.queryOptions());

  const activityQuery = useInfiniteQuery({
    ...orpc.users.listActivity.infiniteOptions({
      input: (page) => ({
        ...(activityUserId !== "all" ? { userId: activityUserId } : {}),
        page,
        take: 30,
      }),
      initialPageParam: 1,
      getNextPageParam: (lastPage) => lastPage.nextPage ?? undefined,
    }),
    placeholderData: keepPreviousData,
    enabled: tab === "activity",
  });

  const invalidate = () => queryClient.invalidateQueries();

  const approveMutation = useMutation(
    orpc.users.approve.mutationOptions({
      onSuccess: () => {
        toast.success("Solicitud aceptada.", toastOptions);
        invalidate();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  const revokeMutation = useMutation(
    orpc.users.revokeAccess.mutationOptions({
      onSuccess: () => {
        toast.success("Acceso revocado.", toastOptions);
        invalidate();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  const restoreMutation = useMutation(
    orpc.users.restoreAccess.mutationOptions({
      onSuccess: () => {
        toast.success("Acceso restaurado.", toastOptions);
        invalidate();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  const deleteMutation = useMutation(
    orpc.users.delete.mutationOptions({
      onSuccess: () => {
        toast.success("Usuario eliminado.", toastOptions);
        invalidate();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  const enableTwoFactorMutation = useMutation(
    orpc.users.enableTwoFactor.mutationOptions({
      onSuccess: (result, variables) => {
        const target = usersQuery.data?.find((user) => user.id === variables.id);
        setSetup({
          email: result.user.email,
          secret: result.secret,
          totpURI: result.totpURI,
          backupCodes: result.backupCodes,
        });
        toast.success(
          target
            ? `Doble factor activado para ${target.email}.`
            : "Doble factor activado.",
          toastOptions,
        );
        invalidate();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  const disableTwoFactorMutation = useMutation(
    orpc.users.disableTwoFactor.mutationOptions({
      onSuccess: () => {
        toast.success("Doble factor desactivado.", toastOptions);
        invalidate();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  if (!usersQuery.data) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }

  const users = usersQuery.data;
  const pendingUsers = users.filter((user) => user.status === "pending");
  const otherUsers = users.filter((user) => user.status !== "pending");
  const activityItems =
    activityQuery.data?.pages.flatMap((page) => page.items) ?? [];

  const userFilterOptions = [
    { value: "all", label: "Todos los usuarios" },
    ...users.map((user) => ({
      value: user.id,
      label: `${user.name} · ${user.email}`,
    })),
  ];

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <section className="mx-2 my-2 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="size-5" />
          <h1 className="text-xl font-semibold">Usuarios</h1>
        </div>

        <ModalAdd
          hideFooter
          button={
            <Button type="button" className="text-base">
              <UserPlus />
              Registrar cuenta
            </Button>
          }
          title="Registrar cuenta"
          formBody={<UserForm />}
        />
      </section>

      <div className="mx-2 mb-2 grid shrink-0 grid-cols-2 gap-2">
        <Button
          type="button"
          size="sm"
          variant={tab === "users" ? "default" : "outline"}
          aria-pressed={tab === "users"}
          onClick={() => setTab("users")}
        >
          <Users />
          Lista de usuarios
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === "activity" ? "default" : "outline"}
          aria-pressed={tab === "activity"}
          onClick={() => setTab("activity")}
        >
          <Activity />
          Actividad de usuarios
        </Button>
      </div>

      {tab === "users" ? (
        <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-6">
          {pendingUsers.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold">
                Solicitudes de cuenta ({pendingUsers.length})
              </h2>
              {pendingUsers.map((user) => (
                <article
                  key={user.id}
                  className="flex w-full flex-col gap-2 rounded-2xl border border-primary/30 p-3 shadow-[3px_3px_4px_1px] shadow-gray-300"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold">
                      {user.name}
                    </h3>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Clock className="size-3" />
                      Solicitada {formatDate(user.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={approveMutation.isPending}
                      onClick={() => approveMutation.mutate({ id: user.id })}
                    >
                      <Check />
                      Aceptar solicitud
                    </Button>
                    <AlertDialogDelete
                      id={user.id}
                      title="¿Rechazar solicitud?"
                      body={`Se eliminará la solicitud de cuenta de ${user.email}.`}
                      confirmLabel="Rechazar"
                      onDelete={(id) => deleteMutation.mutate({ id })}
                      button={
                        <Button type="button" size="sm" variant="destructive">
                          <X />
                          Rechazar
                        </Button>
                      }
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold">
              Cuentas ({otherUsers.length})
            </h2>
            {otherUsers.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>No hay usuarios</EmptyTitle>
                  <EmptyDescription>
                    Registra una cuenta con el botón Registrar cuenta.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              otherUsers.map((user) => {
                const isSelf = user.id === currentUserId;
                const canModerate = !isSelf && !user.isSuperAdmin;
                const isRevoked = user.status === "revoked";

                return (
                  <article
                    key={user.id}
                    className="flex w-full flex-col gap-2 rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300"
                  >
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold">
                        {user.name}
                        {isSelf ? (
                          <span className="ml-1 text-xs font-normal text-muted-foreground">
                            (tú)
                          </span>
                        ) : null}
                      </h3>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {user.isSuperAdmin ? (
                          <StatusBadge tone="primary">Super admin</StatusBadge>
                        ) : user.role === "admin" ? (
                          <StatusBadge>Admin</StatusBadge>
                        ) : (
                          <StatusBadge>Usuario</StatusBadge>
                        )}
                        {isRevoked ? (
                          <StatusBadge tone="danger">Acceso revocado</StatusBadge>
                        ) : null}
                        {user.twoFactorEnabled ? (
                          <StatusBadge tone="success">2FA activado</StatusBadge>
                        ) : null}
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock className="size-3" />
                        Registrado {formatDate(user.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingUser(user)}
                      >
                        <Pencil />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setPasswordUser(user)}
                      >
                        <KeyRound />
                        Contraseña
                      </Button>

                      {user.twoFactorEnabled ? (
                        <AlertDialogDelete
                          id={user.id}
                          title="¿Desactivar doble factor?"
                          body={`Se desactivará la verificación en dos pasos para ${user.email}.`}
                          confirmLabel="Desactivar 2FA"
                          onDelete={(id) =>
                            disableTwoFactorMutation.mutate({ id })
                          }
                          button={
                            <Button type="button" size="sm" variant="outline">
                              <ShieldOff />
                              Desactivar 2FA
                            </Button>
                          }
                        />
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={enableTwoFactorMutation.isPending}
                          onClick={() =>
                            enableTwoFactorMutation.mutate({ id: user.id })
                          }
                        >
                          <ShieldCheck />
                          Activar 2FA
                        </Button>
                      )}

                      {canModerate ? (
                        isRevoked ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={restoreMutation.isPending}
                            onClick={() =>
                              restoreMutation.mutate({ id: user.id })
                            }
                          >
                            <RotateCcw />
                            Restaurar acceso
                          </Button>
                        ) : (
                          <AlertDialogDelete
                            id={user.id}
                            title="¿Revocar acceso?"
                            body={`Se cerrarán las sesiones de ${user.email} y no podrá iniciar sesión hasta que se restaure el acceso.`}
                            confirmLabel="Revocar acceso"
                            onDelete={(id) => revokeMutation.mutate({ id })}
                            button={
                              <Button type="button" size="sm" variant="outline">
                                <Ban />
                                Revocar acceso
                              </Button>
                            }
                          />
                        )
                      ) : null}

                      {canModerate ? (
                        <AlertDialogDelete
                          id={user.id}
                          title="¿Eliminar usuario?"
                          body={`Se eliminará permanentemente la cuenta de ${user.email}.`}
                          onDelete={(id) => deleteMutation.mutate({ id })}
                          button={
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                            >
                              <Trash2 />
                              Eliminar
                            </Button>
                          }
                        />
                      ) : null}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      ) : (
        <>
          <div className="mx-2 mb-2 shrink-0">
            <CustomSelect
              options={userFilterOptions}
              title="Usuarios"
              value={activityUserId}
              onChange={setActivityUserId}
            />
          </div>
          <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-6">
            {activityQuery.isLoading ? (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            ) : activityItems.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>Sin actividad</EmptyTitle>
                  <EmptyDescription>
                    Aún no hay actividad registrada para este filtro.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <>
                {activityItems.map((entry) => (
                  <article
                    key={entry.id}
                    className="flex w-full flex-col gap-1 rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {entry.actorName ?? entry.actorEmail ?? "Sistema"}
                        </p>
                        {entry.actorEmail ? (
                          <p className="truncate text-[11px] text-muted-foreground">
                            {entry.actorEmail}
                          </p>
                        ) : null}
                      </div>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatDate(entry.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm">{entry.description}</p>
                    <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                      {entry.action}
                    </span>
                  </article>
                ))}
                {activityQuery.hasNextPage ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={activityQuery.isFetchingNextPage}
                    onClick={() => void activityQuery.fetchNextPage()}
                  >
                    {activityQuery.isFetchingNextPage ? (
                      <>
                        <Spinner />
                        Cargando...
                      </>
                    ) : (
                      "Cargar más actividad"
                    )}
                  </Button>
                ) : (
                  <p className="py-2 text-center text-xs text-muted-foreground">
                    Fin del historial.
                  </p>
                )}
              </>
            )}
          </section>
        </>
      )}

      {editingUser ? (
        <ModalAdd
          open
          onOpenChange={(open) => {
            if (!open) setEditingUser(null);
          }}
          hideFooter
          title="Editar usuario"
          formBody={
            <UserForm
              key={editingUser.id}
              user={editingUser}
              currentUserId={currentUserId}
            />
          }
        />
      ) : null}

      {passwordUser ? (
        <ModalAdd
          open
          onOpenChange={(open) => {
            if (!open) setPasswordUser(null);
          }}
          hideFooter
          title="Cambiar contraseña"
          formBody={<PasswordForm key={passwordUser.id} user={passwordUser} />}
        />
      ) : null}

      <TwoFactorSetupDialog setup={setup} onClose={() => setSetup(null)} />
    </main>
  );
}
