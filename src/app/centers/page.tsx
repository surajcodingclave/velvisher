"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, PageHeader, StatCard } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { Pagination, Table, THead, Th, Td } from "@/components/ui/table";
import { formatDateTime } from "@/lib/utils";
import { Download, KeyRound, Lock, Pencil, Plus, Trash2, Unlock, X } from "lucide-react";

type Center = {
  _id: string;
  name: string;
  code: string;
  city: string;
  state?: string;
  pincode?: string;
  address: string;
  capacity: number;
  contactName?: string;
  phone?: string;
  email?: string;
  loginId?: string;
};

type PaperItem = {
  available: boolean;
  exam: {
    title: string;
    code: string;
    subject: string;
  } | null;
  distribution: {
    _id: string;
    status: string;
    releaseAt: string;
  };
};

type Credentials = {
  loginId: string;
  password: string;
  centerCode: string;
};

const PAGE_SIZE = 8;
const emptyForm = {
  name: "",
  code: "",
  city: "",
  state: "",
  pincode: "",
  address: "",
  capacity: 200,
  contactName: "",
  phone: "",
  email: "",
};

export default function CentersPage() {
  const { data } = useSession();
  const role = data?.user?.role;
  const email = data?.user?.email?.toLowerCase() || "";
  const isCenter =
    role === "CENTER" ||
    email.includes("center@") ||
    email.endsWith("@center.velvisher.local");
  const canManage = !isCenter;
  const [centers, setCenters] = useState<Center[]>([]);
  const [papers, setPapers] = useState<PaperItem[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Center | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");

  async function load() {
    const res = await fetch("/api/centers", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoadError(data.error || "Could not load centers");
      setCenters([]);
      return;
    }
    setLoadError("");
    setCenters(data.centers || []);
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (role !== "ADMIN") return;
    fetch("/api/center/papers")
      .then((r) => r.json())
      .then((d) => setPapers(d.items || []))
      .catch(() => setPapers([]));
  }, [role]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return centers;
    return centers.filter((c) =>
      [c.name, c.code, c.city, c.address, c.contactName, c.loginId]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [centers, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const capacity = centers.reduce((sum, c) => sum + (c.capacity || 0), 0);

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setCredentials(null);
    setOpen(true);
  }

  function openEdit(center: Center) {
    setEditing(center);
    setForm({
      name: center.name,
      code: center.code,
      city: center.city,
      state: center.state || "",
      pincode: center.pincode || "",
      address: center.address,
      capacity: center.capacity,
      contactName: center.contactName || "",
      phone: center.phone || "",
      email: center.email || "",
    });
    setError("");
    setCredentials(null);
    setOpen(true);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    if (editing) {
      const res = await fetch(`/api/centers/${editing._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setBusy(false);
      if (!res.ok) {
        setError(data.error || "Could not update center");
        return;
      }
      setOpen(false);
      await load();
      return;
    }

    const res = await fetch("/api/centers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not add center");
      return;
    }
    setCredentials(data.credentials);
    await load();
  }

  async function deleteCenter(center: Center) {
    if (!window.confirm(`Delete center "${center.name}"? Login access will also be removed.`)) {
      return;
    }
    setDeletingId(center._id);
    const res = await fetch(`/api/centers/${center._id}`, { method: "DELETE" });
    setDeletingId(null);
    if (!res.ok) {
      const data = await res.json();
      window.alert(data.error || "Could not delete center");
      return;
    }
    setCenters((prev) => prev.filter((c) => c._id !== center._id));
  }

  async function resetPassword(center: Center) {
    if (!window.confirm(`Generate a new password for ${center.name}?`)) return;
    const res = await fetch(`/api/centers/${center._id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset-credentials" }),
    });
    const data = await res.json();
    if (!res.ok) {
      window.alert(data.error || "Could not generate password");
      return;
    }
    setCredentials(data.credentials);
    setOpen(true);
    setEditing(center);
  }

  return (
    <div className="fade-up space-y-8">
      <PageHeader
        title="All centers"
        subtitle="Add complete center details. A login ID and password is generated so the center can print papers."
        actions={
          canManage ? (
            <Button onClick={openAdd}>
              <Plus size={16} /> Add center
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Centers" value={centers.length} />
        <StatCard label="Total capacity" value={capacity} />
        <StatCard label="Queued papers" value={papers.length} />
      </div>

      {role === "ADMIN" && (
        <Card className="overflow-hidden">
          <div className="border-b border-[#eef2f7] px-5 py-4">
            <h2 className="text-base font-semibold text-[#0f172a]">
              {role === "CENTER" ? "Paper vault — print PDF" : "Center release monitor"}
            </h2>
            <p className="text-sm text-[#64748b]">Auto-refreshes every 15 seconds.</p>
          </div>
          <Table>
            <THead>
              <tr>
                <Th>Exam</Th>
                <Th>Release</Th>
                <Th>Status</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </THead>
            <tbody>
              {papers.map((item) => (
                <tr key={item.distribution._id} className="hover:bg-[#f8fafc]">
                  <Td>
                    <p className="font-medium">{item.exam?.title || "Exam paper"}</p>
                    <p className="text-xs text-[#64748b]">
                      {item.exam?.subject} · {item.exam?.code}
                    </p>
                  </Td>
                  <Td className="whitespace-nowrap text-[#64748b]">
                    {formatDateTime(item.distribution.releaseAt)}
                  </Td>
                  <Td>
                    <span className="inline-flex items-center gap-1.5">
                      {item.available ? (
                        <Unlock size={14} className="text-[#0f766e]" />
                      ) : (
                        <Lock size={14} className="text-[#b91c1c]" />
                      )}
                      <Badge tone={item.distribution.status}>
                        {item.distribution.status}
                      </Badge>
                    </span>
                  </Td>
                  <Td>
                    <div className="flex justify-end">
                      {item.available ? (
                        <a href={`/api/center/papers/${item.distribution._id}/download`}>
                          <Button size="sm">
                            <Download size={14} /> Print / Download PDF
                          </Button>
                        </a>
                      ) : (
                        <Button size="sm" disabled>
                          Waiting for schedule
                        </Button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
              {!papers.length && (
                <tr>
                  <Td colSpan={4} className="text-[#64748b]">
                    No papers queued for this center yet.
                  </Td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card>
      )}

      <div>
        <div className="mb-4">
          <SearchInput
            value={query}
            onChange={(v) => {
              setQuery(v);
              setPage(1);
            }}
            placeholder="Search centers by name, code, city, or login"
          />
        </div>
        {loadError && (
          <p className="mb-3 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {loadError}
          </p>
        )}
        <div className="card overflow-hidden">
          <Table>
            <THead>
              <tr>
                <Th>Center</Th>
                <Th>Contact</Th>
                <Th>Location</Th>
                <Th>Login ID</Th>
                <Th>Capacity</Th>
                {canManage && <Th className="text-right">Actions</Th>}
              </tr>
            </THead>
            <tbody>
              {rows.map((center) => (
                <tr key={center._id} className="hover:bg-[#f8fafc]">
                  <Td>
                    <p className="font-medium">{center.name}</p>
                    <Badge>{center.code}</Badge>
                  </Td>
                  <Td>
                    <p>{center.contactName || "—"}</p>
                    <p className="text-xs text-[#64748b]">{center.phone || "—"}</p>
                  </Td>
                  <Td className="text-[#64748b]">
                    {center.city}
                    {center.state ? `, ${center.state}` : ""}
                    <p className="text-xs">{center.address}</p>
                  </Td>
                  <Td className="text-xs text-[#64748b]">{center.loginId || "—"}</Td>
                  <Td>{center.capacity}</Td>
                  {canManage && (
                    <Td>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          type="button"
                          onClick={() => openEdit(center)}
                        >
                          <Pencil size={14} /> Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          type="button"
                          onClick={() => resetPassword(center)}
                        >
                          <KeyRound size={14} /> Password
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          type="button"
                          disabled={deletingId === center._id}
                          onClick={() => deleteCenter(center)}
                        >
                          <Trash2 size={14} />
                          {deletingId === center._id ? "..." : "Delete"}
                        </Button>
                      </div>
                    </Td>
                  )}
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <Td colSpan={canManage ? 6 : 5} className="text-[#64748b]">
                    No centers found.
                  </Td>
                </tr>
              )}
            </tbody>
          </Table>
          <Pagination page={page} pages={pages} onPage={setPage} />
        </div>
      </div>

      {open && canManage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#0f172a]">
                  {editing ? "Edit center" : "Add center"}
                </h2>
                <p className="text-sm text-[#64748b]">
                  {editing
                    ? "Update center details. Use Password to issue a new login."
                    : "Enter complete details. A center login ID and password will be generated."}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {credentials && (
              <div className="mb-5 rounded-[12px] border border-[#c7d2fe] bg-[#eceefe] p-4 text-sm">
                <p className="font-semibold text-[#0f172a]">Center login created</p>
                <p className="mt-2 text-[#334155]">
                  Login ID: <strong>{credentials.loginId}</strong>
                </p>
                <p className="text-[#334155]">
                  Password: <strong>{credentials.password}</strong>
                </p>
                <p className="mt-2 text-xs text-[#64748b]">
                  Share these with the center officer. They sign in on the Center panel to
                  download and print the exam PDF.
                </p>
              </div>
            )}

            {!credentials && (
              <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Center name</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Center code</Label>
                  <Input
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Contact person</Label>
                  <Input
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    required={!editing}
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required={!editing}
                  />
                </div>
                <div>
                  <Label>Email (optional login ID)</Label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="auto-generated if empty"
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
                <div>
                  <Label>City</Label>
                  <Input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>State</Label>
                  <Input
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Pincode</Label>
                  <Input
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>Full address</Label>
                  <Input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    required
                  />
                </div>
                {error && (
                  <p className="sm:col-span-2 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                  </p>
                )}
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={busy}>
                    {busy ? "Saving..." : editing ? "Save changes" : "Add & generate login"}
                  </Button>
                </div>
              </form>
            )}

            {credentials && (
              <div className="flex justify-end">
                <Button type="button" onClick={() => setOpen(false)}>
                  Done
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
