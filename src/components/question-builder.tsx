"use client";

import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import type { ExamType } from "@/lib/exam-types";
import { cn } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";

export type DraftQuestion = {
  key: string;
  order: number;
  type: string;
  text: string;
  options: string[];
  marks: number;
  answerKey: string;
};

const LETTERS = ["A", "B", "C", "D"] as const;

export function padOptions(options?: string[]) {
  const next = [...(options || [])].slice(0, 4);
  while (next.length < 4) next.push("");
  return next;
}

export function newDraftQuestion(examType: ExamType, order: number): DraftQuestion {
  const isMcq = examType === "MCQ";
  return {
    key: `q-${Date.now()}-${order}-${Math.random().toString(36).slice(2, 7)}`,
    order,
    type: isMcq ? "MCQ" : "SHORT",
    text: "",
    options: isMcq ? ["", "", "", ""] : [],
    marks: isMcq ? 1 : 5,
    answerKey: "",
  };
}

export function QuestionBuilderList({
  examType,
  questions,
  onChange,
}: {
  examType: ExamType;
  questions: DraftQuestion[];
  onChange: (next: DraftQuestion[]) => void;
}) {
  function update(key: string, patch: Partial<DraftQuestion>) {
    onChange(questions.map((q) => (q.key === key ? { ...q, ...patch } : q)));
  }

  function setOption(key: string, index: number, value: string) {
    onChange(
      questions.map((q) => {
        if (q.key !== key) return q;
        const options = padOptions(q.options);
        options[index] = value;
        return { ...q, options };
      })
    );
  }

  function removeQuestion(key: string) {
    const next = questions
      .filter((q) => q.key !== key)
      .map((q, i) => ({ ...q, order: i + 1 }));
    onChange(next.length ? next : [newDraftQuestion(examType, 1)]);
  }

  function addQuestion() {
    onChange([...questions, newDraftQuestion(examType, questions.length + 1)]);
  }

  return (
    <div className="space-y-4">
      {questions.map((q) => {
        const isMcq = examType === "MCQ";
        const options = isMcq ? padOptions(q.options) : [];
        return (
          <article
            key={q.key}
            className="rounded-[14px] border border-[#e6eaf2] bg-white p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#0f172a]">
                Question {q.order}
              </p>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-[#64748b]">
                  Marks
                  <Input
                    type="number"
                    min={0.5}
                    step={0.5}
                    className="h-9 w-20"
                    value={q.marks}
                    onChange={(e) =>
                      update(q.key, { marks: Number(e.target.value) || 1 })
                    }
                  />
                </label>
                {questions.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeQuestion(q.key)}
                  >
                    <Trash2 size={14} /> Remove
                  </Button>
                )}
              </div>
            </div>

            <Label htmlFor={`text-${q.key}`}>Question</Label>
            <Textarea
              id={`text-${q.key}`}
              value={q.text}
              placeholder="Enter the question"
              onChange={(e) => update(q.key, { text: e.target.value })}
              className="min-h-20"
            />

            {isMcq && (
            <div className="mt-4">
                <Label>Options</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {LETTERS.map((letter, i) => (
                    <div key={letter} className="flex items-center gap-2">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#101A30] text-sm font-semibold text-white">
                        {letter}
                      </span>
                      <Input
                        value={options[i] || ""}
                        placeholder={`Option ${letter}`}
                        onChange={(e) => setOption(q.key, i, e.target.value)}
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  <Label>Correct answer</Label>
                  <div className="flex flex-wrap gap-2">
                    {LETTERS.map((letter) => {
                      const selected = q.answerKey === letter;
                      return (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => update(q.key, { answerKey: letter })}
                          className={cn(
                            "h-10 min-w-12 rounded-[10px] border px-3 text-sm font-semibold transition",
                            selected
                              ? "border-[#4f6ef7] bg-[#4f6ef7] text-white"
                              : "border-[#e6eaf2] bg-white text-[#334155] hover:border-[#4f6ef7]"
                          )}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </article>
        );
      })}

      <Button type="button" variant="secondary" className="w-full" onClick={addQuestion}>
        <Plus size={16} /> Add new question
      </Button>
    </div>
  );
}
