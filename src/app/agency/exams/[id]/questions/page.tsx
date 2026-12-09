"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { questionsPath, resolveExamType } from "@/lib/exam-types";

export default function ExamQuestionsRedirectPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const examId = params.id;

  useEffect(() => {
    async function go() {
      const res = await fetch(`/api/exams/${examId}`);
      const data = await res.json();
      router.replace(questionsPath(examId, resolveExamType(data.exam?.examType)));
    }
    go();
  }, [examId, router]);

  return <p className="text-sm text-[#64748b]">Opening question editor…</p>;
}
