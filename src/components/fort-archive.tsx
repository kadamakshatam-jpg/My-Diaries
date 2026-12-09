"use client";

import { useMemo, useState } from "react";
import { FortCard } from "@/components/ui";
import { CATEGORY_FILTERS, type Fort } from "@/lib/types";

type FilterId = (typeof CATEGORY_FILTERS)[number]["id"];

export default function FortArchive({ forts }: { forts: Fort[] }) {
  const [filter, setFilter] = useState<FilterId>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return forts.filter((f) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "visited" && f.visited) ||
        (filter === "unvisited" && !f.visited) ||
        filter === f.category;
      const matchesQuery =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.district.toLowerCase().includes(q) ||
        f.region.toLowerCase().includes(q) ||
        f.tagline.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [forts, filter, query]);

  return (
    <div>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <label htmlFor="archive-search" className="sr-only">
            Search the archive
          </label>
          <input
            id="archive-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by fort, district or range…"
            className="field field-dark placeholder:text-parchment/35"
          />
        </div>
        <div className="hide-scrollbar flex gap-2 overflow-x-auto pb-1">
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`shrink-0 border px-3.5 py-2 font-display text-[0.58rem] uppercase tracking-[0.18em] transition-all ${
                filter === f.id
                  ? "border-gold bg-gold text-ink-deep"
                  : "border-gold/30 text-parchment/60 hover:border-gold/60 hover:text-parchment"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 font-diary text-sm italic text-parchment/45">
        {filtered.length} {filtered.length === 1 ? "chapter" : "chapters"} on the table
      </p>

      {filtered.length === 0 ? (
        <div className="mt-10 border border-dashed border-gold/30 px-6 py-16 text-center">
          <p className="font-display text-lg text-parchment/80">No fort answers to that name.</p>
          <p className="mt-2 font-diary italic text-parchment/50">
            Try a district, a range, or clear the filters.
          </p>
          <button
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
            className="btn btn-ghost mt-6"
          >
            Clear the search
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((fort) => (
            <FortCard key={fort.slug} fort={fort} />
          ))}
        </div>
      )}
    </div>
  );
}
