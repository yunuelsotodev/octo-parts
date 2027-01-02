"use client";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";

export type TwoFactorSetup = Readonly<{
  email: string;
  secret: string;
  totpURI: string;
  backupCodes: readonly string[];
}>;

interface Props {
  setup: TwoFactorSetup | null;
  onClose: () => void;
}

export function TwoFactorSetupDialog({ setup, onClose }: Props) {
  return (
    <Dialog
      open={setup !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">Doble factor activado</DialogTitle>
          <DialogDescription>
            Configura esta clave en la aplicación de autenticación de{" "}
            <strong>{setup?.email}</strong>. Pídele al usuario que guarde sus
            códigos de respaldo.
          </DialogDescription>
        </DialogHeader>

        {setup ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Clave de configuración (TOTP)
              </span>
              <code className="break-all rounded-md bg-muted px-3 py-2 font-mono text-sm">
                {setup.secret}
              </code>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                URI para aplicación de autenticación
              </span>
              <code className="break-all rounded-md bg-muted px-3 py-2 font-mono text-[11px]">
                {setup.totpURI}
              </code>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Códigos de respaldo
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-3 font-mono text-xs">
                {setup.backupCodes.map((code) => (
                  <span key={code}>{code}</span>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <DialogClose
          render={
            <Button type="button" className="w-full">
              Listo
            </Button>
          }
        />
      </DialogContent>
    </Dialog>
  );
}
