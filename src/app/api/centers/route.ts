import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { applyRateLimit, jsonError, requireSession } from "@/lib/api";
import { Center } from "@/models/Center";
import { User } from "@/models/User";
import { writeAudit } from "@/lib/security/audit";
import {
  centerLoginEmail,
  generateCenterPassword,
} from "@/lib/center-credentials";
import { ensureDemoCenters } from "@/lib/seed-demo";

const createSchema = z.object({
  name: z.string().min(2).max(160),
  code: z.string().min(2).max(20),
  city: z.string().min(2).max(80),
  state: z.string().max(80).optional(),
  pincode: z.string().max(12).optional(),
  address: z.string().min(5).max(300),
  capacity: z.number().int().min(1).max(50000),
  contactName: z.string().min(2).max(120),
  phone: z.string().min(8).max(20),
  email: z.string().email().optional().or(z.literal("")),
});

export async function GET(req: NextRequest) {
  try {
    const limited = applyRateLimit(
      `centers:${req.headers.get("x-forwarded-for") || "local"}`
    );
    if (limited) return limited;

    const authResult = await requireSession(["ADMIN", "EXAMINER"], req);
    if (authResult.error) return authResult.error;

    await connectDB();
    try {
      await ensureDemoCenters();
    } catch (seedError) {
      console.error("CENTER_SEED_FAILED", seedError);
    }

    const centers = await Center.find({}).sort({ name: 1 }).lean();
    const users = await User.find({
      role: "CENTER",
      centerId: { $in: centers.map((c) => c._id) },
    })
      .select("email centerId")
      .lean();

    const loginMap = new Map(users.map((u) => [String(u.centerId), u.email]));

    return NextResponse.json({
      centers: centers.map((center) => ({
        _id: String(center._id),
        name: center.name,
        code: center.code,
        city: center.city,
        state: center.state || "",
        pincode: center.pincode || "",
        address: center.address,
        capacity: center.capacity,
        contactName: center.contactName || "",
        phone: center.phone || "",
        email: center.email || "",
        loginId: loginMap.get(String(center._id)) || center.email || "",
      })),
    });
  } catch (error) {
    console.error("CENTERS_GET_FAILED", error);
    return jsonError("Could not load centers", 500);
  }
}

export async function POST(req: NextRequest) {
  const authResult = await requireSession(["ADMIN", "EXAMINER"], req);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input");
  }

  await connectDB();

  const code = parsed.data.code.toUpperCase();
  const exists = await Center.findOne({ code });
  if (exists) return jsonError("Center code already exists", 409);

  const loginId = centerLoginEmail(code, parsed.data.email);
  const taken = await User.findOne({ email: loginId });
  if (taken) return jsonError("A login ID with this email already exists", 409);

  const center = await Center.create({
    name: parsed.data.name,
    code,
    city: parsed.data.city,
    state: parsed.data.state || "",
    pincode: parsed.data.pincode || "",
    address: parsed.data.address,
    capacity: parsed.data.capacity,
    contactName: parsed.data.contactName,
    phone: parsed.data.phone,
    email: parsed.data.email || loginId,
  });

  const password = generateCenterPassword();
  await User.create({
    name: parsed.data.contactName,
    email: loginId,
    passwordHash: await bcrypt.hash(password, 8),
    role: "CENTER",
    centerId: center._id,
  });

  await writeAudit({
    actorId: session.user.id,
    action: "CENTER_CREATED",
    entityType: "Center",
    entityId: center._id.toString(),
    meta: { loginId },
  });

  return NextResponse.json(
    {
      center,
      credentials: {
        loginId,
        password,
        centerCode: code,
      },
    },
    { status: 201 }
  );
}
