import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AppShell } from "@/components/shell";

export const dynamic = "force-dynamic";

export default async function CenterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  const role = session.user.role;
  const email = session.user.email?.toLowerCase() || "";
  const isCenter =
    role === "CENTER" ||
    Boolean(session.user.centerId) ||
    email.includes("center@") ||
    email.endsWith("@center.velvisher.local");
  if (!isCenter && (role === "EXAMINER" || role === "ADMIN")) {
    redirect("/agency");
  }
  return <AppShell>{children}</AppShell>;
}
