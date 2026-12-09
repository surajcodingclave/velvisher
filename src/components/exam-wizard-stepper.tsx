"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

const STEPS = [
  { slug: "details", label: "Exam & schedule", path: () => `/agency/exams/new` },
  {
    slug: "questions",
    label: "Questions",
    path: (id: string) => `/agency/exams/${id}/questions`,
  },
  {
    slug: "paper",
    label: "PDF paper",
    path: (id: string) => `/agency/exams/${id}/paper`,
  },
  {
    slug: "distribute",
    label: "Centers",
    path: (id: string) => `/agency/exams/${id}/distribute`,
  },
] as const;

export type WizardStep = (typeof STEPS)[number]["slug"];

export function ExamWizardStepper({
  examId,
  current,
  questionsHref,
}: {
  examId?: string;
  current: WizardStep;
  questionsHref?: string;
}) {
  const currentIndex = STEPS.findIndex((s) => s.slug === current);

  return (
    <ol className="grid gap-2 sm:grid-cols-4">
      {STEPS.map((step, index) => {
        const done = index < currentIndex;
        const active = step.slug === current;
        const disabled = !examId && step.slug !== "details";
        const href = !examId
          ? "/agency/exams/new"
          : step.slug === "questions" && questionsHref
            ? questionsHref
            : step.path(examId);
        const node = (
          <div
            className={cn(
              "flex items-center gap-3 rounded-[14px] border px-3 py-3 transition",
              active && "border-[#4f6ef7] bg-[#eceefe]",
              done && !active && "border-[#dbe7ff] bg-white",
              !active && !done && "border-[#e6eaf2] bg-white",
              disabled && "pointer-events-none opacity-45"
            )}
          >
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                active && "bg-[#4f6ef7] text-white",
                done && !active && "bg-[#101A30] text-white",
                !active && !done && "bg-[#f1f5f9] text-[#64748b]"
              )}
            >
              {done ? <Check size={14} /> : index + 1}
            </span>
            <span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#94a3b8]">
                Step {index + 1}
              </span>
              <span className="block text-sm font-semibold text-[#0f172a]">
                {step.label}
              </span>
            </span>
          </div>
        );
        return (
          <li key={step.slug}>
            {disabled ? node : <Link href={href}>{node}</Link>}
          </li>
        );
      })}
    </ol>
  );
}
