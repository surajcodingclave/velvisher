"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

type Question = {
  order: number;
  type: string;
  text: string;
  options: string[];
  marks: number;
};

type Center = { _id: string; name: string; code: string; city: string };

type ExamDetail = {
  exam: {
    _id: string;
    title: string;
    subject: string;
    code: string;
    status: string;
    instructions: string;
    durationMinutes: number;
    totalMarks: number;
    scheduledAt?: string;
    releaseAt?: string;
    rawQuestionText?: string;
    paperId?: string;
  };
  questions: Question[];
  distributions: Array<{ status: string; centerId: string }>;
};

export default function ExamDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ExamDetail | null>(null);
  const [centers, setCenters] = useState<Center[]>([]);
  const [rawText, setRawText] = useState("");
  const [selectedCenters, setSelectedCenters] = useState<string[]>([]);
  const [scheduledAt, setScheduledAt] = useState("");
  const [releaseAt, setReleaseAt] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");

  async function load() {
    const [examRes, centerRes] = await Promise.all([
      fetch(`/api/exams/${params.id}`),
      fetch("/api/centers"),
    ]);
    const examData = await examRes.json();
    const centerData = await centerRes.json();
    setData(examData);
    setCenters(centerData.centers || []);
    setRawText(examData.exam?.rawQuestionText || sampleQuestions);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const sampleQuestions = useMemo(
    () => `1. Define operating system. [2 marks]
2. Explain the difference between process and thread. [5 marks]
3. Which of the following is a non-preemptive scheduling algorithm?
a) Round Robin
b) FCFS
c) Multilevel Queue
d) Priority Scheduling
[2 marks]
4. Fill in the blank: Virtual memory is managed by the ______. [2 marks]
5. Discuss deadlock prevention techniques with examples. [10 marks]`,
    []
  );

  async function extractQuestions(e: FormEvent) {
    e.preventDefault();
    setBusy("extract");
    setMessage("");
    const res = await fetch(`/api/exams/${params.id}/extract`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rawText }),
    });
    const json = await res.json();
    setBusy("");
    if (!res.ok) {
      setMessage(json.error || "Extraction failed");
      return;
    }
    setMessage(`Extracted ${json.questions.length} questions.`);
    await load();
  }

  async function generatePaper() {
    setBusy("paper");
    setMessage("");
    const res = await fetch(`/api/exams/${params.id}/paper`, { method: "POST" });
    const json = await res.json();
    setBusy("");
    if (!res.ok) {
      setMessage(json.error || "PDF generation failed");
      return;
    }
    setMessage(`PDF generated (v${json.paper.version}).`);
    await load();
  }

  async function scheduleExam(e: FormEvent) {
    e.preventDefault();
    setBusy("schedule");
    setMessage("");
    const res = await fetch(`/api/exams/${params.id}/schedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheduledAt: new Date(scheduledAt).toISOString(),
        releaseAt: releaseAt
          ? new Date(releaseAt).toISOString()
          : new Date(scheduledAt).toISOString(),
        centerIds: selectedCenters,
      }),
    });
    const json = await res.json();
    setBusy("");
    if (!res.ok) {
      setMessage(json.error || "Scheduling failed");
      return;
    }
    setMessage(json.message || "Scheduled successfully");
    await load();
  }

  if (!data?.exam) {
    return <p className="text-sm text-[var(--muted)]">Loading exam...</p>;
  }

  const exam = data.exam;

  return (
    <div className="space-y-6">
      <div className="surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--muted)]">
              {exam.code}
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
              {exam.title}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {exam.subject} · {exam.durationMinutes} min · {exam.totalMarks}{" "}
              marks · {exam.status}
            </p>
            {exam.scheduledAt && (
              <p className="mt-2 text-sm text-[var(--ink)]">
                Scheduled: {formatDateTime(exam.scheduledAt)}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={generatePaper}
              disabled={busy === "paper"}
            >
              {busy === "paper" ? "Generating..." : "Generate PDF"}
            </Button>
            {exam.paperId && (
              <a href={`/api/exams/${exam._id}/paper`}>
                <Button variant="ghost">Download PDF</Button>
              </a>
            )}
          </div>
        </div>
        {message && (
          <p className="mt-4 rounded-lg bg-[var(--accent)]/15 px-3 py-2 text-sm text-[var(--ink)]">
            {message}
          </p>
        )}
      </div>

      <form onSubmit={extractQuestions} className="surface space-y-4 p-6">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-xl">
            1. Examiner questions → AI extraction
          </h3>
          <p className="text-sm text-[var(--muted)]">
            Paste free-form questions. The system structures them into a proper
            paper.
          </p>
        </div>
        <div>
          <Label>Raw questions</Label>
          <Textarea value={rawText} onChange={(e) => setRawText(e.target.value)} />
        </div>
        <Button type="submit" disabled={busy === "extract"}>
          {busy === "extract" ? "Extracting..." : "Extract with AI"}
        </Button>
      </form>

      <div className="surface p-6">
        <h3 className="font-[family-name:var(--font-display)] text-xl">
          Structured questions ({data.questions.length})
        </h3>
        <div className="mt-4 space-y-3">
          {data.questions.map((q) => (
            <div
              key={q.order}
              className="rounded-xl border border-[var(--line)] bg-white/70 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Q{q.order} · {q.type} · {q.marks} marks
              </p>
              <p className="mt-1 text-sm text-[var(--ink)]">{q.text}</p>
              {q.options?.length > 0 && (
                <ul className="mt-2 space-y-1 text-sm text-[var(--muted)]">
                  {q.options.map((opt, i) => (
                    <li key={i}>
                      {String.fromCharCode(65 + i)}. {opt}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {!data.questions.length && (
            <p className="text-sm text-[var(--muted)]">
              No extracted questions yet.
            </p>
          )}
        </div>
      </div>

      <form onSubmit={scheduleExam} className="surface space-y-4 p-6">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-xl">
            2. Schedule & auto-distribute
          </h3>
          <p className="text-sm text-[var(--muted)]">
            Choose centers and release time. Papers unlock automatically when
            due.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Exam start</Label>
            <Input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              required
            />
          </div>
          <div>
            <Label>Paper release (optional, defaults to start)</Label>
            <Input
              type="datetime-local"
              value={releaseAt}
              onChange={(e) => setReleaseAt(e.target.value)}
            />
          </div>
        </div>
        <div>
          <Label>Centers</Label>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {centers.map((center) => {
              const checked = selectedCenters.includes(center._id);
              return (
                <label
                  key={center._id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--line)] bg-white/70 px-3 py-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedCenters((prev) =>
                        checked
                          ? prev.filter((id) => id !== center._id)
                          : [...prev, center._id]
                      )
                    }
                  />
                  <span>
                    <span className="font-medium text-[var(--ink)]">
                      {center.name}
                    </span>
                    <span className="block text-xs text-[var(--muted)]">
                      {center.code} · {center.city}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>
        <Button
          type="submit"
          disabled={busy === "schedule" || selectedCenters.length === 0}
        >
          {busy === "schedule" ? "Scheduling..." : "Schedule distribution"}
        </Button>
        {!!data.distributions?.length && (
          <p className="text-xs text-[var(--muted)]">
            Current distributions:{" "}
            {data.distributions.map((d) => d.status).join(", ")}
          </p>
        )}
      </form>
    </div>
  );
}
