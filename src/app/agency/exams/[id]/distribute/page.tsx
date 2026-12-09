"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ExamWizardStepper } from "@/components/exam-wizard-stepper";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

type Center = { _id: string; name: string; code: string; city: string };

export default function ExamDistributePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const examId = params.id;
  const [centers, setCenters] = useState<Center[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [scheduledAt, setScheduledAt] = useState("");
  const [releaseAt, setReleaseAt] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([fetch("/api/centers"), fetch(`/api/exams/${examId}`)]).then(
      async ([cRes, eRes]) => {
        const centersData = await cRes.json();
        const examData = await eRes.json();
        setCenters(centersData.centers || []);
        if (examData.exam?.scheduledAt) {
          const iso = examData.exam.scheduledAt;
          setScheduledAt(iso.slice(0, 16));
        }
        if (examData.exam?.releaseAt) {
          setReleaseAt(examData.exam.releaseAt.slice(0, 16));
        }
        if (examData.exam?.centerIds?.length) {
          setSelected(examData.exam.centerIds.map(String));
        }
      }
    );
  }, [examId]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const res = await fetch(`/api/exams/${examId}/schedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheduledAt: new Date(scheduledAt).toISOString(),
        releaseAt: releaseAt
          ? new Date(releaseAt).toISOString()
          : new Date(scheduledAt).toISOString(),
        centerIds: selected,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMessage(data.error || "Scheduling failed");
      return;
    }
    setMessage("Exam scheduled — papers will auto-release to selected centers.");
    setTimeout(() => router.push("/agency/centers"), 1200);
  }

  return (
    <div className="w-full space-y-6 fade-up">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[#0f172a]">
          Distribute to centers
        </h1>
        <p className="text-sm text-[#64748b]">
          Step 4 — choose every center; sealed vaults unlock at the release time.
        </p>
      </div>

      <ExamWizardStepper examId={examId} current="distribute" />

      <form onSubmit={onSubmit} className="card space-y-6 p-6">
        <p className="text-sm text-[#64748b]">
          Need to adjust schedule? Update times below or{" "}
          <Link href="/agency/exams/new" className="font-medium text-[#4f6ef7] hover:underline">
            create a new exam
          </Link>{" "}
          for a fresh identity block.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Exam start</Label>
            <Input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              required
            />
          </div>
          <div>
            <Label>Release time</Label>
            <Input
              type="datetime-local"
              value={releaseAt}
              onChange={(e) => setReleaseAt(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label>Select centers</Label>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {centers.map((center) => {
              const checked = selected.includes(center._id);
              return (
                <label
                  key={center._id}
                  className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-[#e6eaf2] bg-white px-3 py-3 text-sm hover:border-[#4f6ef7]/40"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelected((prev) =>
                        checked
                          ? prev.filter((id) => id !== center._id)
                          : [...prev, center._id]
                      )
                    }
                  />
                  <span>
                    <span className="font-semibold text-[#0f172a]">{center.name}</span>
                    <span className="mt-0.5 block text-xs text-[#64748b]">
                      {center.code} · {center.city}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {scheduledAt && (
          <p className="text-xs text-[#64748b]">
            Centers will see release at {formatDateTime(scheduledAt)} unless a separate release
            time is set.
          </p>
        )}

        {message && <p className="text-sm text-[#0f766e]">{message}</p>}

        <div className="flex justify-between gap-3">
          <Link href={`/agency/exams/${examId}/paper`}>
            <Button type="button" variant="secondary">
              Back
            </Button>
          </Link>
          <Button type="submit" disabled={busy || selected.length === 0}>
            {busy ? "Scheduling..." : "Schedule & send to centers"}
          </Button>
        </div>
      </form>
    </div>
  );
}