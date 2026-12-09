import { AppShell } from "@/components/shell";

export const dynamic = "force-dynamic";

export default function AgencyLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}