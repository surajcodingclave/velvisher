"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FeatureShowcase } from "@/components/feature-showcase";
import { Building2, ClipboardList } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <header className="border-b border-[#e6eaf2] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#101A30] text-sm font-semibold text-white">
              V
            </div>
            <p className="text-sm font-semibold text-[#0f172a]">VELVISHER</p>
          </div>
          <Link href="/login">
            <Button>Sign in</Button>
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4f6ef7]">
          Examination management
        </p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-[#0f172a] sm:text-5xl">
          Agency console and center vault in one suite.
        </h1>
        <p className="mt-4 max-w-xl text-base text-[#64748b]">
          Schedule papers, extract questions, generate PDFs, and release them to every
          center on time.
        </p>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-10 md:grid-cols-2">
        <article className="card p-7">
          <ClipboardList className="text-[#4f6ef7]" size={22} />
          <h2 className="mt-4 text-lg font-semibold">Exam agency panel</h2>
          <p className="mt-2 text-sm text-[#64748b]">
            Multi-step workflow for schedule, AI questions, PDF, and distribution.
          </p>
          <Link href="/login" className="mt-6 inline-block">
            <Button>Agency sign in</Button>
          </Link>
        </article>
        <article className="card p-7">
          <Building2 className="text-[#4f6ef7]" size={22} />
          <h2 className="mt-4 text-lg font-semibold">All centers panel</h2>
          <p className="mt-2 text-sm text-[#64748b]">
            Center directory and time-locked paper vault with unlock status.
          </p>
          <Link href="/login" className="mt-6 inline-block">
            <Button variant="secondary">Center sign in</Button>
          </Link>
        </article>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-16">
        <h2 className="mb-4 text-lg font-semibold">Features</h2>
        <FeatureShowcase />
      </section>
    </div>
  );
}
