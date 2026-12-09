"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { Pagination, Table, THead, Th, Td } from "@/components/ui/table";
import { EXAM_TYPE_LABELS, questionsPath, type ExamType } from "@/lib/exam-types";
import { formatDateTime } from "@/lib/utils";
import { Pencil, Plus, Trash2 } from "lucide-react";

type Exam = {
  _id: string;
  title: string;
  subject: string;
  code: string;
  status: string;
  examType?: ExamType;
  scheduledAt?: string;
  totalMarks: number;
};

const PAGE_SIZE = 8;

export default function AgencyExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/exams");
    const data = await res.json();
    setExams(data.exams || []);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return exams;
    return exams.filter((exam) =>
      [exam.title, exam.subject, exam.code, exam.status]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [exams, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function deleteExam(id: string, title: string) {
    if (!window.confirm(`Delete exam "${title}"? This cannot be undone.`)) {
      return;
    }
    setDeletingId(id);
    const res = await fetch(`/api/exams/${id}`, { method: "DELETE" });
    setDeletingId(null);
    if (!res.ok) {
      const data = await res.json();
      window.alert(data.error || "Could not delete exam");
      return;
    }
    setExams((prev) => prev.filter((exam) => exam._id !== id));
  }

  return (
    <div className="fade-up">
      <PageHeader
        title="Exams"
        subtitle="Search, edit, or delete papers. Continue questions, PDF, or distribution."
        actions={
          <Link href="/agency/exams/new">
            <Button>
              <Plus size={16} /> New exam
            </Button>
          </Link>
        }
      />

      <div className="mb-4">
        <SearchInput
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search title, subject, code, or status"
        />
      </div>

      <div className="card overflow-hidden">
      <Table>
        <THead>
          <tr>
            <Th>Exam</Th>
            <Th>Subject</Th>
            <Th>Type</Th>
            <Th>Marks</Th>
            <Th>Status</Th>
            <Th>Schedule</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </THead>
        <tbody>
          {rows.map((exam) => (
            <tr key={exam._id} className="hover:bg-[#f8fafc]">
              <Td>
                <Link
                  href={questionsPath(exam._id, exam.examType)}
                  className="font-medium hover:text-[#4f6ef7]"
                >
                  {exam.title}
                </Link>
                <p className="text-xs text-[#64748b]">{exam.code}</p>
              </Td>
              <Td className="text-[#64748b]">{exam.subject}</Td>
              <Td className="text-[#64748b]">
                {EXAM_TYPE_LABELS[exam.examType === "MCQ" ? "MCQ" : "QA"]}
              </Td>
              <Td>{exam.totalMarks}</Td>
              <Td>
                <Badge tone={exam.status}>{exam.status}</Badge>
              </Td>
              <Td className="whitespace-nowrap text-[#64748b]">
                {exam.scheduledAt ? formatDateTime(exam.scheduledAt) : "—"}
              </Td>
              <Td>
                <div className="flex justify-end gap-2">
                  <Link href={`/agency/exams/${exam._id}/edit`}>
                    <Button variant="secondary" size="sm" type="button">
                      <Pencil size={14} /> Edit
                    </Button>
                  </Link>
                  <Button
                    variant="danger"
                    size="sm"
                    type="button"
                    disabled={deletingId === exam._id}
                    onClick={() => deleteExam(exam._id, exam.title)}
                  >
                    <Trash2 size={14} />
                    {deletingId === exam._id ? "Deleting..." : "Delete"}
                  </Button>
                </div>
              </Td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <Td colSpan={7} className="text-[#64748b]">
                No exams match this search.
              </Td>
            </tr>
          )}
        </tbody>
      </Table>
      <Pagination page={page} pages={pages} onPage={setPage} />
      </div>
    </div>
  );
}
