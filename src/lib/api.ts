import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User, type Role } from "@/models/User";
import { rateLimit } from "@/lib/security/rate-limit";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function roleForEmail(email: string) {
  await connectDB();
  const user = await User.findOne({ email: email.toLowerCase() })
    .select("role centerId name")
    .lean();
  if (!user) return null;
  return {
    role: user.role as Role,
    centerId: user.centerId ? String(user.centerId) : null,
    name: user.name,
  };
}

export async function requireSession(roles?: Role[], req?: NextRequest) {
  const current = await auth();
  let user = current?.user;

  if ((!user || !user.role) && req) {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    const secure = req.nextUrl.protocol === "https:";
    const cookieName = secure
      ? "__Secure-authjs.session-token"
      : "authjs.session-token";
    const token = await getToken({ req, secret, cookieName, salt: cookieName }).catch(
      () => null
    );
    if (token) {
      const email = String(token.email || user?.email || "").toLowerCase();
      const saved = email && !token.role ? await roleForEmail(email) : null;
      user = {
        id: String(token.id || token.sub || user?.id || ""),
        name: String(token.name || saved?.name || user?.name || ""),
        email,
        role: (token.role as Role) || saved?.role || user?.role,
        centerId: token.centerId
          ? String(token.centerId)
          : saved?.centerId || user?.centerId || null,
      };
    }
  }

  if (user?.email && !user.role) {
    const saved = await roleForEmail(user.email);
    if (saved) {
      user = { ...user, role: saved.role, centerId: saved.centerId };
    } else {
      const email = user.email.toLowerCase();
      const looksCenter =
        email.includes("center@") || email.endsWith("@center.velvisher.local");
      user = {
        ...user,
        role: looksCenter ? "CENTER" : "EXAMINER",
      };
    }
  }

  if (!user?.email) {
    return { error: jsonError("Unauthorized", 401) as NextResponse };
  }
  if (!user.role) {
    user = { ...user, role: "EXAMINER" };
  }
  if (roles && !roles.includes(user.role)) {
    return { error: jsonError("Forbidden", 403) as NextResponse };
  }
  return {
    session: {
      ...current,
      user,
      expires: current?.expires || "",
    },
  };
}

export function applyRateLimit(key: string, limit = 40) {
  const result = rateLimit(key, limit);
  if (!result.ok) {
    return jsonError("Too many requests. Try again shortly.", 429);
  }
  return null;
}
