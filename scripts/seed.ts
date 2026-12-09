import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Center } from "../src/models/Center";
import { User } from "../src/models/User";

async function main() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/velvisher-ems";
  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  await Promise.all([User.deleteMany({}), Center.deleteMany({})]);

  const centers = await Center.insertMany([
    {
      name: "North Campus Hall",
      code: "NTH-01",
      city: "Delhi",
      address: "Block A, North Campus",
      capacity: 320,
    },
    {
      name: "Central Evaluation Center",
      code: "CEC-02",
      city: "Mumbai",
      address: "Andheri East, Sector 7",
      capacity: 450,
    },
    {
      name: "South Tech Center",
      code: "STC-03",
      city: "Bengaluru",
      address: "Electronic City Phase 1",
      capacity: 280,
    },
  ]);

  const passwordHash = await bcrypt.hash("Exam@12345", 12);

  await User.insertMany([
    {
      name: "System Admin",
      email: "admin@velvisher.local",
      passwordHash,
      role: "ADMIN",
    },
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
  ]);

  console.log("Seed complete");
  console.log("Accounts:");
  console.log("  admin@velvisher.local / Exam@12345");
  console.log("  examiner@velvisher.local / Exam@12345");
  console.log("  center@velvisher.local / Exam@12345");
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
