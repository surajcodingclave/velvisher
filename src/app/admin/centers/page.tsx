"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type Center = {
  _id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  capacity: number;
};

export default function AdminCentersPage() {
  const [centers, setCenters] = useState<Center[]>([]);
  const [form, setForm] = useState({
    name: "",
    code: "",
    city: "",
    address: "",
    capacity: 200,
  });
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/centers");
    const data = await res.json();
    setCenters(data.centers || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/centers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create center");
      return;
    }
    setForm({ name: "", code: "", city: "", address: "", capacity: 200 });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-3xl">
          Exam centers
        </h2>
        <p className="text-sm text-[var(--muted)]">
          Manage centers that receive scheduled papers.
        </p>
      </div>

      <form onSubmit={onSubmit} className="surface grid gap-4 p-6 md:grid-cols-2">
        <div>
          <Label>Name</Label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div>
          <Label>Code</Label>
          <Input
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            required
          />
        </div>
        <div>
          <Label>City</Label>
          <Input
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            required
          />
        </div>
        <div>
          <Label>Capacity</Label>
          <Input
            type="number"
            value={form.capacity}
            onChange={(e) =>
              setForm({ ...form, capacity: Number(e.target.value) })
            }
            required
          />
        </div>
        <div className="md:col-span-2">
          <Label>Address</Label>
          <Input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />
        </div>
        {error && <p className="text-sm text-red-700 md:col-span-2">{error}</p>}
        <div className="md:col-span-2">
          <Button type="submit">Add center</Button>
        </div>
      </form>

      <div className="grid gap-3">
        {centers.map((center) => (
          <div key={center._id} className="surface p-4">
            <p className="font-semibold text-[var(--ink)]">{center.name}</p>
            <p className="text-sm text-[var(--muted)]">
              {center.code} · {center.city} · capacity {center.capacity}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">{center.address}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
