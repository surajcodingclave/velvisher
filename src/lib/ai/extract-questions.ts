import type { ExamType } from "@/lib/exam-types";
import { normalizeTypeForExam } from "@/lib/exam-types";
import type { QuestionType } from "@/models/Question";

export interface ExtractedQuestion {
  order: number;
  type: QuestionType;
  text: string;
  options: string[];
  marks: number;
  answerKey: string;
}

function detectType(line: string, options: string[]): QuestionType {
  const lower = line.toLowerCase();
  if (options.length >= 2) return "MCQ";
  if (/\btrue\b.*\bfalse\b|\bt\/f\b/.test(lower)) return "TRUE_FALSE";
  if (/fill\s*in|blank|______/.test(lower)) return "FILL";
  if (/explain|discuss|describe|essay|long/.test(lower)) return "LONG";
  if (/define|what is|name|list|short/.test(lower)) return "SHORT";
  return options.length ? "MCQ" : "SHORT";
}

function parseMarks(chunk: string, fallback: number) {
  const match = chunk.match(/\[?\s*(\d+(?:\.\d+)?)\s*marks?\s*\]?/i);
  if (match) return Number(match[1]);
  return fallback;
}

function cleanQuestionText(text: string) {
  return text
    .replace(/^\s*(?:q(?:uestions?)?\s*)?\d+[.)]\s*/i, "")
    .replace(/\[?\s*\d+(?:\.\d+)?\s*marks?\s*\]?/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Local AI-style extractor: splits examiner free text into structured questions.
 * If OPENAI_API_KEY is present, upgrades extraction via OpenAI Responses API.
 */
export function applyExamTypeToQuestions(
  questions: ExtractedQuestion[],
  examType: ExamType
): ExtractedQuestion[] {
  return questions.map((q) => {
    const { type, options } = normalizeTypeForExam(examType, q.type, q.options || []);
    return { ...q, type: type as QuestionType, options };
  });
}

export async function extractQuestionsFromText(
  rawText: string,
  defaultMarks = 2,
  examType: ExamType = "QA"
): Promise<ExtractedQuestion[]> {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  let list: ExtractedQuestion[];

  if (process.env.OPENAI_API_KEY) {
    try {
      list = await extractWithOpenAI(trimmed, defaultMarks, examType);
    } catch {
      list = extractLocally(trimmed, defaultMarks);
    }
  } else {
    list = extractLocally(trimmed, defaultMarks);
  }

  return applyExamTypeToQuestions(list, examType);
}

function extractLocally(rawText: string, defaultMarks: number) {
  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const blocks = normalized
    .split(/(?=(?:^|\n)\s*(?:Q(?:uestion)?\s*)?\d+[.)]\s+)/i)
    .map((b) => b.trim())
    .filter(Boolean);

  const source = blocks.length > 1 ? blocks : [normalized];
  const questions: ExtractedQuestion[] = [];

  source.forEach((block, index) => {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const options: string[] = [];
    const bodyLines: string[] = [];

    for (const line of lines) {
      const optionMatch = line.match(/^(?:[a-dA-D]|[ivxIVX]+)[).:-]\s*(.+)$/);
      if (optionMatch) {
        options.push(optionMatch[1].trim());
      } else {
        bodyLines.push(line);
      }
    }

    const joined = bodyLines.join(" ");
    const marks = parseMarks(joined, defaultMarks);
    const text = cleanQuestionText(joined);
    if (!text) return;

    questions.push({
      order: index + 1,
      type: detectType(text, options),
      text,
      options,
      marks,
      answerKey: "",
    });
  });

  return questions;
}

async function extractWithOpenAI(
  rawText: string,
  defaultMarks: number,
  examType: ExamType
) {
  const modeHint =
    examType === "MCQ"
      ? "This is an MCQ-only paper: prefer MCQ and TRUE_FALSE types with 2–4 options."
      : "This is a written Q&A paper: prefer SHORT, LONG, and FILL types; avoid MCQ unless options are explicit.";

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Extract exam questions into JSON {questions:[{order,type,text,options,marks,answerKey}]}. type must be one of MCQ,SHORT,LONG,TRUE_FALSE,FILL. " +
            modeHint,
        },
        {
          role: "user",
          content: `Default marks per question if missing: ${defaultMarks}\n\n${rawText}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error("OpenAI extraction failed");
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  const parsed = JSON.parse(content) as { questions?: ExtractedQuestion[] };
  const list = parsed.questions ?? [];

  return list.map((q, i) => ({
    order: q.order || i + 1,
    type: (q.type || "SHORT") as QuestionType,
    text: String(q.text || "").trim(),
    options: Array.isArray(q.options) ? q.options.map(String) : [],
    marks: Number(q.marks) || defaultMarks,
    answerKey: String(q.answerKey || ""),
  })).filter((q) => q.text);
}
