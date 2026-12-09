"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { MediaItem } from "@/lib/types";

const KEEPER_CREDIT = "Uploaded by the keeper.";

const TILTS = [-2.6, 1.9, -1.4, 2.7, -2.1, 1.3, -3, 2.2];

function isKeeper(item: MediaItem) {
  return (item.credit ?? "").startsWith(KEEPER_CREDIT);
}

function shortDate(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * The keeper's scrapbook: photographs taped into a parchment album page,
 * with washi tape, deckled mounts, wax seals, handwritten captions and a
 * page-turn viewer. Only the keeper's own uploads appear here; archive
 * photographs stay in the album above.
 */
export default function Scrapbook({
  items,
  fortName,
  slug,
  accent,
  canEdit = false,
}: {
  items: MediaItem[];
  fortName: string;
  slug: string;
  accent: string;
  /** Only the signed-in keeper sees the empty slots that lead to the desk. */
  canEdit?: boolean;
}) {
  const keeperItems = useMemo(() => items.filter(isKeeper), [items]);
  const [seed, setSeed] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [flip, setFlip] = useState(0);

  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const step = e.key === "ArrowRight" ? 1 : -1;
        setOpen((o) =>
          o === null ? o : (o + step + keeperItems.length) % keeperItems.length
        );
        setFlip((f) => f + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, keeperItems.length, close]);

  const current = open !== null ? keeperItems[open] : null;

  return (
    <div className="relative">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-diary text-[0.92rem] italic text-[#5f4530]">
          {keeperItems.length
            ? `${keeperItems.length} photograph${keeperItems.length === 1 ? "" : "s"} taped in by the keeper`
            : "No photographs taped in yet — the first page is waiting."}
        </p>
        {keeperItems.length > 1 && (
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="group inline-flex items-center gap-2 border border-[#5f4530]/40 px-3 py-1.5 font-display text-[0.52rem] uppercase tracking-[0.2em] text-[#5f4530] transition-colors hover:border-[#641e24] hover:text-[#641e24]"
          >
            <span className="inline-block transition-transform duration-500 group-hover:rotate-180">✦</span>
            Shuffle the page
          </button>
        )}
      </div>

      <div className="paper relative p-5 sm:p-8 lg:p-10">
        <div className="scrap-stitch" aria-hidden="true" />

        {/* the page's heading, written on the album sheet */}
        <div className="relative z-10 mb-7 flex flex-col gap-2 border-b border-[#5f4530]/25 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-[0.5rem] uppercase tracking-[0.3em] text-[#641e24]">
              Album sheet · {fortName}
            </p>
            <p className="mt-1 font-fell text-2xl italic text-[#3a271b]">Pasted, not printed</p>
          </div>
          <p className="max-w-[260px] font-fell text-[0.82rem] italic leading-snug text-[#5f4530]">
            Every print was carried home in a rucksack, so every corner is allowed to be a little
            crooked.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {keeperItems.map((item, i) => {
            const tilt = TILTS[(i + seed * 3) % TILTS.length];
            return (
              <figure
                key={item.id}
                className="scrap-mount"
                style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}
              >
                <span className="scrap-tape" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => {
                    setOpen(i);
                    setFlip((f) => f + 1);
                  }}
                  className="group block w-full text-left"
                  aria-label={`Open ${item.caption || "photograph"} in the album spread`}
                >
                  <span className="relative block aspect-[4/3] overflow-hidden bg-[#cfb98d]">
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
                          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#f0e0bc]/70 bg-[#2b1c14]/60 text-[#f4e6c6]">
                            ▶
                          </span>
                        </span>
                      </>
                    ) : (
                      <Image
                        src={item.url}
                        alt={item.caption || `${fortName} photograph`}
                        fill
                        sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 30vw"
                        className="object-cover transition-transform duration-[1200ms] group-hover:scale-[1.05]"
                      />
                    )}
                    {/* photo corners */}
                    <span className="pointer-events-none absolute left-1 top-1 h-4 w-4 border-l border-t border-[#fdf3d8]/70" />
                    <span className="pointer-events-none absolute right-1 top-1 h-4 w-4 border-r border-t border-[#fdf3d8]/70" />
                    <span className="pointer-events-none absolute bottom-1 left-1 h-4 w-4 border-b border-l border-[#fdf3d8]/70" />
                    <span className="pointer-events-none absolute bottom-1 right-1 h-4 w-4 border-b border-r border-[#fdf3d8]/70" />
                  </span>

                  <figcaption className="mt-2.5">
                    <p className="font-fell text-[1.02rem] leading-snug text-[#3a271b]">
                      {item.caption || "Untitled"}
                    </p>
                    <div className="mt-1 flex items-end justify-between gap-2">
                      <p className="font-fell text-[0.78rem] italic text-[#5f4530]">
                        {shortDate(item.date) || "date not written"}
                      </p>
                      <p className="font-display text-[0.42rem] uppercase tracking-[0.2em] text-[#5f4530]/70">
                        № {String(i + 1).padStart(2, "0")}
                      </p>
                    </div>
                  </figcaption>
                </button>
                {item.favourite && (
                  <span className="scrap-seal" title="Sealed as a favourite">
                    ★
                  </span>
                )}
              </figure>
            );
          })}

          {/* open slots — always room for the next print */}
          {!canEdit
            ? []
            : (keeperItems.length
            ? [
                {
                  title: "Tape a photograph here",
                  note: "The Keeper's Desk takes a print, a caption and the date you stood there.",
                  cta: "add another →",
                },
              ]
            : [
                {
                  title: "Tape a photograph here",
                  note: "The Keeper's Desk takes a print, a caption and the date you stood there.",
                  cta: "open the desk →",
                },
                {
                  title: "The company you climbed with",
                  note: "The faces that made the climb worth it — the best print on the page.",
                  cta: "add this print →",
                },
                {
                  title: "The view you stopped for",
                  note: "The lookout you did not want to leave; write down why.",
                  cta: "add this print →",
                },
              ]
          ).map((slot, i) => (
            <Link
              key={slot.title}
              href={`/admin/fort/${slug}`}
              className="scrap-mount group flex min-h-[240px] flex-col items-center justify-center text-center"
              style={
                {
                  "--tilt": `${TILTS[(keeperItems.length + i + seed * 3) % TILTS.length]}deg`,
                } as React.CSSProperties
              }
            >
              <span className="scrap-tape" aria-hidden="true" />
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-[#641e24]/50 text-2xl text-[#641e24]/70 transition-transform duration-500 group-hover:rotate-90 group-hover:scale-110">
                +
              </span>
              <span className="mt-4 font-display text-[0.52rem] uppercase tracking-[0.22em] text-[#641e24]">
                {slot.title}
              </span>
              <span className="mt-2 max-w-[190px] font-fell text-[0.8rem] italic leading-snug text-[#5f4530]">
                {slot.note}
              </span>
              <span className="mt-3 font-display text-[0.46rem] uppercase tracking-[0.2em] text-[#5f4530]/70">
                {slot.cta}
              </span>
            </Link>
          ))}
        </div>

        <div className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[#5f4530]/25 pt-4">
          <p className="font-fell text-[0.8rem] italic text-[#5f4530]">
            Signed at the rampart · {fortName}
          </p>
          <p className="font-fell text-[0.75rem] italic text-[#5f4530]/70">
            archive photographs stay in the album above
          </p>
        </div>
      </div>

      {current && (
        <div
          className="fixed inset-0 z-[92] flex items-center justify-center bg-[#080605]/96 p-3 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`${fortName} scrapbook spread`}
          onClick={close}
        >
          <div
            className="relative w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3 text-parchment/70">
              <p className="font-display text-[0.55rem] uppercase tracking-[0.24em] text-gold/70">
                {fortName} · sheet {open! + 1} of {keeperItems.length}
              </p>
              <button
                type="button"
                onClick={close}
                className="border border-gold/40 px-3 py-1.5 font-display text-[0.52rem] uppercase tracking-[0.2em] hover:bg-gold hover:text-ink-deep"
              >
                Close ✕
              </button>
            </div>

            <div
              key={flip}
              className="scrap-page-flip grid overflow-hidden bg-[#e9d7ae] shadow-[0_50px_120px_-40px_#000] md:grid-cols-2"
            >
              {/* left page — the print */}
              <div className="relative min-h-[46vh] bg-[#2b1c14] md:min-h-[64vh]">
                {current.type === "video" ? (
                  <video
                    key={current.url}
                    src={current.url}
                    controls
                    autoPlay
                    className="h-full max-h-[64vh] w-full object-contain"
                  />
                ) : (
                  <Image
                    src={current.url}
                    alt={current.caption || `${fortName} photograph`}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-contain"
                    priority
                  />
                )}
              </div>

              {/* right page — the writing */}
              <div className="paper relative flex flex-col p-6 sm:p-9">
                <div className="diary-lines" aria-hidden="true" />
                <div className="relative z-10 flex flex-1 flex-col">
                  <p className="font-display text-[0.5rem] uppercase tracking-[0.28em] text-[#641e24]">
                    The keeper&apos;s scrapbook
                  </p>
                  <h3 className="mt-3 font-fell text-2xl italic leading-snug text-[#3a271b] sm:text-[1.7rem]">
                    {current.caption || "Untitled"}
                  </h3>
                  <div className="mt-3 h-px w-24" style={{ backgroundColor: `${accent}66` }} />
                  <p className="mt-4 font-fell text-[0.9rem] italic text-[#5f4530]">
                    {shortDate(current.date) || "Date not written"}
                  </p>
                  {current.description && (
                    <p className="mt-5 font-fell text-[1rem] leading-[1.8] text-[#3a271b]">
                      {current.description}
                    </p>
                  )}
                  {current.favourite && (
                    <p className="mt-5 inline-flex w-fit items-center gap-2 border border-[#641e24]/30 px-3 py-1 font-display text-[0.46rem] uppercase tracking-[0.2em] text-[#641e24]">
                      ★ Sealed as a favourite
                    </p>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-3 pt-8">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen((o) =>
                          o === null ? o : (o - 1 + keeperItems.length) % keeperItems.length
                        );
                        setFlip((f) => f + 1);
                      }}
                      className="font-display text-[0.52rem] uppercase tracking-[0.2em] text-[#641e24]/80 hover:text-[#641e24]"
                      aria-label="Previous sheet"
                    >
                      ← previous
                    </button>
                    <span className="font-fell text-[0.75rem] italic text-[#5f4530]/70">
                      № {String(open! + 1).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen((o) => (o === null ? o : (o + 1) % keeperItems.length));
                        setFlip((f) => f + 1);
                      }}
                      className="font-display text-[0.52rem] uppercase tracking-[0.2em] text-[#641e24]/80 hover:text-[#641e24]"
                      aria-label="Next sheet"
                    >
                      next →
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-3 text-center font-diary text-[0.7rem] italic text-parchment/40">
              Arrow keys turn the pages · Esc closes the album
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
