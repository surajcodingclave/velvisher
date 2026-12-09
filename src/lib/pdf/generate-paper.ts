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
const CARD = "#F4F7FF";
const LINE = "#C5D0F0";
const MUTED = "#475569";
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

  const qaDefaults = [
    `This is the written question-and-answer paper.`,
    `It is worth ${meta.totalMarks} marks in total.`,
    `You have ${meta.durationMinutes} minutes to complete the paper.`,
    "Read each question carefully before you start writing.",
    "Write your answers in the lined space under each question.",
    "Marks for each question are shown in the coloured badge.",
    "Use clear handwriting. Extra sheets are not provided in this booklet.",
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

function typeLabel(type: ExtractedQuestion["type"]) {
  if (type === "LONG") return "Long answer";
  if (type === "FILL") return "Fill in the blank";
  if (type === "TRUE_FALSE") return "True / False";
  if (type === "MCQ") return "Multiple choice";
  return "Short answer";
}

function answerLineCount(q: ExtractedQuestion) {
  if (q.type === "LONG") return Math.min(14, Math.max(8, Math.round(q.marks * 2.2)));
  if (q.type === "FILL") return 3;
  return Math.min(8, Math.max(4, Math.round(q.marks * 1.6)));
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

  if (meta.examType !== "MCQ") {
    const y = doc.y + 10;
    const chipW = innerWidth(doc) / 3 - 6;
    [
      ["Duration", `${meta.durationMinutes} min`],
      ["Total marks", String(meta.totalMarks)],
      ["Paper code", meta.code],
    ].forEach(([label, value], i) => {
      const x = MARGIN + i * (chipW + 9);
      doc.roundedRect(x, y, chipW, 36, 8).fill(CARD);
      doc.roundedRect(x, y, 6, 36, 3).fill(ACCENT);
      doc.font("Helvetica").fontSize(8).fillColor(MUTED);
      doc.text(label.toUpperCase(), x + 14, y + 7, { width: chipW - 20 });
      doc.font("Helvetica-Bold").fontSize(12).fillColor(NAVY);
      doc.text(value, x + 14, y + 18, { width: chipW - 20 });
    });
    doc.y = y + 46;
  }

  doc.moveDown(0.5);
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

function measureQaBlock(doc: PdfDoc, q: ExtractedQuestion, width: number) {
  const textWidth = width - 72;
  doc.font("Helvetica").fontSize(12);
  const textH = doc.heightOfString(q.text, { width: textWidth });
  const lines = answerLineCount(q);
  return 58 + textH + 18 + lines * 18 + 16;
}

function drawQaQuestion(doc: PdfDoc, q: ExtractedQuestion, y: number) {
  const width = innerWidth(doc);
  const x = MARGIN;
  const textWidth = width - 72;
  doc.font("Helvetica").fontSize(12);
  const textH = doc.heightOfString(q.text, { width: textWidth });
  const lines = answerLineCount(q);
  const height = 58 + textH + 18 + lines * 18 + 16;

  doc.save();
  doc.roundedRect(x, y, width, height, 10).fill(CARD);
  doc.roundedRect(x, y, 8, height, 4).fill(ACCENT);
  doc.circle(x + 30, y + 26, 14).fill(NAVY);
  doc.font("Helvetica-Bold").fontSize(11).fillColor("#FFFFFF");
  doc.text(String(q.order), x + 16, y + 20, { width: 28, align: "center" });

  const badgeW = 58;
  doc.roundedRect(x + width - badgeW - 14, y + 14, badgeW, 22, 11).fill(GOLD);
  doc.font("Helvetica-Bold").fontSize(9).fillColor(NAVY);
  doc.text(`${q.marks} mk`, x + width - badgeW - 14, y + 19, {
    width: badgeW,
    align: "center",
  });

  doc.font("Helvetica").fontSize(8).fillColor(MUTED);
  doc.text(typeLabel(q.type).toUpperCase(), x + 52, y + 16, { width: 180 });

  doc.font("Helvetica").fontSize(12).fillColor(INK);
  doc.text(q.text, x + 52, y + 32, { width: textWidth });

  const linesStart = y + 46 + textH;
  doc.font("Helvetica").fontSize(8).fillColor(ACCENT);
  doc.text("Write your answer on the lines below", x + 52, linesStart, {
    width: textWidth,
  });

  let lineY = linesStart + 18;
  for (let i = 0; i < lines; i++) {
    doc.moveTo(x + 52, lineY).lineTo(x + width - 18, lineY).strokeColor(LINE).lineWidth(0.8).stroke();
    lineY += 18;
  }
  doc.restore();
  return y + height + 12;
}

function renderMcqQuestions(doc: PdfDoc, meta: PaperMeta, questions: ExtractedQuestion[]) {
  const colW = columnWidth(doc);
  const leftX = MARGIN;
  const rightX = MARGIN + colW + COL_GAP;
  let index = 0;
  let firstPage = true;

  while (index < questions.length) {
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

    while (index < questions.length) {
      const h = measureQuestion(doc, questions[index], colW);
      if (y > startY && y + h > pageBottom) break;
      y = drawQuestion(doc, questions[index], leftX, y, colW);
      index += 1;
    }

    y = startY;
    while (index < questions.length) {
      const h = measureQuestion(doc, questions[index], colW);
      if (y > startY && y + h > pageBottom) break;
      y = drawQuestion(doc, questions[index], rightX, y, colW);
      index += 1;
    }
  }
}

function renderQaQuestions(doc: PdfDoc, meta: PaperMeta, questions: ExtractedQuestion[]) {
  const width = innerWidth(doc);
  let firstPage = true;
  let index = 0;

  while (index < questions.length) {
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

    const pageBottom = doc.page.height - BOTTOM_BAR - 18;
    let y = Math.max(doc.y, TOP_BAR + 72);

    while (index < questions.length) {
      const h = measureQaBlock(doc, questions[index], width);
      if (y > TOP_BAR + 80 && y + h > pageBottom) break;
      if (h > pageBottom - (TOP_BAR + 80) && y > TOP_BAR + 80) break;
      y = drawQaQuestion(doc, questions[index], y);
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
  doc.on("data", (chunk) => chunks.push(chunk as Buffer));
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
