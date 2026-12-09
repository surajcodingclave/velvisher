"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

function looksLikeCenterEmail(email: string) {
  const value = email.trim().toLowerCase();
  return value.includes("center@") || value.endsWith("@center.velvisher.local");
}

export async function homeForLogin(email: string) {
  const normalized = email.trim().toLowerCase();
  try {
    await connectDB();
    const user = await User.findOne({ email: normalized }).select("role");
    if (user?.role === "CENTER" || looksLikeCenterEmail(normalized)) {
      return "/center/papers";
    }
  } catch {
    if (looksLikeCenterEmail(normalized)) return "/center/papers";
  }
  if (looksLikeCenterEmail(normalized)) return "/center/papers";
  return "/agency";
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
  const dest = await homeForLogin(email);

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
