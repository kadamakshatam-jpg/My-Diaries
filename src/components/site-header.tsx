"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "The Map" },
  { href: "/forts", label: "The Archive" },
  { href: "/journal", label: "My Journal" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (pathname.startsWith("/admin")) return null;

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-ink-deep/95 backdrop-blur-md border-b border-gold/25 shadow-[0_18px_40px_-30px_#000]"
          : "bg-gradient-to-b from-ink-deep/95 to-ink-deep/40 backdrop-blur-[2px] border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
        <Link href="/" className="group flex items-center gap-3" aria-label="My Fort Diaries — home">
          <CrestMark />
          <span className="leading-tight">
            <span className="block font-display text-[0.95rem] tracking-[0.3em] text-parchment transition-colors group-hover:text-gold-light sm:text-[1.05rem]">
              MY FORT DIARIES
            </span>
            <span className="block font-diary text-[0.62rem] tracking-[0.16em] text-gold/80 italic">
              a Maratha heritage atlas
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`font-display text-[0.68rem] uppercase tracking-[0.24em] transition-colors ${
                  active ? "text-gold-light" : "text-parchment/70 hover:text-parchment"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/admin"
            className="border border-gold/35 px-4 py-2 font-display text-[0.62rem] uppercase tracking-[0.2em] text-gold/80 transition-colors hover:border-gold hover:text-gold-light"
          >
            Keeper&apos;s Desk
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-10 w-10 items-center justify-center border border-gold/30 text-gold md:hidden"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          <span className="relative block h-3 w-5">
            <span
              className={`absolute left-0 h-px w-full bg-current transition-all ${open ? "top-1.5 rotate-45" : "top-0"}`}
            />
            <span
              className={`absolute left-0 top-1.5 h-px w-full bg-current transition-opacity ${open ? "opacity-0" : "opacity-100"}`}
            />
            <span
              className={`absolute left-0 h-px w-full bg-current transition-all ${open ? "top-1.5 -rotate-45" : "top-3"}`}
            />
          </span>
        </button>
      </div>

      {open && (
        <nav className="border-t border-gold/20 bg-ink-deep/98 px-6 pb-6 pt-2 md:hidden" aria-label="Mobile">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block border-b border-gold/10 py-3 font-display text-[0.72rem] uppercase tracking-[0.24em] text-parchment/85"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/admin"
            className="mt-4 block border border-gold/35 py-3 text-center font-display text-[0.66rem] uppercase tracking-[0.2em] text-gold"
          >
            Keeper&apos;s Desk
          </Link>
        </nav>
      )}
    </header>
  );
}

function CrestMark() {
  return (
    <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <circle cx="20" cy="20" r="18.5" fill="none" stroke="#B58A43" strokeWidth="0.8" opacity="0.65" />
      <circle cx="20" cy="20" r="15" fill="none" stroke="#B58A43" strokeWidth="0.4" opacity="0.5" />
      <path
        d="M20 6.5 L23 12 L20 14.5 L17 12 Z"
        fill="#C69B55"
        opacity="0.95"
      />
      <path
        d="M11 30.5 V21 L14.5 24 L20 17.5 L25.5 24 L29 21 V30.5 Z"
        fill="#641E24"
        stroke="#B58A43"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path d="M16.5 30.5 V26 a3.5 3.5 0 0 1 7 0 v4.5" fill="none" stroke="#E8D5AC" strokeWidth="0.9" />
      <path d="M8 32.5 H32" stroke="#B58A43" strokeWidth="0.7" />
    </svg>
  );
}
