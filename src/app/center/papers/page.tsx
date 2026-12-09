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
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
          Center paper vault
        </h2>
        <p className="text-sm text-[var(--muted)]">
          Sealed until release time. Auto-refreshes every 15 seconds.
        </p>
      </div>

      {loading && <p className="text-sm text-[var(--muted)]">Loading...</p>}

      <div className="grid gap-3">
        {items.map((item) => (
          <div key={item.distribution._id} className="surface p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-[var(--ink)]">
                  {item.exam?.title || "Exam"}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {item.exam?.subject} · {item.exam?.code}
                </p>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Release: {formatDateTime(item.distribution.releaseAt)} ·
                  Status: {item.distribution.status}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {item.available ? (
                  <span className="inline-flex items-center gap-1 text-sm text-[var(--success)]">
                    <Unlock size={16} /> Unlocked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-sm text-[var(--danger)]">
                    <Lock size={16} /> Sealed
                  </span>
                )}
                {item.available ? (
                  <a
                    href={`/api/center/papers/${item.distribution._id}/download`}
                  >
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
          <p className="text-sm text-[var(--muted)]">
            No papers assigned to this center yet.
          </p>
        )}
      </div>
    </div>
  );
}
