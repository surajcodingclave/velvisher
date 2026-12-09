"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import Link from "next/link";
import { Building2, ClipboardList, Eye, EyeOff } from "lucide-react";

const ACCOUNTS = [
  {
    role: "Agency",
    email: "examiner@velvisher.local",
    password: "Exam@12345",
    icon: ClipboardList,
  },
  {
    role: "Center",
    email: "center@velvisher.local",
    password: "Exam@12345",
    icon: Building2,
  },
];

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("examiner@velvisher.local");
  const [password, setPassword] = useState("Exam@12345");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(() =>
    params.get("error") === "Configuration"
      ? "Server is missing AUTH_SECRET or MONGODB_URI. Add both in Vercel Environment Variables, then redeploy."
      : ""
  );
  const [loading, setLoading] = useState(false);
  const [activeRole, setActiveRole] = useState("Agency");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);
    if (res?.error) {
      setError(
        res.error === "Configuration"
          ? "Server is missing AUTH_SECRET or MONGODB_URI. Add both in Vercel Environment Variables, then redeploy."
          : "Invalid credentials or inactive account."
      );
      return;
    }

    const fallback = email.includes("center@") ? "/centers" : "/agency";
    router.push(params.get("callbackUrl") || fallback);
    router.refresh();
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#101A30] px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(79,110,247,0.28),transparent_36%),radial-gradient(circle_at_80%_80%,rgba(79,110,247,0.18),transparent_40%)]" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative w-full max-w-[440px]"
      >
        <div className="mb-7 text-center">
          <Link href="/" className="inline-flex flex-col items-center gap-3">
            <img
              src="/velvisher-logo.svg"
              alt="VELVISHER logo"
              width={64}
              height={64}
              className="h-16 w-16"
            />
            <span>
              <span className="block text-xl font-semibold tracking-wide text-white">
                VELVISHER
              </span>
              <span className="mt-1 block text-sm text-[#c9d3ea]">
                Examination Agency
              </span>
            </span>
          </Link>
        </div>

        <div className="rounded-[16px] border border-white/10 bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.25)] sm:p-8">
          <h1 className="text-lg font-semibold text-[#0f172a]">Sign in</h1>
          <p className="mt-1 text-sm text-[#64748b]">
            Access the VELVISHER examination workspace.
          </p>

          <div className="my-5 grid grid-cols-2 gap-2">
            {ACCOUNTS.map((account) => {
              const Icon = account.icon;
              const active = activeRole === account.role;
              return (
                <button
                  key={account.role}
                  type="button"
                  onClick={() => {
                    setActiveRole(account.role);
                    setEmail(account.email);
                    setPassword(account.password);
                    setError("");
                  }}
                  className={`rounded-[12px] border px-2 py-2.5 text-center transition ${
                    active
                      ? "border-[#4f6ef7] bg-[#eceefe] text-[#4f6ef7]"
                      : "border-[#e6eaf2] bg-white text-[#64748b] hover:border-[#4f6ef7]/40"
                  }`}
                >
                  <Icon size={16} className="mx-auto mb-1" />
                  <span className="block text-xs font-semibold">{account.role}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#4f6ef7]"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </motion.p>
            )}
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Signing in..." : "Continue"}
            </Button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
