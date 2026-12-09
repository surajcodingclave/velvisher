import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import type { Role } from "@/models/User";
import { rateLimit } from "@/lib/security/rate-limit";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireSession(roles?: Role[]) {
  const session = await auth();
  if (!session?.user) {
    return { error: jsonError("Unauthorized", 401) as NextResponse };
  }
  if (roles && !roles.includes(session.user.role)) {
    return { error: jsonError("Forbidden", 403) as NextResponse };
  }
  return { session };
}

export function applyRateLimit(key: string, limit = 40) {
  const result = rateLimit(key, limit);
  if (!result.ok) {
    return jsonError("Too many requests. Try again shortly.", 429);
  }
  return null;
}
