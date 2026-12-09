import { createHash, randomBytes } from "crypto";
import { SignJWT, jwtVerify } from "jose";

function getSecret() {
  const secret = process.env.PAPER_TOKEN_SECRET || process.env.AUTH_SECRET;
  if (!secret) throw new Error("Missing PAPER_TOKEN_SECRET");
  return new TextEncoder().encode(secret);
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createOpaqueToken() {
  return randomBytes(32).toString("base64url");
}

export async function signPaperAccessToken(payload: {
  examId: string;
  centerId: string;
  distributionId: string;
}) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getSecret());
}

export async function verifyPaperAccessToken(token: string) {
  const { payload } = await jwtVerify(token, getSecret());
  return payload as {
    examId: string;
    centerId: string;
    distributionId: string;
  };
}
