"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { EXAM_TYPE_LABELS, questionsPath, type ExamType } from "@/lib/exam-types";

function toLocalInput(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTime() - date.getTimezoneOffset() * 60_000;
  return new Date(offset).toISOString().slice(0, 16);
}

export default function EditExamPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const examId = params.id;
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState({
    examType: "QA" as ExamType,
    agencyName: "",
    title: "",
    subject: "",
    code: "",
    academicYear: "",
    semester: "",
    session: "",
    examDateLabel: "",
    scheduledAt: "",
    releaseAt: "",
    durationMinutes: 180,
    totalMarks: 100,
    instructions: "",
  });

  useEffect(() => {
    fetch(`/api/exams/${examId}`)
      .then((r) => r.json())
      .then((data) => {
        const exam = data.exam;
        if (!exam) {
          setError("Exam not found");
          return;
        }
        setForm({
          examType: exam.examType === "MCQ" ? "MCQ" : "QA",
          agencyName: exam.agencyName || "",
          title: exam.title || "",
          subject: exam.subject || "",
          code: exam.code || "",
          academicYear: exam.academicYear || "",
          semester: exam.semester || "",
          session: exam.session || "",
          examDateLabel: exam.examDateLabel || "",
          scheduledAt: toLocalInput(exam.scheduledAt),
          releaseAt: toLocalInput(exam.releaseAt),
          durationMinutes: exam.durationMinutes || 180,
          totalMarks: exam.totalMarks || 100,
          instructions: exam.instructions || "",
        });
        setReady(true);
      })
      .catch(() => setError("Could not load exam"));
  }, [examId]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch(`/api/exams/${examId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        scheduledAt: form.scheduledAt
          ? new Date(form.scheduledAt).toISOString()
          : null,
        releaseAt: form.releaseAt ? new Date(form.releaseAt).toISOString() : null,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Could not save exam");
      return;
    }
    router.push(questionsPath(examId, form.examType));
  }

  if (!ready && !error) {
    return <p className="text-sm text-gray-500">Loading exam...</p>;
  }

  return (
    <div className="w-full space-y-6 fade-up">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[#0f172a]">Edit exam</h1>
        <p className="mt-1 text-sm text-[#64748b]">
          Update schedule and paper details, then save.
        </p>
      </div>

      <form onSubmit={onSubmit} className="card space-y-6 p-6 sm:p-8">
        <div>
          <Label>Examination type</Label>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {(["MCQ", "QA"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setForm({ ...form, examType: type })}
                className={`rounded-[12px] border p-3 text-left text-sm ${
                  form.examType === type
                    ? "border-[#4f6ef7] bg-[#eef2ff]"
                    : "border-[#e6eaf2] bg-white"
                }`}
              >
                {EXAM_TYPE_LABELS[type]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <Label>Exam agency name</Label>
            <Input
              value={form.agencyName}
              onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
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
            <Label>Exam title</Label>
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
            <Label>Academic year</Label>
            <Input
              value={form.academicYear}
              onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
            />
          </div>
          <div>
            <Label>Semester</Label>
            <Input
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
            />
          </div>
          <div>
            <Label>Session</Label>
            <Input
              value={form.session}
              onChange={(e) => setForm({ ...form, session: e.target.value })}
            />
          </div>
          <div>
            <Label>Exam date label</Label>
            <Input
              value={form.examDateLabel}
              onChange={(e) => setForm({ ...form, examDateLabel: e.target.value })}
            />
          </div>
          <div>
            <Label>Exam start</Label>
            <Input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
            />
          </div>
          <div>
            <Label>Paper release time</Label>
            <Input
              type="datetime-local"
              value={form.releaseAt}
              onChange={(e) => setForm({ ...form, releaseAt: e.target.value })}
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
          <div>
            <Label>Maximum marks</Label>
            <Input
              type="number"
              value={form.totalMarks}
              onChange={(e) =>
                setForm({ ...form, totalMarks: Number(e.target.value) })
              }
              required
            />
          </div>
        </div>

        <div>
          <Label>Instructions</Label>
          <Textarea
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
          />
        </div>

        {error && (
          <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="flex justify-between gap-3">
          <Link href="/agency/exams">
            <Button type="button" variant="secondary">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
