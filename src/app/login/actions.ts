"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";

function isNextRedirect(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
  );
}

export async function authenticate(
  email: string,
  password: string,
  callbackUrl?: string | null
) {
  const dest =
    callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : email.toLowerCase().includes("center@")
        ? "/centers"
        : "/agency";

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: dest,
    });
    return { ok: true as const };
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    if (error instanceof AuthError) {
      return { ok: false as const, error: error.type };
    }
    console.error("LOGIN_ACTION_FAILED", error);
    return { ok: false as const, error: "CallbackRouteError" };
  }
}
