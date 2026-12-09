"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Award,
  Building2,
  GraduationCap,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

const NAV = [
  { href: "#about", label: "About" },
  { href: "#services", label: "Services" },
  { href: "#centres", label: "Centres" },
  { href: "#contact", label: "Contact" },
];

const SERVICES = [
  {
    title: "Board & university examinations",
    text: "End-to-end conduct of semester, annual, and professional qualifying examinations across affiliated campuses.",
  },
  {
    title: "Secure paper handling",
    text: "Confidential question papers, sealed packets, and timed release to authorised examination centres only.",
  },
  {
    title: "Centre supervision",
    text: "Invigilation standards, seating plans, and centre compliance visits before every major session.",
  },
  {
    title: "Candidate support",
    text: "Hall-ticket queries, accessibility arrangements, and a dedicated helpline during exam weeks.",
  },
];

const CENTRES = [
  { city: "New Delhi", hall: "North Campus Hall", seats: "320 seats" },
  { city: "Mumbai", hall: "Andheri Evaluation Centre", seats: "450 seats" },
  { city: "Bengaluru", hall: "Electronic City Hall", seats: "280 seats" },
  { city: "Kolkata", hall: "Salt Lake Centre", seats: "210 seats" },
];

const LEADERS = [
  { name: "Dr. Meera Sharma", role: "Chairperson" },
  { name: "Rajiv Malhotra", role: "Director of Examinations" },
  { name: "Anita Fernandes", role: "Head of Centres" },
];

export default function HomePage() {
  const [open, setOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("#about");
  const [service, setService] = useState(0);

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0f172a]">
      <div className="bg-gradient-to-r from-[#101A30] via-[#1e3a8a] to-[#4f6ef7] px-4 py-2 text-center text-xs font-medium text-white">
        Next session window: 15–22 December 2026 · Helpline 1800-120-8899 (9am–6pm)
      </div>

      <header className="sticky top-0 z-40 border-b border-[#e6eaf2] bg-white/90 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <a href="#top" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#101A30] to-[#4f6ef7] text-sm font-bold text-white shadow-md">
              V
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-wide">VELVISHER</span>
              <span className="block text-[11px] text-[#64748b]">Examination Agency</span>
            </span>
          </a>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setActiveNav(item.href)}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm font-medium transition",
                  activeNav === item.href
                    ? "bg-[#eceefe] text-[#4f6ef7]"
                    : "text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a]"
                )}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden sm:block">
              <Button>
                Agency login <ArrowRight size={16} />
              </Button>
            </Link>
            <button
              type="button"
              className="rounded-lg border border-[#e6eaf2] p-2 text-[#0f172a] md:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {open && (
          <div className="border-t border-[#e6eaf2] bg-white px-5 py-3 md:hidden">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => {
                  setActiveNav(item.href);
                  setOpen(false);
                }}
                className="block rounded-lg px-2 py-2.5 text-sm text-[#334155] hover:bg-[#eceefe]"
              >
                {item.label}
              </a>
            ))}
            <Link href="/login" className="mt-2 block">
              <Button className="w-full">Agency login</Button>
            </Link>
          </div>
        )}
      </header>

      <section
        id="top"
        className="relative overflow-hidden bg-gradient-to-br from-[#101A30] via-[#182445] to-[#1d4ed8] text-white"
      >
        <div className="pointer-events-none absolute -right-20 top-10 h-72 w-72 rounded-full bg-[#4f6ef7]/40 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-[#F59E0B]/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c7d2fe]">
              Established 2009 · National examination body
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              VELVISHER Examination Agency
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-[#c9d3ea]">
              An independent agency trusted by universities and professional boards to
              plan, conduct, and safeguard public examinations with fairness and dignity
              for every candidate.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#contact">
                <Button size="lg" className="bg-white text-[#101A30] hover:bg-[#eceefe]">
                  Contact the agency
                </Button>
              </a>
              <a href="#services">
                <Button
                  size="lg"
                  variant="secondary"
                  className="border-white/20 bg-white/10 text-white hover:bg-white/20"
                >
                  Our services
                </Button>
              </a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              ["18+", "Years of service"],
              ["140", "Partner centres"],
              ["2.4L", "Candidates last year"],
              ["99.2%", "On-time sessions"],
            ].map(([n, l]) => (
              <motion.div
                key={l}
                whileHover={{ y: -4 }}
                className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur"
              >
                <p className="text-2xl font-semibold text-white">{n}</p>
                <p className="mt-1 text-xs text-[#c9d3ea]">{l}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-6xl px-5 py-16">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4f6ef7]">
          About the agency
        </p>
        <h2 className="mt-2 max-w-2xl text-2xl font-semibold">
          We exist so every hall, every paper, and every result is handled with care.
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#64748b]">
          VELVISHER is a dummy profile for demonstration: a national examination agency
          headquartered in New Delhi, working with state universities, skill boards, and
          professional councils. Our mandate is impartial conduct — from the first
          notice of examination to the last centre closing its doors.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Integrity first",
              text: "Sealed papers, dual custody, and surprise audits at partner halls.",
            },
            {
              icon: Users,
              title: "Candidate first",
              text: "Clear instructions, extra time where approved, and a public grievance desk.",
            },
            {
              icon: Award,
              title: "Recognised partners",
              text: "Dummy affiliations with 40+ universities and 12 professional bodies.",
            },
          ].map((item) => (
            <article
              key={item.title}
              className="rounded-[16px] border border-[#e6eaf2] bg-white p-5 transition hover:-translate-y-1 hover:border-[#4f6ef7] hover:shadow-lg"
            >
              <item.icon className="text-[#4f6ef7]" size={22} />
              <h3 className="mt-3 font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#64748b]">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="services" className="border-y border-[#e6eaf2] bg-white py-16">
        <div className="mx-auto max-w-6xl px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4f6ef7]">
            Services
          </p>
          <h2 className="mt-2 text-2xl font-semibold">What the agency delivers</h2>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((item, i) => (
              <button
                key={item.title}
                type="button"
                onClick={() => setService(i)}
                onMouseEnter={() => setService(i)}
                className={cn(
                  "rounded-[16px] border p-5 text-left transition",
                  service === i
                    ? "border-[#4f6ef7] bg-[#eceefe]"
                    : "border-[#e6eaf2] bg-[#f8fafc] hover:border-[#c7d2fe]"
                )}
              >
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="mt-2 text-sm leading-6 text-[#64748b]">{item.text}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="centres" className="mx-auto max-w-6xl px-5 py-16">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4f6ef7]">
          Examination centres
        </p>
        <h2 className="mt-2 text-2xl font-semibold">Dummy partner halls</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CENTRES.map((c) => (
            <article
              key={c.city}
              className="rounded-[16px] border border-[#e6eaf2] bg-white p-5 transition hover:-translate-y-1 hover:border-[#4f6ef7] hover:shadow-md"
            >
              <Building2 className="text-[#4f6ef7]" size={20} />
              <h3 className="mt-3 font-semibold">{c.city}</h3>
              <p className="mt-1 text-sm text-[#64748b]">{c.hall}</p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[#94a3b8]">
                {c.seats}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-12">
          <h3 className="text-lg font-semibold">Leadership (dummy)</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {LEADERS.map((p) => (
              <div
                key={p.name}
                className="flex items-center gap-3 rounded-[16px] border border-[#e6eaf2] bg-white p-4"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eceefe] text-sm font-semibold text-[#4f6ef7]">
                  {p.name
                    .split(" ")
                    .slice(-2)
                    .map((w) => w[0])
                    .join("")}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{p.name}</span>
                  <span className="block text-xs text-[#64748b]">{p.role}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="border-t border-[#e6eaf2] bg-white py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4f6ef7]">
              Contact
            </p>
            <h2 className="mt-2 text-2xl font-semibold">Agency office</h2>
            <p className="mt-3 text-sm leading-7 text-[#64748b]">
              Dummy address for this preview. Visit or write during working days,
              Monday–Friday, 9:30am–5:30pm IST.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-[#334155]">
              <li className="flex gap-2">
                <MapPin size={16} className="mt-0.5 text-[#4f6ef7]" />
                4th Floor, Examination House, CGO Complex, New Delhi 110003
              </li>
              <li className="flex gap-2">
                <Phone size={16} className="mt-0.5 text-[#4f6ef7]" />
                1800-120-8899 · +91 11 2460 2200
              </li>
              <li className="flex gap-2">
                <Mail size={16} className="mt-0.5 text-[#4f6ef7]" />
                office@velvisher.agency
              </li>
              <li className="flex gap-2">
                <GraduationCap size={16} className="mt-0.5 text-[#4f6ef7]" />
                Public notice board · Winter session 2026 timetable (sample)
              </li>
            </ul>
          </div>
          <form
            className="rounded-[16px] border border-[#e6eaf2] bg-[#F7F9FC] p-6"
            onSubmit={(e) => e.preventDefault()}
          >
            <p className="text-sm font-semibold">Write to the agency</p>
            <input
              className="mt-4 h-10 w-full rounded-[10px] border border-[#e6eaf2] bg-white px-3 text-sm"
              placeholder="Your name"
            />
            <input
              className="mt-3 h-10 w-full rounded-[10px] border border-[#e6eaf2] bg-white px-3 text-sm"
              placeholder="Email or phone"
            />
            <textarea
              className="mt-3 min-h-24 w-full rounded-[10px] border border-[#e6eaf2] bg-white px-3 py-2 text-sm"
              placeholder="Message (dummy form — not sent)"
            />
            <Button type="submit" className="mt-4">
              Send message
            </Button>
          </form>
        </div>
      </section>

      <footer className="bg-gradient-to-br from-[#101A30] via-[#15203d] to-[#1e3a8a] text-[#c9d3ea]">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-lg font-semibold text-white">VELVISHER</p>
            <p className="mt-2 text-sm leading-6">
              Examination Agency — dummy public website for the winter 2026 showcase.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#93c5fd]">
              Explore
            </p>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              {NAV.map((item) => (
                <a key={item.href} href={item.href} className="hover:text-white">
                  {item.label}
                </a>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#93c5fd]">
              For centres
            </p>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              <span>Invigilator handbook (sample)</span>
              <span>Seating chart template</span>
              <Link href="/login" className="text-white hover:underline">
                Centre / agency login
              </Link>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#93c5fd]">
              Office hours
            </p>
            <p className="mt-3 text-sm">Mon–Fri 9:30am–5:30pm</p>
            <p className="mt-1 text-sm">Exam weeks: 8am–8pm helpline</p>
            <a
              href="tel:18001208899"
              className="mt-3 inline-flex rounded-full bg-[#4f6ef7] px-4 py-2 text-sm font-medium text-white hover:bg-[#3d5ce8]"
            >
              Call 1800-120-8899
            </a>
          </div>
        </div>
        <div className="border-t border-white/10 px-5 py-4 text-center text-xs text-[#9aa8c7]">
          © 2026 VELVISHER Examination Agency · Dummy content for preview · New Delhi
        </div>
      </footer>
    </div>
  );
}
