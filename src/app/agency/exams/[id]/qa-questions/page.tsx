"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ExamQuestionsWorkspace } from "@/components/exam-questions-workspace";
import { newQaDraft, toQaDraft, type DraftQuestion } from "@/components/question-draft";
import { questionsPath, resolveExamType } from "@/lib/exam-types";

export default function QaQuestionsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const examId = params.id;
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[] | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/exams/${examId}`);
      const data = await res.json();
      const type = resolveExamType(data.exam?.examType);
      if (type !== "QA") {
        router.replace(questionsPath(examId, type));
        return;
      }
      setTitle(data.exam?.title || "");
      const loaded = toQaDraft(data.questions || []);
      setQuestions(loaded.length ? loaded : [newQaDraft(1)]);
    }
    load();
  }, [examId, router]);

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
