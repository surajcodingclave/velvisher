"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, PageHeader, StatCard } from "@/components/ui/card";
import { Table, THead, Th, Td } from "@/components/ui/table";
import { FeatureShowcase } from "@/components/feature-showcase";
import { questionsPath } from "@/lib/exam-types";
import { formatDateTime } from "@/lib/utils";
import { ArrowRight, Plus } from "lucide-react";

type Exam = {
  _id: string;
  title: string;
  code: string;
  status: string;
  examType?: string;
  scheduledAt?: string;
};

export default function AgencyPage() {
  const [exams, setExams] = useState<Exam[]>([]);

  useEffect(() => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((d) => setExams(d.exams || []))
      .catch(() => setExams([]));
  }, []);

  const stats = useMemo(() => {
    const scheduled = exams.filter((e) =>
      ["SCHEDULED", "DISTRIBUTED", "LIVE"].includes(e.status)
    ).length;
    const drafts = exams.filter((e) => e.status === "DRAFT").length;
    const ready = exams.filter((e) => e.status === "READY").length;
    return { scheduled, drafts, ready };
  }, [exams]);

  return (
    <div className="fade-up space-y-8">
      <PageHeader
        title="Agency overview"
        subtitle="Create papers, schedule release, and monitor exam status across centers."
        actions={
          <>
            <Link href="/agency/exams/new">
              <Button>
                <Plus size={16} /> New exam
              </Button>
            </Link>
            <Link href="/agency/centers">
              <Button variant="secondary">View centers</Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total exams" value={exams.length} hint="All agency papers" />
        <StatCard label="Drafts" value={stats.drafts} hint="Not yet extracted" />
        <StatCard label="Ready" value={stats.ready} hint="Paper generated" />
        <StatCard label="Scheduled / live" value={stats.scheduled} hint="In distribution" />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef2f7] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#0f172a]">Recent exams</h2>
            <p className="text-sm text-[#64748b]">Continue an in-progress workflow.</p>
          </div>
          <Link href="/agency/exams">
            <Button variant="secondary" size="sm">
              All exams <ArrowRight size={14} />
            </Button>
          </Link>
        </div>
        <Table>
          <THead>
            <tr>
              <Th>Title</Th>
              <Th>Code</Th>
              <Th>Status</Th>
              <Th>Schedule</Th>
            </tr>
          </THead>
          <tbody>
            {exams.slice(0, 6).map((exam) => (
              <tr key={exam._id} className="hover:bg-[#f8fafc]">
                <Td>
                  <Link
                    href={questionsPath(exam._id, exam.examType)}
                    className="font-medium text-[#0f172a] hover:text-[#4f6ef7]"
                  >
                    {exam.title}
                  </Link>
                </Td>
                <Td className="text-[#64748b]">{exam.code}</Td>
                <Td>
                  <Badge tone={exam.status}>{exam.status}</Badge>
                </Td>
                <Td className="text-[#64748b]">
                  {exam.scheduledAt ? formatDateTime(exam.scheduledAt) : "—"}
                </Td>
              </tr>
            ))}
            {!exams.length && (
              <tr>
                <Td colSpan={4} className="text-[#64748b]">
                  No exams yet. Create your first paper.
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
      </Card>

      <div>
        <h2 className="mb-4 text-base font-semibold text-[#0f172a]">Platform capabilities</h2>
        <FeatureShowcase />
      </div>
    </div>
  );
}
