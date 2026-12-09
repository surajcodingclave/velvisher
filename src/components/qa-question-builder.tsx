"use client";

import { forwardRef, useImperativeHandle, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { newQaDraft, type DraftQuestion } from "@/components/question-draft";
import { Plus, Trash2 } from "lucide-react";

export type QaBuilderHandle = {
  getPending: () => DraftQuestion;
  resetPending: () => void;
};

export const QaQuestionBuilder = forwardRef<
  QaBuilderHandle,
  {
    questions: DraftQuestion[];
    onChange: (next: DraftQuestion[]) => void;
  }
>(function QaQuestionBuilder({ questions, onChange }, ref) {
  const [draft, setDraft] = useState<DraftQuestion>(() =>
    newQaDraft(questions.length + 1)
  );
  const [hint, setHint] = useState("");

  useImperativeHandle(
    ref,
    () => ({
      getPending: () => draft,
      resetPending: () => setDraft(newQaDraft(questions.length + 1)),
    }),
    [draft, questions.length]
  );

  function addQuestion() {
    if (!draft.text.trim()) {
      setHint("Enter the question, then add.");
      return;
    }
    setHint("");
    onChange([
      ...questions,
      { ...draft, order: questions.length + 1, type: "SHORT", options: [] },
    ]);
    setDraft(newQaDraft(questions.length + 2));
  }

  function update(key: string, patch: Partial<DraftQuestion>) {
    onChange(questions.map((q) => (q.key === key ? { ...q, ...patch } : q)));
  }

  function removeQuestion(key: string) {
    onChange(
      questions.filter((q) => q.key !== key).map((q, i) => ({ ...q, order: i + 1 }))
    );
  }

  return (
    <div className="space-y-4">
      <article className="rounded-[14px] border border-[#4f6ef7] bg-[#f8f9ff] p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#4f6ef7]">
          Add question
        </p>
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#0f172a]">
            Question {questions.length + 1}
          </p>
          <label className="flex items-center gap-2 text-sm text-[#64748b]">
            Marks
            <Input
              type="number"
              min={0.5}
              step={0.5}
              className="h-9 w-20"
              value={draft.marks}
              onChange={(e) =>
                setDraft({ ...draft, marks: Number(e.target.value) || 1 })
              }
            />
          </label>
        </div>
        <Label htmlFor={`qa-draft-${draft.key}`}>Question</Label>
        <Textarea
          id={`qa-draft-${draft.key}`}
          value={draft.text}
          placeholder="Enter the written question"
          onChange={(e) => setDraft({ ...draft, text: e.target.value })}
          className="min-h-20"
        />
        {hint && <p className="mt-3 text-sm text-red-600">{hint}</p>}
        <Button type="button" className="mt-4 w-full" onClick={addQuestion}>
          <Plus size={16} /> Add this question
        </Button>
      </article>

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
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeQuestion(q.key)}
              >
                <Trash2 size={14} /> Remove
              </Button>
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
    </div>
  );
});
