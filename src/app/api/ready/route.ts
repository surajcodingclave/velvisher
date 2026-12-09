import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const hasMongo = Boolean(process.env.MONGODB_URI);
  const hasAuth = Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET);
  const mongoLooksLocal =
    hasMongo && /localhost|127\.0\.0\.1/i.test(process.env.MONGODB_URI || "");

  let mongo = "not tested";
  if (hasMongo && !mongoLooksLocal) {
    try {
      await connectDB();
      mongo = "connected";
    } catch (err) {
      const raw = err instanceof Error ? err.message : "connection failed";
      mongo = raw.replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, "mongodb$1://***@");
    }
  } else if (mongoLooksLocal) {
    mongo = "localhost URI cannot work on Vercel";
  } else {
    mongo = "MONGODB_URI missing on this Vercel deployment";
  }

  return NextResponse.json({
    ok: hasMongo && hasAuth && mongo === "connected",
    vercel: Boolean(process.env.VERCEL),
    env: {
      MONGODB_URI: hasMongo
        ? mongoLooksLocal
          ? "localhost (will fail on Vercel)"
          : "set"
        : "missing",
      AUTH_SECRET: hasAuth ? "set" : "missing",
      AUTH_URL: process.env.AUTH_URL || process.env.NEXTAUTH_URL || "not set",
    },
    mongo,
  });
}
