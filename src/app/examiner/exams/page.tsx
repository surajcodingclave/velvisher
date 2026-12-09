"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

type Exam = {
  _id: string;
  title: string;
  subject: string;
  code: string;
  status: string;
  scheduledAt?: string;
  totalMarks: number;
};

export default function ExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    subject: "",
    code: "",
    durationMinutes: 180,
    totalMarks: 100,
    instructions:
      "Read all questions carefully. Attempt all sections. Mobile devices are prohibited.",
  });

  async function load() {
    const res = await fetch("/api/exams");
    const data = await res.json();
    setExams(data.exams || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function createExam(e: FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create exam");
      return;
    }
    setOpen(false);
    setForm((f) => ({ ...f, title: "", subject: "", code: "" }));
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
            Exam workspace
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Create exams, extract questions with AI, generate PDFs, and schedule
            center release.
          </p>
        </div>
        <Button onClick={() => setOpen((v) => !v)}>
          {open ? "Close form" : "New exam"}
        </Button>
      </div>

      {open && (
        <form onSubmit={createExam} className="surface grid gap-4 p-6 md:grid-cols-2">
          <div>
            <Label>Title</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Subject</Label>
            <Input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Paper code</Label>
            <Input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Duration (minutes)</Label>
            <Input
              type="number"
              value={form.durationMinutes}
              onChange={(e) =>
                setForm({ ...form, durationMinutes: Number(e.target.value) })
              }
              required
            />
          </div>
          <div className="md:col-span-2">
            <Label>Instructions</Label>
            <Input
              value={form.instructions}
              onChange={(e) =>
                setForm({ ...form, instructions: e.target.value })
              }
            />
          </div>
          {error && <p className="text-sm text-red-700 md:col-span-2">{error}</p>}
          <div className="md:col-span-2">
            <Button type="submit">Create exam</Button>
          </div>
        </form>
      )}

      <div className="grid gap-3">
        {exams.map((exam) => (
          <Link
            key={exam._id}
            href={`/examiner/exams/${exam._id}`}
            className="surface block p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-[var(--ink)]">{exam.title}</p>
                <p className="text-sm text-[var(--muted)]">
                  {exam.subject} · {exam.code} · {exam.totalMarks} marks
                </p>
              </div>
              <div className="text-sm">
                <span className="rounded-full bg-[var(--ink)] px-3 py-1 text-xs text-white">
                  {exam.status}
                </span>
                {exam.scheduledAt && (
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    {formatDateTime(exam.scheduledAt)}
                  </p>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
