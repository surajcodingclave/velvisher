import { AppShell } from "@/components/shell";

export default function CenterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
