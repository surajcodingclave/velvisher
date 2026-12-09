import PDFDocument from "pdfkit";
import { createHash } from "crypto";
import type { ExtractedQuestion } from "@/lib/ai/extract-questions";
import type { ExamType } from "@/lib/exam-types";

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
const COL_GAP = 28;
const TOP_BAR = 18;
const BOTTOM_BAR = 28;

function innerWidth(doc: PdfDoc) {
  return doc.page.width - MARGIN * 2;
}

function columnWidth(doc: PdfDoc) {
  return (innerWidth(doc) - COL_GAP) / 2;
}

function instructionLines(meta: PaperMeta) {
  const fromExam = (meta.instructions || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.replace(/^[-•\d.)\s]+/, "").trim())
    .filter(Boolean);

  const defaults = [
    `This is the ${meta.examType === "MCQ" ? "multiple-choice" : "question-and-answer"} section of your test.`,
    `It is worth ${meta.totalMarks} points.`,
    `Duration is ${meta.durationMinutes} minutes.`,
    "Read each question thoroughly.",
    "Choose the best answer.",
    "Answer by filling in the correct bubble on a scan-tron sheet.",
  ];

  return fromExam.length ? fromExam : defaults;
}

function optionsOf(q: ExtractedQuestion) {
  const opts = (q.options || []).map((o) => o.trim()).filter(Boolean);
  if (opts.length) return opts;
  if (q.type === "TRUE_FALSE") return ["True", "False"];
  return [];
}

function measureQuestion(doc: PdfDoc, q: ExtractedQuestion, width: number) {
  doc.font("Helvetica").fontSize(11);
  const textH = doc.heightOfString(`${q.order}.  ${q.text}`, { width });
  const opts = optionsOf(q);
  let h = textH + 6;
  opts.forEach((opt) => {
    h += doc.heightOfString(`A.  ${opt}`, { width: width - 18 }) + 2;
  });
  return h + 14;
}

function drawQuestion(
  doc: PdfDoc,
  q: ExtractedQuestion,
  x: number,
  y: number,
  width: number
) {
  doc.font("Helvetica").fontSize(11).fillColor(INK);
  doc.text(`${q.order}.  ${q.text}`, x, y, { width, align: "left" });
  let cursor = doc.y + 4;
  const opts = optionsOf(q);
  opts.forEach((opt, i) => {
    const letter = String.fromCharCode(65 + i);
    doc.text(`${letter}.  ${opt}`, x + 18, cursor, { width: width - 18 });
    cursor = doc.y + 2;
  });
  return cursor + 10;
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

  doc.moveDown(0.7);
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
  doc.on("data", (chunk) => chunks.push(chunk as Buffer));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  drawNameHeader(doc);
  drawTitleAndInstructions(doc, meta);

  const colW = columnWidth(doc);
  const leftX = MARGIN;
  const rightX = MARGIN + colW + COL_GAP;
  const ordered = questions.map((q, i) => ({ ...q, order: i + 1 }));
  let index = 0;
  let firstPage = true;

  while (index < ordered.length) {
    if (!firstPage) {
      doc.addPage();
      drawNameHeader(doc);
      doc.font("Helvetica-Bold").fontSize(12).fillColor(INK);
      doc.text(`${meta.title}  (continued)`, MARGIN, TOP_BAR + 44, {
        width: innerWidth(doc),
        align: "center",
      });
      doc.y = TOP_BAR + 72;
    }
    firstPage = false;

    const pageBottom = doc.page.height - BOTTOM_BAR - 16;
    const startY = doc.y;
    let y = startY;

    while (index < ordered.length) {
      const h = measureQuestion(doc, ordered[index], colW);
      if (y > startY && y + h > pageBottom) break;
      y = drawQuestion(doc, ordered[index], leftX, y, colW);
      index += 1;
    }

    y = startY;
    while (index < ordered.length) {
      const h = measureQuestion(doc, ordered[index], colW);
      if (y > startY && y + h > pageBottom) break;
      y = drawQuestion(doc, ordered[index], rightX, y, colW);
      index += 1;
    }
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
