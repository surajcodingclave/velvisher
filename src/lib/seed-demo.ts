import bcrypt from "bcryptjs";
import { Center } from "@/models/Center";
import { User } from "@/models/User";

let seeded = false;
let centersReady = false;

const DEMO_CENTERS = [
  {
    name: "North Campus Hall",
    code: "NTH-01",
    city: "Delhi",
    address: "Block A, North Campus",
    capacity: 320,
    contactName: "North Center Officer",
    phone: "9810000001",
  },
  {
    name: "Central Evaluation Center",
    code: "CEC-02",
    city: "Mumbai",
    address: "Andheri East, Sector 7",
    capacity: 450,
    contactName: "Central Desk",
    phone: "9810000002",
  },
  {
    name: "South Tech Center",
    code: "STC-03",
    city: "Bengaluru",
    address: "Electronic City Phase 1",
    capacity: 280,
    contactName: "South Desk",
    phone: "9810000003",
  },
];

export async function ensureDemoCenters() {
  if (centersReady) return;
  const count = await Center.countDocuments();
  if (count > 0) {
    centersReady = true;
    return;
  }

  const created = await Center.insertMany(
    DEMO_CENTERS.map((center) => ({ ...center, isActive: true }))
  );
  const north = created.find((center) => center.code === "NTH-01");
  if (north) {
    await User.updateOne(
      { email: "center@velvisher.local", role: "CENTER" },
      { $set: { centerId: north._id } }
    );
  }
  centersReady = true;
}

export async function ensureDemoUsers() {
  if (seeded) return;

  const existing = await User.findOne({ email: "examiner@velvisher.local" });
  if (existing) {
    await ensureDemoCenters();
    seeded = true;
    return;
  }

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

  const passwordHash = await bcrypt.hash("Exam@12345", 10);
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
      centerId: center._id,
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
