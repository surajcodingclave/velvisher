import PDFDocument from "pdfkit";
import * as Pdfkit from "pdfkit";
import Helvetica from "pdfkit/standard-fonts/Helvetica";
import HelveticaBold from "pdfkit/standard-fonts/HelveticaBold";
import { createHash } from "crypto";
import type { ExtractedQuestion } from "@/lib/ai/extract-questions";
import type { ExamType } from "@/lib/exam-types";

const registerStdFonts = (
  Pdfkit as unknown as {
    registerStdFonts: (...fonts: Array<{ name: string }>) => void;
  }
).registerStdFonts;

registerStdFonts(Helvetica, HelveticaBold);

export interface PaperMeta {
  title: string;
  subject: string;
  code: string;
  instructions: string;
  agencyName: string;
  academicYear?: string;
  semester?: string;
  session?: string;
  examDateLabel?: string;
  durationMinutes: number;
  totalMarks: number;
  scheduledAt?: Date | null;
  examType?: ExamType;
}

type PdfDoc = InstanceType<typeof PDFDocument>;

const INK = "#111111";
const NAVY = "#101A30";
const ACCENT = "#4F6EF7";
const GOLD = "#F59E0B";
const MARGIN = 54;
const TOP_BAR = 18;
const BOTTOM_BAR = 28;

function innerWidth(doc: PdfDoc) {
  return doc.page.width - MARGIN * 2;
}

function instructionLines(meta: PaperMeta) {
  const fromExam = (meta.instructions || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.replace(/^[-•\d.)\s]+/, "").trim())
    .filter(Boolean);

  const qaDefaults = [
    `This is a written question-and-answer paper worth ${meta.totalMarks} marks.`,
    `Duration is ${meta.durationMinutes} minutes.`,
    "Read each question carefully.",
    "Write answers on the answer booklet provided.",
  ];

  const mcqDefaults = [
    "This is the multiple-choice section of your test.",
    `It is worth ${meta.totalMarks} points.`,
    `Duration is ${meta.durationMinutes} minutes.`,
    "Read each question thoroughly.",
    "Choose the best answer.",
    "Answer by filling in the correct bubble on a scan-tron sheet.",
  ];

  return fromExam.length
    ? fromExam
    : meta.examType === "MCQ"
      ? mcqDefaults
      : qaDefaults;
}

function optionsOf(q: ExtractedQuestion) {
  const opts = (q.options || []).map((o) => o.trim()).filter(Boolean);
  if (opts.length) return opts;
  if (q.type === "TRUE_FALSE") return ["True", "False"];
  return [];
}

function drawColorBars(doc: PdfDoc) {
  const w = doc.page.width;
  const h = doc.page.height;
  doc.save();
  doc.rect(0, 0, w, TOP_BAR).fill(NAVY);
  doc.rect(0, TOP_BAR, w, 5).fill(ACCENT);
  doc.rect(0, TOP_BAR + 5, w, 3).fill(GOLD);
  doc.rect(0, h - BOTTOM_BAR, w, BOTTOM_BAR).fill(NAVY);
  doc.rect(0, h - BOTTOM_BAR - 3, w, 3).fill(GOLD);
  doc.rect(0, h - BOTTOM_BAR - 8, w, 5).fill(ACCENT);
  doc.restore();
}

function drawNameHeader(doc: PdfDoc) {
  const y = TOP_BAR + 18;
  doc.font("Helvetica").fontSize(11).fillColor(INK);
  const width = innerWidth(doc);
  const third = width / 3;
  doc.text("Name: ________________", MARGIN, y, { width: third });
  doc.text("Period: __________", MARGIN + third, y, { width: third, align: "center" });
  doc.text("Date: __________", MARGIN + third * 2, y, { width: third, align: "right" });
}

function drawTitleAndInstructions(doc: PdfDoc, meta: PaperMeta) {
  doc.font("Helvetica-Bold").fontSize(16).fillColor(INK);
  doc.text(meta.title, MARGIN, TOP_BAR + 44, {
    width: innerWidth(doc),
    align: "center",
  });
  if (meta.subject) {
    doc.moveDown(0.2);
    doc.font("Helvetica").fontSize(11).fillColor("#334155");
    doc.text(meta.subject, { width: innerWidth(doc), align: "center" });
  }

  doc.moveDown(0.35);
  doc.font("Helvetica-Bold").fontSize(11).fillColor(NAVY);
  doc.text("Instructions", MARGIN, doc.y, { width: innerWidth(doc) });
  doc.moveDown(0.35);

  const lines = instructionLines(meta);
  lines.forEach((line, idx) => {
    doc.font("Helvetica").fontSize(11).fillColor(INK);
    doc.text(`${idx + 1}.  ${line}`, MARGIN, doc.y, {
      width: innerWidth(doc),
      align: "left",
    });
    doc.moveDown(0.2);
  });
  doc.moveDown(0.5);
}

function drawFooterText(doc: PdfDoc, page: number, total: number, code: string) {
  doc.font("Helvetica").fontSize(8).fillColor("#FFFFFF");
  doc.text(`${code}  ·  Page ${page} of ${total}`, MARGIN, doc.page.height - 20, {
    width: innerWidth(doc),
    align: "center",
  });
}

function drawMcqBlock(
  doc: PdfDoc,
  q: ExtractedQuestion,
  x: number,
  y: number,
  width: number
) {
  const opts = optionsOf(q);
  doc.font("Helvetica-Bold").fontSize(11).fillColor(INK);
  doc.text(`${q.order}.  ${q.text}  (${q.marks} marks)`, x, y, { width });
  let cursor = doc.y + 3;
  opts.forEach((opt, i) => {
    const letter = String.fromCharCode(65 + i);
    doc.font("Helvetica").fontSize(11).fillColor(INK);
    doc.text(`${letter}.  ${opt}`, x + 16, cursor, { width: width - 16 });
    cursor = doc.y + 2;
  });
  return cursor + 10;
}

function measureMcqBlock(doc: PdfDoc, q: ExtractedQuestion, width: number) {
  doc.font("Helvetica-Bold").fontSize(11);
  let h = doc.heightOfString(`${q.order}.  ${q.text}  (${q.marks} marks)`, { width }) + 3;
  const opts = optionsOf(q);
  doc.font("Helvetica").fontSize(11);
  opts.forEach((opt) => {
    h += doc.heightOfString(`A.  ${opt}`, { width: width - 16 }) + 2;
  });
  return h + 10;
}

function drawQaOnly(doc: PdfDoc, q: ExtractedQuestion, y: number) {
  const width = innerWidth(doc);
  doc.font("Helvetica").fontSize(11).fillColor(INK);
  doc.text(`${q.order}.  ${q.text}  (${q.marks} marks)`, MARGIN, y, { width });
  return doc.y + 6;
}

function measureQaOnly(doc: PdfDoc, q: ExtractedQuestion) {
  const width = innerWidth(doc);
  doc.font("Helvetica").fontSize(11);
  return doc.heightOfString(`${q.order}.  ${q.text}  (${q.marks} marks)`, { width }) + 6;
}

function ensureQuestionPage(doc: PdfDoc, meta: PaperMeta, firstPage: boolean) {
  if (firstPage) return false;
  doc.addPage();
  drawNameHeader(doc);
  doc.font("Helvetica-Bold").fontSize(12).fillColor(INK);
  doc.text(`${meta.title}  (continued)`, MARGIN, TOP_BAR + 44, {
    width: innerWidth(doc),
    align: "center",
  });
  doc.y = TOP_BAR + 68;
  return false;
}

function renderMcqQuestions(doc: PdfDoc, meta: PaperMeta, questions: ExtractedQuestion[]) {
  const width = innerWidth(doc);
  let firstPage = true;
  let index = 0;

  while (index < questions.length) {
    firstPage = ensureQuestionPage(doc, meta, firstPage);
    const pageBottom = doc.page.height - BOTTOM_BAR - 16;
    const startY = Math.max(doc.y, TOP_BAR + 68);
    let y = startY;

    while (index < questions.length) {
      const h = measureMcqBlock(doc, questions[index], width);
      if (y > startY && y + h > pageBottom) break;
      y = drawMcqBlock(doc, questions[index], MARGIN, y, width);
      index += 1;
    }
  }
}

function renderQaQuestions(doc: PdfDoc, meta: PaperMeta, questions: ExtractedQuestion[]) {
  let firstPage = true;
  let index = 0;

  while (index < questions.length) {
    firstPage = ensureQuestionPage(doc, meta, firstPage);
    const pageBottom = doc.page.height - BOTTOM_BAR - 16;
    const startY = Math.max(doc.y, TOP_BAR + 68);
    let y = startY;

    while (index < questions.length) {
      const h = measureQaOnly(doc, questions[index]);
      if (y > startY && y + h > pageBottom) break;
      y = drawQaOnly(doc, questions[index], y);
      index += 1;
    }
  }
}

export async function generateQuestionPaperPdf(
  meta: PaperMeta,
  questions: ExtractedQuestion[]
): Promise<{ buffer: Buffer; checksum: string; fileName: string }> {
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: TOP_BAR + 16, bottom: BOTTOM_BAR + 16, left: MARGIN, right: MARGIN },
    bufferPages: true,
  });

  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  drawNameHeader(doc);
  drawTitleAndInstructions(doc, meta);

  const ordered = questions.map((q, i) => ({ ...q, order: i + 1 }));
  if (meta.examType === "MCQ") {
    renderMcqQuestions(doc, meta, ordered);
  } else {
    renderQaQuestions(doc, meta, ordered);
  }

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    drawColorBars(doc);
    drawFooterText(doc, i + 1, range.count, meta.code);
  }

  doc.end();
  const buffer = await done;
  const checksum = createHash("sha256").update(buffer).digest("hex");
  const fileName = `${meta.code.replace(/\s+/g, "-").toLowerCase()}-paper.pdf`;
  return { buffer, checksum, fileName };
}
