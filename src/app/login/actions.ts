"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";

function isCenterEmail(email: string) {
  const value = email.trim().toLowerCase();
  return value.includes("center@") || value.endsWith("@center.velvisher.local");
}

function isNextRedirect(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
  );
}

export async function authenticate(email: string, password: string) {
  const dest = isCenterEmail(email) ? "/center/papers" : "/agency";

  try {
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    if (result && typeof result === "object" && "error" in result && result.error) {
      return { ok: false as const, error: String(result.error) };
    }
    return { ok: true as const, dest };
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    if (error instanceof AuthError) {
      return { ok: false as const, error: error.type };
    }
    console.error("LOGIN_ACTION_FAILED", error);
    return { ok: false as const, error: "CallbackRouteError" };
  }
}
