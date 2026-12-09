import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  READY: "bg-indigo-50 text-indigo-700",
  SCHEDULED: "bg-blue-50 text-blue-700",
  DISTRIBUTED: "bg-violet-50 text-violet-700",
  LIVE: "bg-emerald-50 text-emerald-700",
  CLOSED: "bg-slate-100 text-slate-500",
  RELEASED: "bg-emerald-50 text-emerald-700",
  DOWNLOADED: "bg-blue-50 text-blue-700",
  PENDING: "bg-amber-50 text-amber-700",
  QUEUED: "bg-sky-50 text-sky-700",
  FAILED: "bg-red-50 text-red-700",
};

export function Badge({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone?: string;
}) {
  const key = String(tone || children || "").toUpperCase();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        styles[key] || "bg-[#eceefe] text-[#4f6ef7]"
      )}
    >
      {children}
    </span>
  );
}
