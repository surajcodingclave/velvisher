import { randomBytes } from "crypto";

export function generateCenterPassword() {
  return `Ctr@${randomBytes(4).toString("hex")}`;
}

export function centerLoginEmail(code: string, email?: string) {
  if (email?.includes("@")) return email.toLowerCase();
  const slug = code.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `${slug}@center.velvisher.local`;
}
