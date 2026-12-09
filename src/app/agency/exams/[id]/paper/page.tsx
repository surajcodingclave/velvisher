"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ExamWizardStepper } from "@/components/exam-wizard-stepper";
import { Button } from "@/components/ui/button";
import { examTypeFromQuestions, questionsPath } from "@/lib/exam-types";
import { FileDown, Sparkles } from "lucide-react";

export default function ExamPaperPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const examId = params.id;
  const queryType = searchParams.get("examType");
  const [exam, setExam] = useState<{
    title: string;
    paperId?: string;
    code: string;
    examType?: string;
  } | null>(null);
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/exams/${examId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const examType = examTypeFromQuestions(
          queryType || d.exam?.examType,
          d.questions || []
        );
        setExam({ ...d.exam, examType });
        setCount(d.questions?.length || 0);
      })
      .catch(() => setMessage("Could not load exam questions"));
  }, [examId, queryType]);

  const backHref = useMemo(
    () => questionsPath(examId, queryType || exam?.examType),
    [examId, queryType, exam?.examType]
  );

  async function generate() {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(`/api/exams/${examId}/paper`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || "PDF generation failed");
        setBusy(false);
        return;
      }
      setMessage(`PDF generated (version ${data.paper.version}).`);
      const refreshed = await fetch(`/api/exams/${examId}`, { cache: "no-store" }).then((r) =>
        r.json()
      );
      setExam({
        ...refreshed.exam,
        examType: examTypeFromQuestions(
          queryType || refreshed.exam?.examType,
          refreshed.questions || []
        ),
      });
      setCount(refreshed.questions?.length || count);
    } catch {
      setMessage("PDF generation failed. Try again.");
    }
    setBusy(false);
  }

  return (
    <div className="w-full space-y-6 fade-up">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[#0f172a]">
          {exam?.title || "Question paper PDF"}
        </h1>
        <p className="text-sm text-[#64748b]">
          Step 3 — AI builds the candidate paper. Examiner answer keys stay off the PDF.
        </p>
      </div>

      <ExamWizardStepper
        examId={examId}
        current="paper"
        questionsHref={backHref}
      />

      <div className="card grid gap-6 p-8 md:grid-cols-2">
        <div>
          <Sparkles className="mb-3 text-[#4f6ef7]" size={22} />
          <h3 className="text-lg font-semibold text-[#0f172a]">Candidate PDF</h3>
          <ul className="mt-4 space-y-2 text-sm text-[#64748b]">
            <li>Page 1: exam details, candidate box, complete instructions</li>
            <li>Questions start on page 2 with option bubbles / answer lines</li>
            <li>Agency name is not printed on the paper</li>
            <li>Correct answers stay off the candidate PDF</li>
          </ul>
          <p className="mt-4 text-sm text-[#0f172a]">
            <strong>{count}</strong> examiner items ready for AI extraction.
          </p>
        </div>
        <div className="flex flex-col justify-center gap-3">
          <Button onClick={generate} disabled={busy} size="lg">
            {busy ? "Generating..." : "Generate interactive PDF"}
          </Button>
          {exam?.paperId && (
            <a href={`/api/exams/${examId}/paper`}>
              <Button variant="secondary" className="w-full">
                <FileDown size={16} /> Download preview
              </Button>
            </a>
          )}
          {message && (
            <p
              className={`text-sm ${
                message.toLowerCase().includes("fail") ||
                message.toLowerCase().includes("could not")
                  ? "text-[#b91c1c]"
                  : "text-[#0f766e]"
              }`}
            >
              {message}
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-between">
        <Link href={backHref}>
          <Button variant="secondary">Back</Button>
        </Link>
        <Link href={`/agency/exams/${examId}/distribute`}>
          <Button disabled={!exam?.paperId}>Continue to centers</Button>
        </Link>
      </div>
    </div>
  );
}
