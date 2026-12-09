"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { MediaItem } from "@/lib/types";

export default function Gallery({
  items,
  fortName,
  tone = "dark",
}: {
  items: MediaItem[];
  fortName: string;
  tone?: "dark" | "light";
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [tab, setTab] = useState<"all" | "photo" | "video">("all");

  const visible = items.filter((i) => tab === "all" || i.type === tab);
  const photos = items.filter((i) => i.type === "photo").length;
  const videos = items.filter((i) => i.type === "video").length;

  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setOpen((o) => (o === null ? o : (o + 1) % visible.length));
      if (e.key === "ArrowLeft")
        setOpen((o) => (o === null ? o : (o - 1 + visible.length) % visible.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, visible.length, close]);

  const current = open !== null ? visible[open] : null;
  const light = tone === "light";

  if (!items.length) {
    return (
      <div
        className={`border border-dashed px-6 py-14 text-center ${
          light ? "border-[#5f4530]/40" : "border-gold/25"
        }`}
      >
        <p className={`font-display text-sm uppercase tracking-[0.2em] ${light ? "text-[#3a271b]" : "text-parchment/80"}`}>
          The album is still empty
        </p>
        <p className={`mx-auto mt-3 max-w-md font-diary text-[0.95rem] italic ${light ? "text-[#5f4530]" : "text-parchment/50"}`}>
          Photographs and videos added from the Keeper&apos;s Desk will be hung here.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className={`font-diary text-sm italic ${light ? "text-[#5f4530]" : "text-parchment/50"}`}>
          {photos} photograph{photos === 1 ? "" : "s"}
          {videos > 0 ? ` · ${videos} video${videos === 1 ? "" : "s"}` : ""}
        </p>
        <div className="flex gap-2">
          {(["all", "photo", "video"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setOpen(null);
              }}
              disabled={t === "video" && videos === 0}
              className={`border px-3 py-1.5 font-display text-[0.52rem] uppercase tracking-[0.18em] transition-colors disabled:opacity-30 ${
                tab === t
                  ? light
                    ? "border-[#641e24] bg-[#641e24] text-[#f0e0bc]"
                    : "border-gold bg-gold text-ink-deep"
                  : light
                    ? "border-[#5f4530]/40 text-[#5f4530] hover:border-[#641e24]"
                    : "border-gold/30 text-parchment/60 hover:border-gold/70"
              }`}
            >
              {t === "all" ? "Everything" : t === "photo" ? "Photographs" : "Videos"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setOpen(i)}
            className={`group relative block overflow-hidden border text-left ${
              light ? "border-[#5f4530]/40" : "border-gold/25"
            } ${i === 0 ? "sm:col-span-2" : ""}`}
            aria-label={`Open ${item.caption || item.type} in the album viewer`}
          >
            <div className={`relative ${i === 0 ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
              {item.type === "video" ? (
                <>
                  <video
                    src={item.url}
                    className="h-full w-full object-cover"
                    muted
                    playsInline
                    preload="metadata"
                  />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/60 bg-ink-deep/70 text-gold">
                      ▶
                    </span>
                  </span>
                </>
              ) : (
                <Image
                  src={item.url}
                  alt={item.caption || `${fortName} photograph`}
                  fill
                  sizes={i === 0 ? "(max-width: 640px) 100vw, 66vw" : "(max-width: 640px) 100vw, 33vw"}
                  className="object-cover transition-transform duration-[1200ms] group-hover:scale-[1.04]"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f0a08]/85 via-transparent to-transparent opacity-80" />
              {item.favourite && (
                <span className="absolute right-2 top-2 border border-gold/60 bg-[#0f0a08]/70 px-2 py-0.5 font-display text-[0.45rem] uppercase tracking-[0.16em] text-gold-light">
                  ★ Favourite
                </span>
              )}
              <div className="absolute inset-x-3 bottom-2">
                {item.caption && (
                  <p className="font-body text-[0.92rem] leading-snug text-parchment">{item.caption}</p>
                )}
                {item.date && (
                  <p className="font-diary text-[0.72rem] italic text-gold-light/80">{item.date}</p>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {current && (
        <div
          className="fixed inset-0 z-[90] flex flex-col bg-[#080605]/97 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Album viewer"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-[0.55rem] uppercase tracking-[0.24em] text-gold/70">
                {fortName} · {open! + 1} / {visible.length}
              </p>
              {current.caption && (
                <p className="mt-1 font-body text-lg text-parchment">{current.caption}</p>
              )}
            </div>
            <button
              type="button"
              onClick={close}
              className="border border-gold/40 px-3 py-1.5 font-display text-[0.55rem] uppercase tracking-[0.2em] text-parchment/80 hover:bg-gold hover:text-ink-deep"
            >
              Close ✕
            </button>
          </div>

          <div className="relative mt-4 flex flex-1 items-center justify-center overflow-hidden">
            {current.type === "video" ? (
              <video
                key={current.url}
                src={current.url}
                controls
                autoPlay
                className="max-h-full max-w-full"
              />
            ) : (
              <Image
                key={current.url}
                src={current.url}
                alt={current.caption || `${fortName} photograph`}
                width={1600}
                height={1100}
                className="max-h-full w-auto object-contain"
                sizes="90vw"
              />
            )}
            <button
              type="button"
              onClick={() => setOpen((o) => (o === null ? o : (o - 1 + visible.length) % visible.length))}
              className="absolute left-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-gold/40 bg-ink-deep/70 text-gold hover:bg-gold hover:text-ink-deep"
              aria-label="Previous item"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setOpen((o) => (o === null ? o : (o + 1) % visible.length))}
              className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-gold/40 bg-ink-deep/70 text-gold hover:bg-gold hover:text-ink-deep"
              aria-label="Next item"
            >
              ›
            </button>
          </div>

          <div className="mt-4 max-w-3xl">
            {current.description && (
              <p className="font-body text-[0.98rem] leading-relaxed text-parchment/70">
                {current.description}
              </p>
            )}
            {current.credit && (
              <p className="mt-2 font-diary text-[0.72rem] italic text-parchment/40">{current.credit}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
