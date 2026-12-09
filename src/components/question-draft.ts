export type DraftQuestion = {
  key: string;
  order: number;
  type: string;
  text: string;
  options: string[];
  marks: number;
  answerKey: string;
};

export const LETTERS = ["A", "B", "C", "D"] as const;

export function padOptions(options?: string[]) {
  const next = [...(options || [])].slice(0, 4);
  while (next.length < 4) next.push("");
  return next;
}

export function isCompleteMcq(q: DraftQuestion) {
  const options = padOptions(q.options);
  return (
    Boolean(q.text.trim()) &&
    options.every((o) => o.trim()) &&
    ["A", "B", "C", "D"].includes(q.answerKey)
  );
}

export function newMcqDraft(order: number): DraftQuestion {
  return {
    key: `mcq-${Date.now()}-${order}-${Math.random().toString(36).slice(2, 7)}`,
    order,
    type: "MCQ",
    text: "",
    options: ["", "", "", ""],
    marks: 1,
    answerKey: "",
  };
}

export function newQaDraft(order: number): DraftQuestion {
  return {
    key: `qa-${Date.now()}-${order}-${Math.random().toString(36).slice(2, 7)}`,
    order,
    type: "SHORT",
    text: "",
    options: [],
    marks: 5,
    answerKey: "",
  };
}

export function toMcqDraft(
  list: Array<Partial<DraftQuestion> & { order?: number }>
): DraftQuestion[] {
  return list.map((q, i) => ({
    key: `loaded-mcq-${i}-${q.order || i + 1}`,
    order: q.order || i + 1,
    type: "MCQ",
    text: q.text || "",
    options: padOptions(q.options),
    marks: Number(q.marks) || 1,
    answerKey: q.answerKey || "",
  }));
}

export function toQaDraft(
  list: Array<Partial<DraftQuestion> & { order?: number }>
): DraftQuestion[] {
  return list.map((q, i) => ({
    key: `loaded-qa-${i}-${q.order || i + 1}`,
    order: q.order || i + 1,
    type: q.type && q.type !== "MCQ" ? q.type : "SHORT",
    text: q.text || "",
    options: [],
    marks: Number(q.marks) || 1,
    answerKey: "",
  }));
}
