import mammoth from "mammoth";
import * as XLSX from "xlsx";
import type { ExtractedQuestion } from "@/lib/ai/extract-questions";
import {
  applyExamTypeToQuestions,
  extractQuestionsFromText,
} from "@/lib/ai/extract-questions";
import type { ExamType } from "@/lib/exam-types";
import type { QuestionType } from "@/models/Question";

const ALLOWED_EXT = [".xlsx", ".xls", ".csv", ".docx"];

export function isAllowedQuestionFile(name: string) {
  const lower = name.toLowerCase();
  return ALLOWED_EXT.some((ext) => lower.endsWith(ext));
}

function cell(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const hit = Object.keys(row).find((k) => k.trim().toLowerCase() === key);
    if (hit != null && row[hit] != null && String(row[hit]).trim() !== "") {
      return String(row[hit]).trim();
    }
  }
  return "";
}

function parseType(raw: string): QuestionType {
  const t = raw.trim().toUpperCase();
  if (t === "MCQ") return "MCQ";
  if (t === "TF" || t === "TRUE_FALSE" || t === "TRUE/FALSE") return "TRUE_FALSE";
  if (t === "FILL" || t === "FILL_IN") return "FILL";
  if (t === "LONG") return "LONG";
  if (t === "SHORT") return "SHORT";
  return "SHORT";
}

function rowsToQuestions(
  rows: Record<string, unknown>[],
  defaultMarks: number
): ExtractedQuestion[] {
  const questions: ExtractedQuestion[] = [];

  rows.forEach((row, index) => {
    const text = cell(row, ["question", "question text", "q"]);
    if (!text) return;

    const orderRaw = cell(row, ["order", "sr", "sno", "no", "#"]);
    const order = orderRaw ? Number(orderRaw) || index + 1 : index + 1;
    const type = parseType(cell(row, ["type", "question type", "qtype"]));
    const marksRaw = cell(row, ["marks", "mark", "points"]);
    const marks = marksRaw ? Number(marksRaw) || defaultMarks : defaultMarks;
    const options: string[] = [];

    const optA = cell(row, ["optiona", "a", "opt a"]);
    const optB = cell(row, ["optionb", "b", "opt b"]);
    const optC = cell(row, ["optionc", "c", "opt c"]);
    const optD = cell(row, ["optiond", "d", "opt d"]);
    [optA, optB, optC, optD].forEach((o) => {
      if (o) options.push(o);
    });

    const answerKey = cell(row, ["answerkey", "answer", "key", "correct"]);

    questions.push({
      order,
      type: options.length >= 2 && type === "SHORT" ? "MCQ" : type,
      text,
      options,
      marks,
      answerKey,
    });
  });

  return questions.sort((a, b) => a.order - b.order);
}

function sheetToRows(buffer: Buffer): Record<string, unknown>[] {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    raw: false,
  });
}

export async function parseQuestionUpload(
  file: File | { name: string; buffer: Buffer },
  examType: ExamType,
  defaultMarks: number
): Promise<{ rawText: string; questions: ExtractedQuestion[]; source: string }> {
  const name = file.name;
  const buffer =
    "buffer" in file ? file.buffer : Buffer.from(await (file as File).arrayBuffer());

  if (!isAllowedQuestionFile(name)) {
    throw new Error("Use .xlsx, .xls, .csv, or .docx in the VELVISHER template format");
  }

  const lower = name.toLowerCase();

  if (lower.endsWith(".docx")) {
    const result = await mammoth.extractRawText({ buffer });
    const rawText = result.value.trim();
    if (!rawText) throw new Error("Word file appears empty");
    const questions = await extractQuestionsFromText(rawText, defaultMarks, examType);
    return { rawText, questions, source: "word" };
  }

  const rows = sheetToRows(buffer);
  if (!rows.length) throw new Error("Spreadsheet has no data rows");

  const structured = rowsToQuestions(rows, defaultMarks);
  if (structured.length) {
    const questions = applyExamTypeToQuestions(structured, examType);
    const rawText = structured
      .map((q) => {
        const opts = q.options.map((o, i) => `${String.fromCharCode(97 + i)}) ${o}`).join("\n");
        return `Q${q.order}. ${q.text} [${q.marks} marks]${opts ? `\n${opts}` : ""}`;
      })
      .join("\n\n");
    return { rawText, questions, source: "excel" };
  }

  throw new Error(
    "Could not read questions from spreadsheet. Use column headers: Order, Question, Type, OptionA–D, Marks, AnswerKey"
  );
}
