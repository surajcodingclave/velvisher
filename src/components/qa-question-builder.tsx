"use client";

import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { newQaDraft, type DraftQuestion } from "@/components/question-draft";
import { Plus, Trash2 } from "lucide-react";

export function QaQuestionBuilder({
  questions,
  onChange,
}: {
  questions: DraftQuestion[];
  onChange: (next: DraftQuestion[]) => void;
}) {
  function update(key: string, patch: Partial<DraftQuestion>) {
    onChange(questions.map((q) => (q.key === key ? { ...q, ...patch } : q)));
  }

  function removeQuestion(key: string) {
    const next = questions
      .filter((q) => q.key !== key)
      .map((q, i) => ({ ...q, order: i + 1 }));
    onChange(next.length ? next : [newQaDraft(1)]);
  }

  return (
    <div className="space-y-4">
      {questions.map((q) => (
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

          <Label htmlFor={`qa-text-${q.key}`}>Question</Label>
          <Textarea
            id={`qa-text-${q.key}`}
            value={q.text}
            placeholder="Enter the written question"
            onChange={(e) => update(q.key, { text: e.target.value })}
            className="min-h-20"
          />
        </article>
      ))}

      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={() => onChange([...questions, newQaDraft(questions.length + 1)])}
      >
        <Plus size={16} /> Add new question
      </Button>
    </div>
  );
}
