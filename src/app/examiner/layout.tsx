import { AppShell } from "@/components/shell";

export default function ExaminerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
