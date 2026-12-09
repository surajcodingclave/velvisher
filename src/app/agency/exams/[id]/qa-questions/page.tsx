"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ExamWizardStepper } from "@/components/exam-wizard-stepper";
import {
  QaQuestionBuilder,
  type QaBuilderHandle,
} from "@/components/qa-question-builder";
import { toQaDraft, type DraftQuestion } from "@/components/question-draft";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FileSpreadsheet, FileText, Save } from "lucide-react";

export default function QaQuestionsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const examId = params.id;
  const builderRef = useRef<QaBuilderHandle>(null);
  const excelRef = useRef<HTMLInputElement>(null);
  const wordRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[] | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/exams/${examId}`);
      const data = await res.json();
      setTitle(data.exam?.title || "");
      setQuestions(toQaDraft(data.questions || []));
    }
    load();
  }, [examId]);

  function collectQuestions() {
    const list = [...(questions || [])];
    const pending = builderRef.current?.getPending();
    if (pending?.text.trim()) {
      list.push({
        ...pending,
        order: list.length + 1,
        type: "SHORT",
        options: [],
      });
      builderRef.current?.resetPending();
    }
    return list.filter((q) => q.text.trim());
  }

  async function importFile(file: File | null) {
    if (!file) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.append("file", file);
    body.append("defaultMarks", "2");
    const res = await fetch(`/api/exams/${examId}/import`, { method: "POST", body });
    const data = await res.json();
    setUploading(false);
    if (excelRef.current) excelRef.current.value = "";
    if (wordRef.current) wordRef.current.value = "";
    if (!res.ok) {
      setError(data.error || "Import failed");
      return;
    }
    setMessage(`Imported ${data.questions.length} questions.`);
    setQuestions(toQaDraft(data.questions || []));
  }

  async function saveBank() {
    const list = collectQuestions();
    if (!list.length) {
      setError("Enter at least one written question, then continue.");
      return false;
    }

    setSaving(true);
    setError("");
    setMessage("");
    const payload = list.map((q, i) => ({
      order: i + 1,
      type: "SHORT" as const,
      text: q.text.trim(),
      options: [] as string[],
      marks: q.marks,
      answerKey: "",
    }));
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
    setMessage(`Saved ${data.questions.length} written questions.`);
    setQuestions(toQaDraft(data.questions || []));
    return true;
  }

  if (!questions) {
    return <p className="text-sm text-[#64748b]">Loading questions…</p>;
  }

  const working = uploading || saving;

  return (
    <div className="w-full space-y-6 fade-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#0f172a]">
            {title || "Q&A questions"}
          </h1>
          <p className="text-sm text-[#64748b]">
            Question &amp; answer exam only. Enter the question in one box. No option fields.
          </p>
        </div>
        <Badge>Question & answer</Badge>
      </div>

      <ExamWizardStepper
        examId={examId}
        current="questions"
        questionsHref={`/agency/exams/${examId}/qa-questions`}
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
        <QaQuestionBuilder
          ref={builderRef}
          questions={questions}
          onChange={setQuestions}
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/agency/exams">
          <Button type="button" variant="secondary">
            Back to exams
          </Button>
        </Link>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={saveBank} disabled={working}>
            <Save size={16} />
            {saving ? "Saving…" : "Save"}
          </Button>
          <Button
            type="button"
            disabled={working}
            onClick={async () => {
              const ok = await saveBank();
              if (ok) router.push(`/agency/exams/${examId}/paper?examType=QA`);
            }}
          >
            Continue to PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
