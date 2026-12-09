import { NextRequest, NextResponse } from "next/server";
import { releaseDueDistributions } from "@/lib/distributor";
import { jsonError } from "@/lib/api";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return jsonError("Unauthorized cron request", 401);
  }

  const result = await releaseDueDistributions();
  return NextResponse.json({ ok: true, ...result });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
