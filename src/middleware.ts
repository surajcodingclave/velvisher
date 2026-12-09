import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

function matchesPath(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isCenterAccount(token: { role?: unknown; email?: unknown }) {
  const role = String(token.role || "");
  if (role === "EXAMINER" || role === "ADMIN") return false;
  if (role === "CENTER") return true;
  const email = String(token.email || "").toLowerCase();
  return email.includes("center@") || email.endsWith("@center.velvisher.local");
}

function legacyPath(pathname: string) {
  if (pathname === "/dashboard" || pathname === "/admin" || pathname === "/admin/security") {
    return "/agency";
  }
  if (pathname === "/examiner/exams") return "/agency/exams";
  const examDetail = pathname.match(/^\/examiner\/exams\/([^/]+)$/);
  if (examDetail) return `/agency/exams/${examDetail[1]}/questions`;
  if (pathname.startsWith("/examiner/")) {
    return pathname.replace(/^\/examiner/, "/agency");
  }
  return null;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const legacy = legacyPath(pathname);
  if (legacy) return NextResponse.redirect(new URL(legacy, req.url));

  const needsAuth =
    matchesPath(pathname, "/agency") ||
    matchesPath(pathname, "/centers") ||
    matchesPath(pathname, "/dashboard") ||
    matchesPath(pathname, "/examiner") ||
    matchesPath(pathname, "/center") ||
    matchesPath(pathname, "/admin");
  if (!needsAuth) return NextResponse.next();

  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  const secure = req.nextUrl.protocol === "https:";
  const cookieName = secure
    ? "__Secure-authjs.session-token"
    : "authjs.session-token";
  let token = null;
  try {
    token = await getToken({ req, secret, cookieName, salt: cookieName });
  } catch {
    token = null;
  }

  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const centerUser = isCenterAccount(token);

  if (matchesPath(pathname, "/centers") || pathname === "/admin/centers") {
    return NextResponse.redirect(
      new URL(centerUser ? "/center/papers" : "/agency/centers", req.url)
    );
  }

  const onCenterPanel = matchesPath(pathname, "/center");
  const onAgencyPanel =
    matchesPath(pathname, "/agency") ||
    matchesPath(pathname, "/dashboard") ||
    matchesPath(pathname, "/examiner") ||
    matchesPath(pathname, "/admin");

  if (centerUser && onAgencyPanel) {
    return NextResponse.redirect(new URL("/center/papers", req.url));
  }

  if (!centerUser && onCenterPanel) {
    return NextResponse.redirect(new URL("/agency", req.url));
  }

  const response = NextResponse.next();
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export const config = {
  matcher: [
    "/agency",
    "/agency/:path*",
    "/centers",
    "/centers/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/examiner/:path*",
    "/center",
    "/center/:path*",
    "/admin",
    "/admin/:path*",
  ],
};
