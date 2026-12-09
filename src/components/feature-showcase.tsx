import {
  Sparkles,
  FileBadge,
  CalendarClock,
  Building2,
  Shield,
  Radio,
} from "lucide-react";
import { Card } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI question structuring",
    description:
      "Paste examiner drafts and auto-build MCQ, short, and long questions with marks.",
  },
  {
    icon: FileBadge,
    title: "Interactive PDF papers",
    description:
      "Candidate fields, option bubbles, and answer spaces on a print-ready paper.",
  },
  {
    icon: CalendarClock,
    title: "Scheduled release",
    description:
      "Exam date, session, and release time appear on the paper and lock until due.",
  },
  {
    icon: Building2,
    title: "All centers panel",
    description:
      "One directory of centers with sealed vaults and download status per site.",
  },
  {
    icon: Shield,
    title: "Secure distribution",
    description: "Checksums, audit logs, RBAC, and time-locked center downloads.",
  },
  {
    icon: Radio,
    title: "Live status",
    description:
      "Track draft → ready → scheduled → distributed across agency and centers.",
  },
];

export function FeatureShowcase() {
  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {FEATURES.map((item) => (
        <Card key={item.title} className="p-5">
          <item.icon className="mb-3 text-[#4f6ef7]" size={20} strokeWidth={1.75} />
          <h3 className="text-sm font-semibold text-[#0f172a]">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#64748b]">
            {item.description}
          </p>
        </Card>
      ))}
    </section>
  );
}
