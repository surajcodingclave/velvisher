import bcrypt from "bcryptjs";
import { Center } from "@/models/Center";
import { User } from "@/models/User";

let seeded = false;

export async function ensureDemoUsers() {
  if (seeded) return;
  const count = await User.countDocuments();
  if (count > 0) {
    seeded = true;
    return;
  }

  const centers = await Center.insertMany([
    {
      name: "North Campus Hall",
      code: "NTH-01",
      city: "Delhi",
      address: "Block A, North Campus",
      capacity: 320,
    },
  ]);

  const passwordHash = await bcrypt.hash("Exam@12345", 12);
  await User.insertMany([
    {
      name: "Lead Examiner",
      email: "examiner@velvisher.local",
      passwordHash,
      role: "EXAMINER",
    },
    {
      name: "North Center Officer",
      email: "center@velvisher.local",
      passwordHash,
      role: "CENTER",
      centerId: centers[0]._id,
    },
    {
      name: "System Admin",
      email: "admin@velvisher.local",
      passwordHash,
      role: "ADMIN",
    },
  ]);
  seeded = true;
}
