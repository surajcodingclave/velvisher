import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const protectedPrefixes = ["/agency", "/centers", "/dashboard", "/examiner", "/center", "/admin"];

function legacyPath(pathname: string) {
  if (pathname === "/dashboard" || pathname === "/admin" || pathname === "/admin/security") {
    return "/agency";
  }
  if (pathname === "/admin/centers") return "/centers";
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

  const needsAuth = protectedPrefixes.some((p) => pathname.startsWith(p));
  if (!needsAuth) return NextResponse.next();

  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  const cookieNames = [
    "__Secure-authjs.session-token",
    "authjs.session-token",
    "__Secure-next-auth.session-token",
    "next-auth.session-token",
  ];
  let token = null;
  for (const cookieName of cookieNames) {
    try {
      token = await getToken({
        req,
        secret,
        cookieName,
        salt: cookieName,
      });
      if (token) break;
    } catch {
      token = null;
    }
  }

  if (!token) {
    const login = new URL("/login", req.url);
    login.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(login);
  }

  const role = token.role as string;

  if (role === "CENTER") {
    const onCenterHome =
      pathname === "/center/papers" || pathname.startsWith("/center/");
    if (!onCenterHome) {
      return NextResponse.redirect(new URL("/center/papers", req.url));
    }
  } else if (pathname.startsWith("/center")) {
    return NextResponse.redirect(new URL("/centers", req.url));
  }

  if (pathname.startsWith("/agency") && !["ADMIN", "EXAMINER"].includes(role)) {
    return NextResponse.redirect(new URL("/center/papers", req.url));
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
    "/center/:path*",
    "/admin",
    "/admin/:path*",
  ],
};