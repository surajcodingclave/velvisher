import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { jsonError, requireSession } from "@/lib/api";
import { Center } from "@/models/Center";
import { User } from "@/models/User";
import { Distribution } from "@/models/Distribution";
import { writeAudit } from "@/lib/security/audit";
import {
  centerLoginEmail,
  generateCenterPassword,
} from "@/lib/center-credentials";

const updateSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  code: z.string().min(2).max(20).optional(),
  city: z.string().min(2).max(80).optional(),
  state: z.string().max(80).optional(),
  pincode: z.string().max(12).optional(),
  address: z.string().min(5).max(300).optional(),
  capacity: z.number().int().min(1).max(50000).optional(),
  contactName: z.string().max(120).optional(),
  phone: z.string().max(20).optional(),
  email: z.string().email().optional().or(z.literal("")),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const authResult = await requireSession(["ADMIN", "EXAMINER"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;

  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input");
  }

  await connectDB();
  const center = await Center.findById(id);
  if (!center) return jsonError("Center not found", 404);

  const patch = parsed.data;
  if (patch.name) center.name = patch.name;
  if (patch.code) center.code = patch.code.toUpperCase();
  if (patch.city) center.city = patch.city;
  if (patch.state !== undefined) center.state = patch.state;
  if (patch.pincode !== undefined) center.pincode = patch.pincode;
  if (patch.address) center.address = patch.address;
  if (patch.capacity) center.capacity = patch.capacity;
  if (patch.contactName !== undefined) center.contactName = patch.contactName;
  if (patch.phone !== undefined) center.phone = patch.phone;
  if (patch.email !== undefined) center.email = patch.email;

  await center.save();

  const officer = await User.findOne({ centerId: center._id, role: "CENTER" });
  if (officer) {
    officer.name = center.contactName || center.name;
    if (center.email) officer.email = center.email.toLowerCase();
    await officer.save();
  }

  await writeAudit({
    actorId: session.user.id,
    action: "CENTER_UPDATED",
    entityType: "Center",
    entityId: id,
  });

  return NextResponse.json({ center });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const authResult = await requireSession(["ADMIN", "EXAMINER"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;
  const { id } = await params;

  await connectDB();
  const center = await Center.findById(id);
  if (!center) return jsonError("Center not found", 404);

  await Promise.all([
    User.deleteMany({ centerId: center._id, role: "CENTER" }),
    Distribution.deleteMany({ centerId: center._id }),
    Center.deleteOne({ _id: center._id }),
  ]);

  await writeAudit({
    actorId: session.user.id,
    action: "CENTER_DELETED",
    entityType: "Center",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest, { params }: Params) {
  const authResult = await requireSession(["ADMIN", "EXAMINER"]);
  if (authResult.error) return authResult.error;
  const { session } = authResult;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  if (body?.action !== "reset-credentials") {
    return jsonError("Unsupported action");
  }

  await connectDB();
  const center = await Center.findById(id);
  if (!center) return jsonError("Center not found", 404);

  const loginId = centerLoginEmail(center.code, center.email);
  const password = generateCenterPassword();
  const passwordHash = await bcrypt.hash(password, 12);

  let officer = await User.findOne({ centerId: center._id, role: "CENTER" });
  if (officer) {
    officer.email = loginId;
    officer.passwordHash = passwordHash;
    officer.name = center.contactName || center.name;
    officer.isActive = true;
    await officer.save();
  } else {
    officer = await User.create({
      name: center.contactName || center.name,
      email: loginId,
      passwordHash,
      role: "CENTER",
      centerId: center._id,
    });
  }

  await writeAudit({
    actorId: session.user.id,
    action: "CENTER_CREDENTIALS_RESET",
    entityType: "Center",
    entityId: id,
  });

  return NextResponse.json({
    credentials: {
      loginId,
      password,
      centerCode: center.code,
    },
  });
}
