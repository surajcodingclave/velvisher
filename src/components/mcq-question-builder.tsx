"use client";

import { forwardRef, useImperativeHandle, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  LETTERS,
  isCompleteMcq,
  newMcqDraft,
  padOptions,
  type DraftQuestion,
} from "@/components/question-draft";
import { cn } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";

function McqFields({
  q,
  onText,
  onOption,
  onAnswer,
  onMarks,
}: {
  q: DraftQuestion;
  onText: (value: string) => void;
  onOption: (index: number, value: string) => void;
  onAnswer: (letter: string) => void;
  onMarks: (value: number) => void;
}) {
  const options = padOptions(q.options);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#0f172a]">Question {q.order}</p>
        <label className="flex items-center gap-2 text-sm text-[#64748b]">
          Marks
          <Input
            type="number"
            min={0.5}
            step={0.5}
            className="h-9 w-20"
            value={q.marks}
            onChange={(e) => onMarks(Number(e.target.value) || 1)}
          />
        </label>
      </div>

      <Label htmlFor={`mcq-text-${q.key}`}>Question</Label>
      <Textarea
        id={`mcq-text-${q.key}`}
        value={q.text}
        placeholder="Enter the question"
        onChange={(e) => onText(e.target.value)}
        className="min-h-20"
      />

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
                onChange={(e) => onOption(i, e.target.value)}
              />
            </div>
          ))}
        </div>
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
                onClick={() => onAnswer(letter)}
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
    </>
  );
}

export type McqBuilderHandle = {
  getPending: () => DraftQuestion;
  resetPending: () => void;
};

export const McqQuestionBuilder = forwardRef<
  McqBuilderHandle,
  {
    questions: DraftQuestion[];
    onChange: (next: DraftQuestion[]) => void;
  }
>(function McqQuestionBuilder({ questions, onChange }, ref) {
  const [draft, setDraft] = useState<DraftQuestion>(() =>
    newMcqDraft(questions.length + 1)
  );
  const [hint, setHint] = useState("");

  useImperativeHandle(
    ref,
    () => ({
      getPending: () => draft,
      resetPending: () => setDraft(newMcqDraft(questions.length + 1)),
    }),
    [draft, questions.length]
  );

  function patchDraft(patch: Partial<DraftQuestion>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function setDraftOption(index: number, value: string) {
    setDraft((prev) => {
      const options = padOptions(prev.options);
      options[index] = value;
      return { ...prev, options, type: "MCQ" };
    });
  }

  function addQuestion() {
    const next = {
      ...draft,
      order: questions.length + 1,
      type: "MCQ",
      options: padOptions(draft.options),
    };
    if (!isCompleteMcq(next)) {
      setHint("Fill the question, all four options, and the correct answer, then add.");
      return;
    }
    setHint("");
    onChange([...questions, next]);
    setDraft(newMcqDraft(questions.length + 2));
  }

  function update(key: string, patch: Partial<DraftQuestion>) {
    onChange(questions.map((q) => (q.key === key ? { ...q, ...patch } : q)));
  }

  function setOption(key: string, index: number, value: string) {
    onChange(
      questions.map((q) => {
        if (q.key !== key) return q;
        const options = padOptions(q.options);
        options[index] = value;
        return { ...q, options, type: "MCQ" };
      })
    );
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
          Add MCQ
        </p>
        <McqFields
          q={draft}
          onText={(value) => patchDraft({ text: value })}
          onOption={setDraftOption}
          onAnswer={(letter) => patchDraft({ answerKey: letter })}
          onMarks={(value) => patchDraft({ marks: value })}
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
          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => removeQuestion(q.key)}
            >
              <Trash2 size={14} /> Remove
            </Button>
          </div>
          <McqFields
            q={q}
            onText={(value) => update(q.key, { text: value })}
            onOption={(i, value) => setOption(q.key, i, value)}
            onAnswer={(letter) => update(q.key, { answerKey: letter })}
            onMarks={(value) => update(q.key, { marks: value })}
          />
        </article>
      ))}
    </div>
  );
});
