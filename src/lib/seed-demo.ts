import bcrypt from "bcryptjs";
import { Center } from "@/models/Center";
import { User } from "@/models/User";

export async function ensureDemoUsers() {
  const passwordHash = await bcrypt.hash("Exam@12345", 12);

  let center = await Center.findOne({ code: "NTH-01" });
  if (!center) {
    center = await Center.create({
      name: "North Campus Hall",
      code: "NTH-01",
      city: "Delhi",
      address: "Block A, North Campus",
      capacity: 320,
    });
  }

  const accounts = [
    {
      name: "Lead Examiner",
      email: "examiner@velvisher.local",
      role: "EXAMINER" as const,
      centerId: undefined,
    },
    {
      name: "North Center Officer",
      email: "center@velvisher.local",
      role: "CENTER" as const,
      centerId: center._id,
    },
    {
      name: "System Admin",
      email: "admin@velvisher.local",
      role: "ADMIN" as const,
      centerId: undefined,
    },
  ];

  for (const account of accounts) {
    await User.findOneAndUpdate(
      { email: account.email },
      {
        $set: {
          name: account.name,
          passwordHash,
          role: account.role,
          isActive: true,
          ...(account.centerId ? { centerId: account.centerId } : {}),
        },
      },
      { upsert: true }
    );
  }
}
