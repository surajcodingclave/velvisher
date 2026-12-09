"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { Lock, Unlock } from "lucide-react";

type Item = {
  available: boolean;
  exam: {
    _id: string;
    title: string;
    code: string;
    subject: string;
    scheduledAt?: string;
    status: string;
  } | null;
  distribution: {
    _id: string;
    status: string;
    releaseAt: string;
    releasedAt?: string;
  };
};

export default function CenterPapersPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/center/papers");
    const data = await res.json();
    setItems(data.items || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="fade-up space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[#0f172a]">
          Center paper vault
        </h1>
        <p className="mt-1 text-sm text-[#64748b]">
          This is your center panel. Papers stay sealed until the scheduled release time.
        </p>
      </div>

      {loading && <p className="text-sm text-[#64748b]">Loading papers…</p>}

      <div className="grid gap-3">
        {items.map((item) => (
          <div key={item.distribution._id} className="card p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-[#0f172a]">
                  {item.exam?.title || "Exam"}
                </p>
                <p className="text-sm text-[#64748b]">
                  {item.exam?.subject} · {item.exam?.code}
                </p>
                <p className="mt-2 text-xs text-[#64748b]">
                  Release: {formatDateTime(item.distribution.releaseAt)} · Status:{" "}
                  {item.distribution.status}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {item.available ? (
                  <span className="inline-flex items-center gap-1 text-sm text-[#0f766e]">
                    <Unlock size={16} /> Unlocked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-sm text-[#b91c1c]">
                    <Lock size={16} /> Sealed
                  </span>
                )}
                {item.available ? (
                  <a href={`/api/center/papers/${item.distribution._id}/download`}>
                    <Button>Download PDF</Button>
                  </a>
                ) : (
                  <Button disabled>Waiting for schedule</Button>
                )}
              </div>
            </div>
          </div>
        ))}
        {!loading && !items.length && (
          <p className="card p-5 text-sm text-[#64748b]">
            No papers assigned to this center yet.
          </p>
        )}
      </div>
    </div>
  );
}
