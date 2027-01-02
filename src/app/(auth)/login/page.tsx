import { LoginForm, type LoginNotice } from "@/features/auth/ui/login-form";

const buildNotice = (
  error: string | undefined,
  errorDescription: string | undefined,
): LoginNotice | null => {
  if (!error) return null;

  if (error === "BANNED_USER") {
    const isPending =
      errorDescription?.toLowerCase().includes("pendiente") ?? false;

    if (isPending) {
      return {
        tone: "success",
        title: "No tienes una cuenta",
        message:
          "Tu solicitud fue enviada. Un administrador debe aprobarla antes de que puedas iniciar sesión.",
      };
    }

    return {
      tone: "error",
      title: "No puedes iniciar sesión",
      message: errorDescription ?? "Tu cuenta está bloqueada.",
    };
  }

  if (error === "two_factor_setup_failed") {
    return {
      tone: "error",
      title: "No se pudo iniciar sesión",
      message:
        "No se pudo iniciar la verificación en dos pasos. Inténtalo de nuevo.",
    };
  }

  return {
    tone: "error",
    title: "No se pudo iniciar sesión",
    message:
      errorDescription ??
      "No se pudo completar el inicio de sesión con el proveedor. Inténtalo de nuevo.",
  };
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : undefined;
  const errorDescription =
    typeof params.error_description === "string"
      ? params.error_description
      : undefined;
  const twoFactorRequired = params.two_factor === "1";

  return (
    <div className="backdrop flex min-h-svh flex-col items-center justify-center gap-6 bg-transparent px-2! md:p-10">
      <div className="w-full max-w-sm">
        <LoginForm
          notice={buildNotice(error, errorDescription)}
          twoFactorRequired={twoFactorRequired}
        />
      </div>
    </div>
  );
}
