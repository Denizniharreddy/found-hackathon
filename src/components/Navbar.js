"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, MessageSquare } from "lucide-react";
import { FOCUS_RING } from "@/lib/ui";

const NAV_LINKS = [
  { id: "tags", href: "/#tags", label: "NFC Tags" },
  { id: "inbox", href: "/#inbox", label: "Inbox" },
  { id: "report", href: "/#report", label: "Reports" },
  { id: "map", href: "/#map", label: "Map" },
  { id: "matches", href: "/#matches", label: "Matches" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState("tags");

  useEffect(() => {
    const sections = NAV_LINKS.map((item) =>
      document.getElementById(item.id)
    ).filter(Boolean);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 sm:px-6">
      <div className="liquid-glass mx-auto max-w-6xl rounded-lg px-3.5 sm:px-5">
        <div className="flex h-14 items-center justify-between gap-2 sm:gap-4">
          {/* Desktop Navigation (no logo or icon) */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 md:flex"
          >
            <Link
              href="/"
              className={`rounded-md border border-transparent px-2.5 py-1.5 font-mono text-xs font-medium text-slate-700 transition-all duration-150 hover:border-emerald-600/25 hover:bg-emerald-50/60 hover:text-emerald-800 motion-reduce:transition-none lg:px-3 ${FOCUS_RING}`}
            >
              Overview
            </Link>
            {NAV_LINKS.map((link) => {
              const isActive = activeId === link.id;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setActiveId(link.id)}
                  className={`rounded-md border px-2.5 py-1.5 font-mono text-xs transition-all duration-150 motion-reduce:transition-none lg:px-3 ${FOCUS_RING} ${
                    isActive
                      ? "border-emerald-600/35 bg-emerald-50/90 font-semibold text-emerald-800 shadow-2xs"
                      : "border-transparent font-medium text-slate-700 hover:border-emerald-600/25 hover:bg-emerald-50/60 hover:text-emerald-800"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Mobile Compact Home Link (no logo or icon) */}
          <Link
            href="/"
            className={`rounded-md px-2 py-1 font-mono text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 md:hidden ${FOCUS_RING}`}
          >
            Overview
          </Link>

          {/* Desktop Right Action */}
          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <Link
              href="/#inbox"
              onClick={() => setActiveId("inbox")}
              className={`inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-1.5 font-mono text-xs font-semibold text-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${FOCUS_RING}`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Private Inbox
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            className={`inline-flex items-center justify-center rounded-md border border-emerald-700/25 bg-white/90 p-2 text-emerald-700 transition-colors hover:border-emerald-600/50 hover:bg-emerald-50 md:hidden ${FOCUS_RING}`}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Floating Dropdown Menu */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="mx-auto mt-2 max-w-6xl rounded-lg border border-emerald-900/15 bg-white/95 p-3 shadow-xl backdrop-blur-xl md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1.5">
            {NAV_LINKS.map((link) => {
              const isActive = activeId === link.id;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => {
                    setActiveId(link.id);
                    setMobileOpen(false);
                  }}
                  className={`rounded-md border px-3 py-2.5 font-mono text-sm transition-colors ${FOCUS_RING} ${
                    isActive
                      ? "border-emerald-600/35 bg-emerald-50 font-semibold text-emerald-800"
                      : "border-transparent font-medium text-slate-700 hover:border-emerald-600/25 hover:bg-emerald-50/70 hover:text-emerald-800"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="mt-2 border-t border-slate-200/80 pt-3">
              <Link
                href="/#inbox"
                onClick={() => {
                  setActiveId("inbox");
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 font-mono text-xs font-semibold text-white transition-colors hover:bg-emerald-700 ${FOCUS_RING}`}
              >
                <MessageSquare className="h-4 w-4" />
                Open Private Inbox
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
