import { spawn } from "child_process";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { Center } from "../src/models/Center";
import { User } from "../src/models/User";

async function seed(uri: string) {
  await mongoose.connect(uri);
  const userCount = await User.countDocuments();
  if (userCount === 0) {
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
    console.log("Seeded demo users and centers");
  } else {
    console.log("Database already seeded");
  }
  await mongoose.disconnect();
}

async function main() {
  console.log("Starting in-memory MongoDB...");
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri("velvisher-ems");
  process.env.MONGODB_URI = uri;

  await seed(uri);

  console.log("MongoDB ready:", uri);
  console.log("Starting Next.js...");

  const child = spawn("npx", ["next", "dev"], {
    stdio: "inherit",
    shell: true,
    env: {
      ...process.env,
      MONGODB_URI: uri,
      AUTH_SECRET:
        process.env.AUTH_SECRET ||
        "velvisher-dev-auth-secret-change-in-production-32chars",
      AUTH_URL: process.env.AUTH_URL || "http://localhost:3000",
      PAPER_TOKEN_SECRET:
        process.env.PAPER_TOKEN_SECRET ||
        "velvisher-paper-token-secret-change-me-32chars",
      CRON_SECRET: process.env.CRON_SECRET || "velvisher-cron-secret-dev",
    },
  });

  const shutdown = async () => {
    child.kill("SIGTERM");
    await mongo.stop();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  child.on("exit", async (code) => {
    await mongo.stop();
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
