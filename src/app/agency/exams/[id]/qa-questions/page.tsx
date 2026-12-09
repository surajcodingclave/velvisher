"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ExamQuestionsWorkspace } from "@/components/exam-questions-workspace";
import { toQaDraft, type DraftQuestion } from "@/components/question-draft";

export default function QaQuestionsPage() {
  const params = useParams<{ id: string }>();
  const examId = params.id;
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[] | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/exams/${examId}`);
      const data = await res.json();
      setTitle(data.exam?.title || "");
      setQuestions(toQaDraft(data.questions || []));
    }
    load();
  }, [examId]);

  if (!questions) {
    return <p className="text-sm text-[#64748b]">Loading questions…</p>;
  }

  return (
    <ExamQuestionsWorkspace
      examId={examId}
      title={title}
      mode="QA"
      initialQuestions={questions}
    />
  );
}
