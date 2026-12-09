"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExamWizardStepper } from "@/components/exam-wizard-stepper";
import { McqQuestionBuilder } from "@/components/mcq-question-builder";
import { QaQuestionBuilder } from "@/components/qa-question-builder";
import {
  padOptions,
  toMcqDraft,
  toQaDraft,
  type DraftQuestion,
} from "@/components/question-draft";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EXAM_TYPE_LABELS, type ExamType } from "@/lib/exam-types";
import { cn } from "@/lib/utils";
import { FileSpreadsheet, FileText, Save } from "lucide-react";

export function ExamQuestionsWorkspace({
  examId,
  title,
  mode,
  initialQuestions,
}: {
  examId: string;
  title: string;
  mode: ExamType;
  initialQuestions: DraftQuestion[];
}) {
  const router = useRouter();
  const excelRef = useRef<HTMLInputElement>(null);
  const wordRef = useRef<HTMLInputElement>(null);
  const [questions, setQuestions] = useState<DraftQuestion[]>(initialQuestions);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const isMcq = mode === "MCQ";

  const filled = useMemo(
    () => questions.filter((q) => q.text.trim()),
    [questions]
  );

  async function importFile(file: File | null) {
    if (!file) return;
    setUploading(true);
    setError("");
    setMessage("");
    setFileName(file.name);
    const body = new FormData();
    body.append("file", file);
    body.append("defaultMarks", isMcq ? "1" : "2");
    const res = await fetch(`/api/exams/${examId}/import`, {
      method: "POST",
      body,
    });
    const data = await res.json();
    setUploading(false);
    if (excelRef.current) excelRef.current.value = "";
    if (wordRef.current) wordRef.current.value = "";
    if (!res.ok) {
      setError(data.error || "Import failed");
      return;
    }
    setMessage(`Imported ${data.questions.length} questions.`);
    setQuestions(
      isMcq ? toMcqDraft(data.questions || []) : toQaDraft(data.questions || [])
    );
  }

  async function saveBank() {
    const payload = isMcq
      ? questions
          .filter((q) => q.text.trim())
          .map((q, i) => ({
            order: i + 1,
            type: "MCQ" as const,
            text: q.text.trim(),
            options: padOptions(q.options),
            marks: q.marks,
            answerKey: q.answerKey,
          }))
      : questions
          .filter((q) => q.text.trim())
          .map((q, i) => ({
            order: i + 1,
            type: "SHORT" as const,
            text: q.text.trim(),
            options: [] as string[],
            marks: q.marks,
            answerKey: "",
          }));

    if (!payload.length) {
      setError("Enter the first question before saving.");
      return false;
    }

    if (isMcq) {
      const missingOptions = payload.find(
        (q) => q.options.filter((o) => o.trim()).length < 4
      );
      if (missingOptions) {
        setError(
          `Question ${missingOptions.order} needs all four options (A, B, C and D).`
        );
        return false;
      }
      const missingAnswer = payload.find(
        (q) => !["A", "B", "C", "D"].includes(q.answerKey)
      );
      if (missingAnswer) {
        setError(`Question ${missingAnswer.order} needs a correct option.`);
        return false;
      }
    }

    setSaving(true);
    setError("");
    setMessage("");
    const res = await fetch(`/api/exams/${examId}/questions`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions: payload }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "Could not save questions");
      return false;
    }
    setMessage(`Saved ${data.questions.length} questions.`);
    setQuestions(
      isMcq ? toMcqDraft(data.questions || []) : toQaDraft(data.questions || [])
    );
    return true;
  }

  const working = uploading || saving;

  return (
    <div className="w-full space-y-6 fade-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#0f172a]">
            {title || (isMcq ? "MCQ questions" : "Q&A questions")}
          </h1>
          <p className="text-sm text-[#64748b]">
            {isMcq
              ? "Enter the question, four options (A–D), and the correct answer, then add the next question."
              : "Enter only the question. Option inputs are not used for Q&A papers."}{" "}
            You can also import from Excel or Word.
          </p>
        </div>
        <Badge>{EXAM_TYPE_LABELS[mode]}</Badge>
      </div>

      <ExamWizardStepper
        examId={examId}
        current="questions"
        questionsHref={
          isMcq
            ? `/agency/exams/${examId}/mcq-questions`
            : `/agency/exams/${examId}/qa-questions`
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={working}
          onClick={() => excelRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-[10px] border border-[#e6eaf2] bg-white px-4 py-2.5 text-sm font-medium text-[#0f172a] hover:border-[#4f6ef7]"
        >
          <FileSpreadsheet size={16} className="text-[#4f6ef7]" />
          Excel
        </button>
        <button
          type="button"
          disabled={working}
          onClick={() => wordRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-[10px] border border-[#e6eaf2] bg-white px-4 py-2.5 text-sm font-medium text-[#0f172a] hover:border-[#4f6ef7]"
        >
          <FileText size={16} className="text-[#4f6ef7]" />
          Word
        </button>
        <a
          href="/templates/velvisher-question-bank.csv"
          download
          className="text-sm font-medium text-[#4f6ef7] hover:underline"
        >
          Download Excel template
        </a>
        {fileName && (
          <span className="text-sm text-[#64748b]">Loaded: {fileName}</span>
        )}
        <input
          ref={excelRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => importFile(e.target.files?.[0] || null)}
        />
        <input
          ref={wordRef}
          type="file"
          accept=".docx"
          className="hidden"
          onChange={(e) => importFile(e.target.files?.[0] || null)}
        />
      </div>

      {(message || error || uploading) && (
        <p
          className={cn(
            "rounded-[10px] px-3 py-2 text-sm",
            error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"
          )}
        >
          {uploading ? "Importing file…" : error || message}
        </p>
      )}

      <section className="card p-5 sm:p-6">
        {isMcq ? (
          <McqQuestionBuilder questions={questions} onChange={setQuestions} />
        ) : (
          <QaQuestionBuilder questions={questions} onChange={setQuestions} />
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/agency/exams">
          <Button variant="secondary">Back to exams</Button>
        </Link>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={saveBank} disabled={working}>
            <Save size={16} />
            {saving ? "Saving…" : "Save"}
          </Button>
          <Button
            disabled={!filled.length || working}
            onClick={async () => {
              const ok = await saveBank();
              if (ok) router.push(`/agency/exams/${examId}/paper`);
            }}
          >
            Continue to PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
