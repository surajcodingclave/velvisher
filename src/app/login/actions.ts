"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

async function homeForLogin(email: string, callbackUrl?: string | null) {
  await connectDB();
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("role");
  if (user?.role === "CENTER") {
    return "/center/papers";
  }
  if (
    callbackUrl &&
    callbackUrl.startsWith("/") &&
    !callbackUrl.startsWith("//") &&
    !callbackUrl.startsWith("/login") &&
    !callbackUrl.startsWith("/center")
  ) {
    return callbackUrl;
  }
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

export async function authenticate(
  email: string,
  password: string,
  callbackUrl?: string | null
) {
  const dest = await homeForLogin(email, callbackUrl);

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
