"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ExamWizardStepper } from "@/components/exam-wizard-stepper";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { EXAM_TYPE_LABELS, questionsPath, type ExamType } from "@/lib/exam-types";

export default function NewExamPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    examType: "" as "" | ExamType,
    agencyName: "VELVISHER Exam Agency",
    title: "",
    subject: "",
    code: "",
    academicYear: "2025-26",
    semester: "Even",
    session: "Morning",
    examDateLabel: "",
    scheduledAt: "",
    releaseAt: "",
    durationMinutes: 180,
    totalMarks: 100,
    instructions:
      "Read all questions carefully before answering.\nAttempt all questions in the order given.\nWrite answers clearly within the margins provided.\nMobile phones and electronic devices are not permitted.",
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (form.examType !== "MCQ" && form.examType !== "QA") {
      setError("Select MCQ or Question & answer before continuing.");
      return;
    }
    setLoading(true);
    setError("");

    const payload = {
      ...form,
      scheduledAt: form.scheduledAt
        ? new Date(form.scheduledAt).toISOString()
        : undefined,
      releaseAt: form.releaseAt
        ? new Date(form.releaseAt).toISOString()
        : form.scheduledAt
          ? new Date(form.scheduledAt).toISOString()
          : undefined,
    };

    const res = await fetch("/api/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Could not create exam");
      return;
    }

    router.push(questionsPath(data.exam._id, form.examType));
  }

  return (
    <div className="w-full space-y-6 fade-up">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[#0f172a]">New examination</h1>
        <p className="mt-1 text-sm text-[#64748b]">
          Agency can conduct two exam types: MCQ and Question &amp; answer. Choose one, then add questions in that format.
        </p>
      </div>

      <ExamWizardStepper current="details" />

      <form onSubmit={onSubmit} className="card space-y-6 p-6 sm:p-8">
        <Section title="What exam will the agency conduct?">
          <p className="mb-3 text-sm text-[#64748b]">
            Select one type. The next screen will match this choice.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setForm({ ...form, examType: "MCQ" })}
              className={`rounded-[12px] border p-4 text-left transition ${
                form.examType === "MCQ"
                  ? "border-[#4f6ef7] bg-[#eef2ff] ring-1 ring-[#4f6ef7]"
                  : "border-[#e6eaf2] bg-white hover:border-[#cbd5e1]"
              }`}
            >
              <p className="font-semibold text-[#0f172a]">{EXAM_TYPE_LABELS.MCQ}</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#64748b]">
                <li>1 input for the question</li>
                <li>4 inputs for options A, B, C, D</li>
                <li>Select the correct answer</li>
                <li>Then add the next question</li>
              </ul>
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, examType: "QA" })}
              className={`rounded-[12px] border p-4 text-left transition ${
                form.examType === "QA"
                  ? "border-[#4f6ef7] bg-[#eef2ff] ring-1 ring-[#4f6ef7]"
                  : "border-[#e6eaf2] bg-white hover:border-[#cbd5e1]"
              }`}
            >
              <p className="font-semibold text-[#0f172a]">{EXAM_TYPE_LABELS.QA}</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#64748b]">
                <li>Only 1 input box for the question</li>
                <li>No option fields</li>
                <li>No correct-answer buttons</li>
                <li>Then add the next written question</li>
              </ul>
            </button>
          </div>
        </Section>

        <Section title="Agency & paper identity">
          <Grid>
            <Field label="Exam agency name">
              <Input
                value={form.agencyName}
                onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
                required
              />
            </Field>
            <Field label="Paper code">
              <Input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                required
              />
            </Field>
            <Field label="Exam title">
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </Field>
            <Field label="Subject">
              <Input
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                required
              />
            </Field>
          </Grid>
        </Section>

        <Section title="Schedule (appears on PDF)">
          <Grid>
            <Field label="Academic year">
              <Input
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
              />
            </Field>
            <Field label="Semester">
              <Input
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
              />
            </Field>
            <Field label="Session">
              <Input
                value={form.session}
                onChange={(e) => setForm({ ...form, session: e.target.value })}
              />
            </Field>
            <Field label="Exam date label (optional)">
              <Input
                placeholder="e.g. Monday, 15 December 2025"
                value={form.examDateLabel}
                onChange={(e) => setForm({ ...form, examDateLabel: e.target.value })}
              />
            </Field>
            <Field label="Exam start (datetime)">
              <Input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                required
              />
            </Field>
            <Field label="Paper release time">
              <Input
                type="datetime-local"
                value={form.releaseAt}
                onChange={(e) => setForm({ ...form, releaseAt: e.target.value })}
              />
            </Field>
            <Field label="Duration (minutes)">
              <Input
                type="number"
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm({ ...form, durationMinutes: Number(e.target.value) })
                }
                required
              />
            </Field>
            <Field label="Maximum marks">
              <Input
                type="number"
                value={form.totalMarks}
                onChange={(e) =>
                  setForm({ ...form, totalMarks: Number(e.target.value) })
                }
                required
              />
            </Field>
          </Grid>
        </Section>

        <Section title="Instructions for candidates">
          <Textarea
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            className="min-h-36"
          />
        </Section>

        {error && (
          <p className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <Button
            type="submit"
            size="lg"
            disabled={loading || (form.examType !== "MCQ" && form.examType !== "QA")}
          >
            {loading
              ? "Saving..."
              : form.examType === "MCQ"
                ? "Save & add MCQ questions"
                : form.examType === "QA"
                  ? "Save & add written questions"
                  : "Select exam type to continue"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4f6ef7]">
        {title}
      </h3>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
    </div>
  );
}
