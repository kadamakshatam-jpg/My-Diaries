import Image from "next/image";
import Link from "next/link";
import type { Fort, SiteStats } from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/types";

export function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 18"
      className={`h-4 w-60 text-gold ${className}`}
      aria-hidden
      fill="none"
      stroke="currentColor"
    >
      <path d="M0 9h70" strokeWidth="0.7" opacity="0.5" />
      <path d="M170 9h70" strokeWidth="0.7" opacity="0.5" />
      <path d="M82 9c8-7 14-7 20 0 6-7 12-7 20 0-8 7-14 7-20 0-6 7-12 7-20 0Z" strokeWidth="0.9" />
      <circle cx="120" cy="9" r="2.2" fill="currentColor" stroke="none" />
      <path d="M75 9h4M161 9h4" strokeWidth="0.9" />
    </svg>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "center",
  tone = "light",
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  align?: "center" | "left";
  tone?: "light" | "ink";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow && <p className={`eyebrow ${tone === "ink" ? "!text-[#641e24]" : ""}`}>{eyebrow}</p>}
      <h2
        className={`mt-3 text-3xl leading-tight sm:text-4xl md:text-[2.75rem] ${
          tone === "ink" ? "text-[#3a271b]" : "text-parchment"
        }`}
      >
        {title}
      </h2>
      <div className={`mt-5 ${align === "center" ? "flex justify-center" : ""}`}>
        <Ornament className={tone === "ink" ? "text-[#8a6a3a]" : ""} />
      </div>
      {intro && (
        <p
          className={`mt-5 font-body text-[1.08rem] leading-relaxed ${
            tone === "ink" ? "text-[#5f4530]" : "text-parchment/70"
          }`}
        >
          {intro}
        </p>
      )}
    </div>
  );
}

export function StatTile({ value, label, note }: { value: string | number; label: string; note?: string }) {
  return (
    <div className="relative border border-gold/25 bg-[#1f1410]/60 px-5 py-6 text-center">
      <div className="absolute inset-x-3 top-2 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
      <p className="font-display text-3xl text-gold-light sm:text-4xl">{value}</p>
      <p className="mt-2 font-display text-[0.58rem] uppercase tracking-[0.24em] text-parchment/60">{label}</p>
      {note && <p className="mt-1 font-diary text-[0.72rem] italic text-parchment/40">{note}</p>}
    </div>
  );
}

export function StatsStrip({ stats }: { stats: SiteStats }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <StatTile value={stats.visited} label="Forts visited" />
      <StatTile value={stats.wishlist} label="On the wishlist" />
      <StatTile value={stats.districts} label="Districts explored" />
      <StatTile value={stats.totalForts} label="Forts in the atlas" />
      <StatTile value={stats.photos} label="Photographs" />
      <StatTile value={stats.videos} label="Videos" />
    </div>
  );
}

export function FortCard({ fort, featured = false }: { fort: Fort; featured?: boolean }) {
  return (
    <Link
      href={`/fort/${fort.slug}`}
      className={`tilt-card group relative block overflow-hidden border border-gold/25 bg-[#1b110d] ${
        featured ? "sm:col-span-2" : ""
      }`}
    >
      <div className={`relative overflow-hidden ${featured ? "h-72 sm:h-80" : "h-56"}`}>
        <Image
          src={fort.heroImage}
          alt={`${fort.name}, ${fort.district}`}
          fill
          sizes={featured ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 100vw, 33vw"}
          className="object-cover transition-transform duration-[1400ms] group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#140c09] via-[#140c09]/25 to-transparent" />
        <div className="absolute left-3 top-3 flex gap-2">
          <span
            className={`border px-2 py-0.5 font-display text-[0.5rem] uppercase tracking-[0.18em] ${
              fort.visited
                ? "border-gold/60 bg-gold/15 text-gold-light"
                : "border-parchment/30 bg-ink-deep/50 text-parchment/70"
            }`}
          >
            {fort.visited ? "Visited" : fort.wishlisted ? "Wishlist" : "Not yet visited"}
          </span>
          <span className="border border-parchment/20 bg-ink-deep/50 px-2 py-0.5 font-display text-[0.5rem] uppercase tracking-[0.18em] text-parchment/70">
            {CATEGORY_LABELS[fort.category]}
          </span>
        </div>
        <div className="absolute inset-x-4 bottom-3">
          <p className="font-display text-xl tracking-[0.08em] text-parchment">{fort.name}</p>
          <p className="font-body text-[0.85rem] text-gold-light/90">
            {fort.district} {fort.elevation > 0 && <span className="text-parchment/50">· {fort.elevation} m</span>}
          </p>
        </div>
      </div>
      <div className="px-4 pb-4 pt-3">
        <p className="font-diary text-[0.95rem] italic leading-snug text-parchment/70 line-clamp-2">{fort.tagline}</p>
        <p className="mt-3 font-display text-[0.55rem] uppercase tracking-[0.22em] text-gold/70 transition-colors group-hover:text-gold-light">
          Open the chapter →
        </p>
      </div>
    </Link>
  );
}
