"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ExamQuestionsWorkspace } from "@/components/exam-questions-workspace";
import { toMcqDraft, type DraftQuestion } from "@/components/question-draft";

export default function McqQuestionsPage() {
  const params = useParams<{ id: string }>();
  const examId = params.id;
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[] | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/exams/${examId}`);
      const data = await res.json();
      setTitle(data.exam?.title || "");
      setQuestions(toMcqDraft(data.questions || []));
    }
    load();
  }, [examId]);

  if (!questions) {
    return <p className="text-sm text-[#64748b]">Loading MCQ questions…</p>;
  }

  return (
    <ExamQuestionsWorkspace
      examId={examId}
      title={title}
      mode="MCQ"
      initialQuestions={questions}
    />
  );
}
