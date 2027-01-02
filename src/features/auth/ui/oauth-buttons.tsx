"use client";

import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { authClient } from "@/infrastructure/auth/auth-client";
import { FacebookIcon, GoogleIcon } from "@/shared/ui/brand-icons";

export const OAuthButtons = () => {
  const onGoogleLogin = async () => {
    const origin = window.location.origin;
    await authClient.signIn.social({
      provider: "google",
      callbackURL: `${origin}/admin`,
      errorCallbackURL: `${origin}/login`,
    });
  };

  const onFacebookLogin = async () => {
    const origin = window.location.origin;
    await authClient.signIn.social({
      provider: "facebook",
      callbackURL: `${origin}/admin`,
      errorCallbackURL: `${origin}/login`,
    });
  };

  return (
    <Field className="animate-(--opacity-intro) grid gap-4 sm:grid-cols-2">
      <Button
        variant="outline"
        className="border-transparent bg-blue-500! text-secondary"
        type="button"
        onClick={onFacebookLogin}
      >
        <FacebookIcon className="size-5" />
        Continuar con Facebook
      </Button>
      <Button variant="secondary" type="button" onClick={onGoogleLogin}>
        <GoogleIcon className="size-5" />
        Continuar con Google
      </Button>
    </Field>
  );
};
