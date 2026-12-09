import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { ensureDemoUsers } from "@/lib/seed-demo";
import { User } from "@/models/User";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().min(3),
  password: z.string().min(6),
});

const sessionCookie =
  process.env.VERCEL === "1"
    ? "__Secure-authjs.session-token"
    : "authjs.session-token";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  cookies: {
    sessionToken: {
      name: sessionCookie,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.VERCEL === "1",
      },
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        try {
          await connectDB();
          await ensureDemoUsers();
          const user = await User.findOne({
            email: parsed.data.email.toLowerCase(),
            isActive: true,
          });
          if (!user) return null;

          const valid = await bcrypt.compare(
            parsed.data.password,
            user.passwordHash
          );
          if (!valid) return null;

          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
            centerId: user.centerId ? user.centerId.toString() : null,
          };
        } catch (err) {
          console.error("LOGIN_FAILED", err);
          throw err;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
        token.centerId = user.centerId ?? null;
      }
      if (!token.role && token.email) {
        const email = String(token.email).toLowerCase();
        token.role =
          email.includes("center@") || email.endsWith("@center.velvisher.local")
            ? "CENTER"
            : "EXAMINER";
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.centerId = token.centerId ?? null;
      return session;
    },
    async redirect({ url, baseUrl }) {
      const dest = url.startsWith("/") ? `${baseUrl}${url}` : url;
      try {
        const parsed = new URL(dest);
        if (parsed.origin !== new URL(baseUrl).origin) return baseUrl;
        return parsed.toString();
      } catch {
        return baseUrl;
      }
    },
  },
});
