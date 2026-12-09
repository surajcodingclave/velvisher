"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  X,
} from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

function navForRole(role: string) {
  if (role === "CENTER") {
    return {
      overview: [] as NavItem[],
      workspace: [
        { href: "/center/papers", label: "Paper vault", icon: ClipboardList, exact: true },
      ],
    };
  }
  return {
    overview: [
      { href: "/agency", label: "Overview", icon: LayoutDashboard, exact: true },
    ],
    workspace: [
      { href: "/agency/exams", label: "Exams", icon: ClipboardList },
      { href: "/agency/exams/new", label: "New exam", icon: Plus, exact: true },
      { href: "/agency/centers", label: "All centers", icon: Building2, exact: true },
    ],
  };
}

function isActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  if (item.href === "/agency/exams") {
    return pathname.startsWith("/agency/exams") && pathname !== "/agency/exams/new";
  }
  return pathname.startsWith(item.href);
}

function NavLinks({
  items,
  pathname,
  onClick,
}: {
  items: NavItem[];
  pathname: string;
  onClick?: () => void;
}) {
  return (
    <div className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item);
        return (
          <Link
            key={item.href + item.label}
            href={item.href}
            onClick={onClick}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-150",
              active
                ? "bg-[#4f6ef7] text-white shadow-[0_8px_20px_rgba(79,110,247,0.28)]"
                : "text-[#c9d3ea] hover:bg-[#182445] hover:text-white"
            )}
          >
            <Icon size={17} strokeWidth={1.8} />
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

function SidebarBody({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const session = useSession();
  const data = session?.data;
  const pathname = usePathname();
  const role = data?.user?.role || "";
  const email = data?.user?.email?.toLowerCase() || "";
  const resolvedRole =
    role === "CENTER" ||
    Boolean(data?.user?.centerId) ||
    email.includes("center@") ||
    email.endsWith("@center.velvisher.local")
      ? "CENTER"
      : role || "EXAMINER";
  const nav = navForRole(resolvedRole);

  return (
    <>
      <div className="p-4">
        <div className="rounded-2xl border border-white/10 bg-[#182445] p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4f6ef7] text-sm font-semibold text-white">
            V
          </div>
          <p className="mt-3 text-sm font-semibold text-white">VELVISHER</p>
          <p className="mt-0.5 text-xs text-[#9aa8c7]">Exam Control Agency</p>
          <p className="mt-3 text-[11px] uppercase tracking-[0.12em] text-[#7d8db0]">
            {resolvedRole || "…"}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        {nav.overview.length > 0 && (
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7d8db0]">
              Overview
            </p>
            <NavLinks items={nav.overview} pathname={pathname} onClick={onNavigate} />
          </div>
        )}
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7d8db0]">
            Workspace
          </p>
          <NavLinks items={nav.workspace} pathname={pathname} onClick={onNavigate} />
        </div>
      </nav>

      <div className="border-t border-white/10 p-4">
        <p className="truncate text-sm font-medium text-white">
          {data?.user?.name || "Signed in"}
        </p>
        <p className="truncate text-xs text-[#9aa8c7]">{data?.user?.email}</p>
        <button
          type="button"
          className="mt-3 inline-flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-[#c9d3ea] transition hover:bg-[#182445] hover:text-white"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </>
  );
}

function ShellNav({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const data = session?.data;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const title = pathname.startsWith("/center/papers")
    ? "Paper vault"
    : pathname.startsWith("/agency/centers") || pathname.startsWith("/centers")
    ? "All centers"
    : pathname.startsWith("/agency/exams/new")
      ? "New exam"
      : pathname.includes("/edit")
        ? "Edit exam"
        : pathname.includes("/questions")
          ? "Questions"
          : pathname.includes("/paper")
            ? "Question paper"
            : pathname.includes("/distribute")
              ? "Distribution"
              : pathname.startsWith("/agency/exams")
                ? "Exams"
                : "Overview";

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[300px] flex-col bg-[#101A30] lg:flex">
        <SidebarBody />
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
          role="presentation"
        />
      )}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[300px] flex-col bg-[#101A30] transition lg:hidden",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <button
          type="button"
          className="absolute right-3 top-3 rounded-lg p-2 text-white"
          onClick={() => setOpen(false)}
          aria-label="Close sidebar"
        >
          <X size={18} />
        </button>
        <SidebarBody onNavigate={() => setOpen(false)} />
      </div>

      <div className="lg:pl-[300px]">
        <header className="sticky top-0 z-30 border-b border-[#e6eaf2] bg-white/90 backdrop-blur">
          <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="rounded-lg border border-[#e6eaf2] p-2 lg:hidden"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
              >
                <Menu size={18} />
              </button>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#94a3b8]">
                  Examination suite
                </p>
                <p className="text-base font-semibold text-[#0f172a]">{title}</p>
              </div>
            </div>
            <span className="rounded-full bg-[#eceefe] px-3 py-1 text-xs font-semibold text-[#4f6ef7]">
              {data?.user?.role ||
                (data?.user?.email?.toLowerCase().includes("center")
                  ? "CENTER"
                  : data?.user
                    ? "EXAMINER"
                    : "…")}
            </span>
          </div>
        </header>
        <main className="w-full min-w-0 px-4 py-7 sm:px-8">{children}</main>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-[#64748b]">
          Loading workspace...
        </div>
      }
    >
      <ShellNav>{children}</ShellNav>
    </Suspense>
  );
}
