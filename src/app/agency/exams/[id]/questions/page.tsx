"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ExamWizardStepper } from "@/components/exam-wizard-stepper";
import {
  QuestionBuilderList,
  newDraftQuestion,
  padOptions,
  type DraftQuestion,
} from "@/components/question-builder";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EXAM_TYPE_LABELS, type ExamType } from "@/lib/exam-types";
import { cn } from "@/lib/utils";
import { FileSpreadsheet, FileText, Save } from "lucide-react";

function toDraft(
  list: Array<Partial<DraftQuestion> & { order?: number }>,
  examType: ExamType
): DraftQuestion[] {
  return list.map((q, i) => ({
    key: `loaded-${i}-${q.order || i + 1}`,
    order: q.order || i + 1,
    type: examType === "MCQ" ? "MCQ" : q.type || "SHORT",
    text: q.text || "",
    options: examType === "MCQ" ? padOptions(q.options) : [],
    marks: Number(q.marks) || 1,
    answerKey: q.answerKey || "",
  }));
}

export default function ExamQuestionsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const examId = params.id;
  const excelRef = useRef<HTMLInputElement>(null);
  const wordRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [examType, setExamType] = useState<ExamType>("QA");
  const [questions, setQuestions] = useState<DraftQuestion[]>([
    newDraftQuestion("QA", 1),
  ]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/exams/${examId}`);
      const data = await res.json();
      const type: ExamType = data.exam?.examType === "MCQ" ? "MCQ" : "QA";
      setTitle(data.exam?.title || "");
      setExamType(type);
      const loaded = toDraft(data.questions || [], type);
      setQuestions(loaded.length ? loaded : [newDraftQuestion(type, 1)]);
    }
    load();
  }, [examId]);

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
    body.append("defaultMarks", "2");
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
    setQuestions(toDraft(data.questions || [], examType));
  }

  async function saveBank() {
    const payload = questions
      .filter((q) => q.text.trim())
      .map((q, i) => ({
        order: i + 1,
        type: examType === "MCQ" ? "MCQ" : q.type,
        text: q.text.trim(),
        options: examType === "MCQ" ? padOptions(q.options) : [],
        marks: q.marks,
        answerKey: q.answerKey,
      }));

    if (!payload.length) {
      setError("Enter the first question before saving.");
      return false;
    }

    if (examType === "MCQ") {
      const weak = payload.find(
        (q) => q.options.filter((o) => o.trim()).length < 2
      );
      if (weak) {
        setError(`Question ${weak.order} needs option text for at least A and B.`);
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
    setQuestions(toDraft(data.questions || [], examType));
    return true;
  }

  const working = uploading || saving;

  return (
    <div className="w-full space-y-6 fade-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#0f172a]">
            {title || "Exam questions"}
          </h1>
          <p className="text-sm text-[#64748b]">
            {examType === "MCQ"
              ? "Add each MCQ with four options and the correct answer, then add the next question."
              : "Add each written question in the box below. No options are needed for Q&A papers."}{" "}
            You can also import from Excel or Word.
          </p>
        </div>
        <Badge>{EXAM_TYPE_LABELS[examType]}</Badge>
      </div>

      <ExamWizardStepper examId={examId} current="questions" />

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
            error
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-800"
          )}
        >
          {uploading ? "Importing file…" : error || message}
        </p>
      )}

      <section className="card p-5 sm:p-6">
        <QuestionBuilderList
          examType={examType}
          questions={questions}
          onChange={setQuestions}
        />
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
