'use client'
import { cn } from "cn"
import { useState } from "react"

import { Button } from "@/shared/ui/button"
import { Field, FieldGroup } from "@/shared/ui/field"
import { Input } from "@/shared/ui/input"
import Image from "next/image"
import { OAuthButtons } from "./oauth-buttons"
import { Controller, FieldErrors, useForm } from "react-hook-form"
import { loginSchema, LoginSchemaType } from "@/features/auth/application/login.schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { authClient } from "@/infrastructure/auth/auth-client"
import { client } from "@/lib/orpc/client"
import { getErrorMessage } from "@/shared/lib/error-message"
import { CustomSeparator } from "@/shared/ui/custom-separator"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export type LoginNotice = Readonly<{
  tone: "success" | "error";
  title: string;
  message: string;
}>;

export function LoginForm({
  className,
  notice,
  twoFactorRequired = false,
  ...props
}: React.ComponentProps<"div"> & {
  notice?: LoginNotice | null;
  twoFactorRequired?: boolean;
}) {

  const router = useRouter();
  const [needsTwoFactor, setNeedsTwoFactor] = useState(Boolean(twoFactorRequired));
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  const onSubmit = async (data: LoginSchemaType) => {

    const res = await authClient.signIn.email({
      email: data.email,
      password: data.password
    });

    if (res.error) {
      if (res.error.status === 401) {
        try {
          await client.users.requestAccount({
            email: data.email,
            password: data.password,
          });
          toast.success(
            "Solicitud de cuenta enviada. Un administrador debe aprobarla antes de que puedas entrar.",
            { position: "top-center", duration: 6000 },
          );
          return;
        } catch (requestError) {
          const message = getErrorMessage(requestError);
          if (message === "Ya existe una cuenta con ese correo electrónico") {
            toast.error("Credenciales incorrectas", { position: "top-center" });
            return;
          }
          toast.error(message, { position: "top-center" });
          return;
        }
      }

      const errorM =
        res.error.message ||
        (res.error.status === 401
          ? "Credenciales incorrectas"
          : "Error en el servidor, intentelo más tarde");
      toast.error(errorM, { position: "top-center" });
      return;
    }

    const dataResponse = res.data as { twoFactorRedirect?: boolean } | null;

    if (dataResponse?.twoFactorRedirect) {
      setNeedsTwoFactor(true);
      return;
    }

    router.push("/admin");
    router.refresh();
  };

  const handleVerifyTwoFactor = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = twoFactorCode.trim();

    if (!code) {
      toast.error("Ingresa el código de verificación", { position: "top-center" });
      return;
    }

    setIsVerifying(true);

    try {
      const result = code.includes("-")
        ? await authClient.twoFactor.verifyBackupCode({ code })
        : await authClient.twoFactor.verifyTotp({ code });

      if (result.error) {
        toast.error(result.error.message || "Código de verificación incorrecto", {
          position: "top-center",
        });
        return;
      }

      await client.users.logLogin().catch(() => undefined);
      router.push("/admin");
      router.refresh();
    } finally {
      setIsVerifying(false);
    }
  };

  const form = useForm<LoginSchemaType>({
    defaultValues: {
      email: '',
      password: ''
    },
    resolver: zodResolver(loginSchema)
  });

  const onInvalid = (errors: FieldErrors<LoginSchemaType>) => {
    Object.values(errors).forEach((error) => {
      if (error?.message) {
        toast.error(error.message, { position: 'top-center' });
      }
    });
  }

  if (needsTwoFactor) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <form onSubmit={handleVerifyTwoFactor} noValidate>
          <FieldGroup>
            <div className="flex flex-col items-center gap-2 text-center text-secondary!">
              <Image src={'/favicon.ico'} alt="logo de rueda" width={70} height={70} loading="eager" className="translate-x-[-300%] animate-(--spin-tire)" />
              <h1 className="text-xl font-bold animate-(--opacity-intro)">Verificación en dos pasos</h1>
              <p className="text-sm text-muted-foreground">
                Ingresa el código de tu aplicación de autenticación o un código de respaldo.
              </p>
            </div>
            <Field className="animate-(--opacity-intro)">
              <Input
                value={twoFactorCode}
                onChange={(event) => setTwoFactorCode(event.target.value)}
                className="bg-white/70 text-center backdrop-blur"
                id="two-factor-code"
                inputMode="text"
                autoComplete="one-time-code"
                placeholder="Código de verificación"
                required
              />
            </Field>
            <Field className="animate-(--opacity-intro) grid gap-2">
              <Button variant="secondary" type="submit" disabled={isVerifying}>
                {isVerifying ? "Verificando" : "Verificar código"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isVerifying}
                onClick={() => {
                  setNeedsTwoFactor(false);
                  setTwoFactorCode("");
                  if (twoFactorRequired) {
                    router.replace("/login");
                  }
                }}
              >
                Volver
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      {notice ? (
        <div
          role="alert"
          className={cn(
            "flex flex-col gap-1 rounded-xl border px-4 py-3 text-sm backdrop-blur",
            notice.tone === "success"
              ? "border-emerald-600/30 bg-emerald-50/80 text-emerald-900"
              : "border-destructive/30 bg-destructive/10 text-destructive",
          )}
        >
          <p className="font-semibold">{notice.title}</p>
          <p>{notice.message}</p>
        </div>
      ) : null}
      <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} noValidate>
        <FieldGroup>
          <div className="flex flex-col items-center gap-2 text-center text-secondary!">
            <Image src={'/favicon.ico'} alt="logo de rueda" width={70} height={70} loading="eager" className="translate-x-[-300%] animate-(--spin-tire)" />
            <h1 className="text-xl font-bold animate-(--opacity-intro)">Bienvenido a Octo Parts.</h1>
          </div>
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field className="animate-(--opacity-intro)" data-invalid={fieldState.invalid}>
                <Input
                  {...field}
                  aria-invalid={fieldState.invalid}
                  className="bg-white/70 backdrop-blur"
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="m@example.com"
                  required
                />
              </Field>
            )}
          />
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field className="animate-(--opacity-intro)" data-invalid={fieldState.invalid}>
                <Input
                  {...field}
                  aria-invalid={fieldState.invalid}
                  className="bg-white/70 backdrop-blur"
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Contraseña"
                  required
                />
              </Field>
            )}
          />
          <Field className="animate-(--opacity-intro)">
            <Button variant='secondary' type="submit" disabled={form.formState.isSubmitting}>
              {
                form.formState.isSubmitting ? (
                  'Entrando'
                ) : (
                  'Entrar'
                )
              }
            </Button>
          </Field>
          <CustomSeparator text="O" />
          <OAuthButtons />
        </FieldGroup>
        <br />
        <br />
        <br />
      </form>
    </div>
  )
}
