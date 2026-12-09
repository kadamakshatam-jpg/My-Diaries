"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import maharashtra from "../../../data/maharashtra.json";
import { MAP_HEIGHT, MAP_WIDTH, project, ringToPath, lineToPath, smoothLineToPath } from "@/lib/geo";
import {
  mapLabels,
  rivers,
  sahyadriCrest,
  scaleBar,
  seaRoutes,
  secondaryRidges,
} from "@/data/map";
import { CATEGORY_FILTERS, CATEGORY_LABELS, type FortCategory } from "@/lib/types";

export type MapFort = {
  slug: string;
  name: string;
  district: string;
  region: string;
  category: FortCategory;
  theme: string;
  lat: number;
  lng: number;
  visited: boolean;
  wishlisted: boolean;
  tagline: string;
  heroImage: string;
  elevation: number;
  memory: { visitDate?: string; experience?: string; rating?: number };
};

type FilterId = (typeof CATEGORY_FILTERS)[number]["id"];

const CENTER = { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 };

/** Hand-drawn hachures along a ridge line — the old surveyor's way of showing slope. */
function hachures(line: [number, number][], spacing = 4, maxLen = 9) {
  const pts = line.map(([lng, lat]) => project(lng, lat));
  const ticks: { x1: number; y1: number; x2: number; y2: number; o: number }[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const steps = Math.max(1, Math.floor(len / spacing));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const px = a.x + dx * t;
      const py = a.y + dy * t;
      const size = maxLen * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + s * 0.9)));
      ticks.push({
        x1: px - nx * size,
        y1: py - ny * size,
        x2: px + nx * size,
        y2: py + ny * size,
        o: 0.28 + 0.3 * Math.abs(Math.cos(s * 0.7)),
      });
    }
  }
  return ticks;
}

const crestTicks = hachures(sahyadriCrest as [number, number][], 2.2, 10);
const ridgeTicks = secondaryRidges.flatMap((r) => hachures(r as [number, number][], 3, 5.5));
const crestPath = smoothLineToPath(sahyadriCrest as number[][]);
const ridgePaths = secondaryRidges.map((r) => smoothLineToPath(r as number[][]));

export default function AntiqueMap({ forts }: { forts: MapFort[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterId>("all");
  const [query, setQuery] = useState("");
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState({ x: CENTER.x, y: CENTER.y, k: 1 });
  const [intro, setIntro] = useState<MapFort | null>(null);
  const [showLegend, setShowLegend] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const statePath = useMemo(
    () => (maharashtra.rings as number[][][]).map((ring) => ringToPath(ring)).join(" "),
    []
  );

  // Forts that sit within a few kilometres of each other get a short leader line so
  // every marker stays clickable at the full-sheet zoom.
  const placed = useMemo(() => {
    // Visited forts are placed first so they keep the truest positions on the sheet.
    const ordered = [...forts].sort((a, b) => Number(b.visited) - Number(a.visited));
    const items = ordered.map((fort) => {
      const p = project(fort.lng, fort.lat);
      return { fort, x: p.x, y: p.y, dx: 0, dy: 0 };
    });
    const done: typeof items = [];
    const MIN_GAP = 14.5;

    for (const item of items) {
      let best = { dx: 0, dy: 0 };
      let found = false;
      for (let attempt = 0; attempt < 90 && !found; attempt++) {
        // progressively widening spiral, deterministic per index
        const angle = attempt * 1.15 + item.x * 0.013 + item.y * 0.013;
        const radius = attempt === 0 ? 0 : 5 + (attempt - 1) * 1.6;
        const dx = Math.cos(angle) * radius;
        const dy = Math.sin(angle) * radius * 0.85;
        const clash = done.some(
          (o) => Math.hypot(o.x + o.dx - (item.x + dx), o.y + o.dy - (item.y + dy)) < MIN_GAP
        );
        if (!clash) {
          best = { dx, dy };
          found = true;
        }
      }
      item.dx = Math.max(-70, Math.min(70, best.dx));
      item.dy = Math.max(-58, Math.min(58, best.dy));
      done.push(item);
    }
    return done;
  }, [forts]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return new Set(
      forts
        .filter((f) => {
          const byFilter =
            filter === "all" ||
            (filter === "visited" && f.visited) ||
            (filter === "unvisited" && !f.visited) ||
            filter === f.category;
          const byQuery =
            !q ||
            f.name.toLowerCase().includes(q) ||
            f.district.toLowerCase().includes(q) ||
            f.region.toLowerCase().includes(q) ||
            f.tagline.toLowerCase().includes(q);
          return byFilter && byQuery;
        })
        .map((f) => f.slug)
    );
  }, [forts, filter, query]);

  const active = forts.find((f) => f.slug === activeSlug) ?? null;

  const focus = useCallback((fort: MapFort) => {
    const p = project(fort.lng, fort.lat);
    setActiveSlug(fort.slug);
    setView({ x: p.x, y: p.y, k: Math.min(MAP_WIDTH / 300, 2.6) });
  }, []);

  const reset = useCallback(() => {
    setView({ x: CENTER.x, y: CENTER.y, k: 1 });
    setActiveSlug(null);
  }, []);

  const enter = useCallback(
    (fort: MapFort) => {
      setIntro(fort);
    },
    []
  );

  useEffect(() => {
    if (!intro) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIntro(null);
    };
    window.addEventListener("keydown", onKey);
    timer.current = setTimeout(() => {
      router.push(`/fort/${intro.slug}`);
    }, 3200);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [intro, router]);

  useEffect(() => {
    document.body.style.overflow = intro ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [intro]);

  const tx = CENTER.x - view.x * view.k;
  const ty = CENTER.y - view.y * view.k;
  const hovered = forts.find((f) => f.slug === hover);
  const hoverPlaced = placed.find((p) => p.fort.slug === hover);
  const hoverPos = hoverPlaced
    ? {
        left: (hoverPlaced.x + hoverPlaced.dx) * view.k + tx,
        top: (hoverPlaced.y + hoverPlaced.dy) * view.k + ty,
      }
    : null;
  const compass = { x: 862, y: 690 };
  const scaleP = project(scaleBar.lng, scaleBar.lat);

  return (
    <div className="relative">
      {/* ---------- controls ---------- */}
      <div className="mx-auto max-w-[1400px] px-4 lg:px-10">
        <div className="flex flex-col gap-4 border border-gold/20 bg-[#1a110d] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gold/60">
              ⌕
            </span>
            <label htmlFor="map-search" className="sr-only">
              Search the forts by name, district or location
            </label>
            <input
              id="map-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a fort, a district, a range…"
              className="field field-dark pl-8 placeholder:text-parchment/35"
            />
          </div>
          <div className="hide-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {CATEGORY_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={`shrink-0 border px-3 py-1.5 font-display text-[0.55rem] uppercase tracking-[0.18em] transition-all ${
                  filter === f.id
                    ? "border-gold bg-gold text-ink-deep"
                    : "border-gold/25 text-parchment/60 hover:border-gold/60 hover:text-parchment"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ---------- sheet ---------- */}
      <div className="relative mx-auto mt-4 max-w-[1400px] px-4 lg:px-10">
        <div className="paper corner-ornament relative overflow-hidden border border-gold/40">
          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            className="map-shell block h-auto w-full touch-manipulation"
            role="group"
            aria-label="Antique map of the forts of Maharashtra"
          >
            <defs>
              <radialGradient id="seaGrad" cx="18%" cy="40%" r="90%">
                <stop offset="0%" stopColor="#d9c79c" />
                <stop offset="60%" stopColor="#cfb887" />
                <stop offset="100%" stopColor="#b9a071" />
              </radialGradient>
              <linearGradient id="landGrad" x1="0" y1="0" x2="0.6" y2="1">
                <stop offset="0%" stopColor="#efe0bb" />
                <stop offset="45%" stopColor="#e6d0a2" />
                <stop offset="100%" stopColor="#d6bc8c" />
              </linearGradient>
              <linearGradient id="legendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f2e4c2" />
                <stop offset="100%" stopColor="#ddc79a" />
              </linearGradient>
              <filter id="paperNoise">
                <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
                <feColorMatrix type="saturate" values="0" />
                <feComponentTransfer>
                  <feFuncA type="linear" slope="0.16" />
                </feComponentTransfer>
                <feComposite in2="SourceGraphic" operator="over" />
              </filter>
              <filter id="inkShadow" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow dx="0.6" dy="0.8" stdDeviation="0.7" floodColor="#3a271b" floodOpacity="0.45" />
              </filter>
              <clipPath id="stateClip">
                <path d={statePath} />
              </clipPath>
            </defs>

            <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#seaGrad)" />

            {/* sea hatching */}
            {Array.from({ length: 26 }).map((_, i) => (
              <path
                key={`wave-${i}`}
                d={`M0 ${i * 34 + 12} q10 -6 20 0 t20 0 t20 0 t20 0`}
                fill="none"
                stroke="#6f5a38"
                strokeWidth="0.5"
                opacity="0.16"
              />
            ))}
            {seaRoutes.map((route, i) => (
              <path
                key={`route-${i}`}
                d={lineToPath(route as number[][])}
                fill="none"
                stroke="#6b5334"
                strokeWidth="0.8"
                strokeDasharray="5 4"
                opacity="0.4"
              />
            ))}

            <g
              style={{
                transform: `translate(${tx}px, ${ty}px) scale(${view.k})`,
                transformOrigin: "0 0",
                transition: "transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {/* ---------------- LAND ---------------- */}
              <g filter="url(#inkShadow)">
                <path d={statePath} fill="url(#landGrad)" stroke="#6d5330" strokeWidth="2.2" strokeLinejoin="round" />
              </g>
              <g clipPath="url(#stateClip)">
                {/* survey grid */}
                {Array.from({ length: 12 }).map((_, i) => (
                  <line
                    key={`vg-${i}`}
                    x1={i * 90}
                    y1={0}
                    x2={i * 90}
                    y2={MAP_HEIGHT}
                    stroke="#7a5f38"
                    strokeWidth="0.4"
                    opacity="0.12"
                  />
                ))}
                {Array.from({ length: 10 }).map((_, i) => (
                  <line
                    key={`hg-${i}`}
                    x1={0}
                    y1={i * 90}
                    x2={MAP_WIDTH}
                    y2={i * 90}
                    stroke="#7a5f38"
                    strokeWidth="0.4"
                    opacity="0.12"
                  />
                ))}

                {/* soft terrain blotches */}
                {[
                  [300, 210, 150, 90],
                  [260, 430, 120, 130],
                  [235, 620, 100, 110],
                  [620, 190, 180, 90],
                  [760, 380, 150, 120],
                  [560, 640, 170, 100],
                ].map(([cx, cy, rx, ry], i) => (
                  <ellipse
                    key={`blotch-${i}`}
                    cx={cx}
                    cy={cy}
                    rx={rx}
                    ry={ry}
                    fill="#bda275"
                    opacity="0.18"
                  />
                ))}

                {/* Sahyadri relief */}
                <path d={crestPath} fill="none" stroke="#a58a5c" strokeWidth="16" opacity="0.1" strokeLinecap="round" />
                {ridgePaths.map((d, i) => (
                  <path key={`rg-${i}`} d={d} fill="none" stroke="#a58a5c" strokeWidth="12" opacity="0.08" strokeLinecap="round" />
                ))}
                {ridgePaths.map((d, i) => (
                  <path key={`rl-${i}`} d={d} fill="none" stroke="#5b4325" strokeWidth="0.9" opacity="0.4" />
                ))}
                <g stroke="#5c472a" strokeWidth="0.55" strokeLinecap="round">
                  {ridgeTicks.map((t, i) => (
                    <line key={`rt-${i}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} opacity={t.o * 0.7} />
                  ))}
                  {crestTicks.map((t, i) => (
                    <line key={`ct-${i}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} opacity={t.o} />
                  ))}
                </g>
                <path d={crestPath} fill="none" stroke="#5b4325" strokeWidth="1.3" opacity="0.55" />

                {/* rivers */}
                {rivers.map((r) => (
                  <g key={r.name}>
                    <path
                      d={smoothLineToPath(r.points as number[][])}
                      fill="none"
                      stroke="#7d92a0"
                      strokeWidth={(r.width ?? 1.4) + 3}
                      opacity="0.22"
                      strokeLinecap="round"
                    />
                    <path
                      d={smoothLineToPath(r.points as number[][])}
                      fill="none"
                      stroke="#5d7787"
                      strokeWidth={r.width ?? 1.4}
                      opacity="0.72"
                      strokeLinecap="round"
                    />
                  </g>
                ))}

                {/* region names */}
                {mapLabels
                  .filter((l) => l.kind === "region")
                  .map((l) => {
                    const p = project(l.lng, l.lat);
                    return (
                      <text
                        key={l.text}
                        x={p.x}
                        y={p.y}
                        textAnchor="middle"
                        fontFamily="var(--font-cinzel), serif"
                        fontSize={l.size}
                        letterSpacing="4"
                        fill="#6a4d2a"
                        opacity="0.5"
                        transform={l.rotate ? `rotate(${l.rotate} ${p.x} ${p.y})` : undefined}
                      >
                        {l.text}
                      </text>
                    );
                  })}

                {mapLabels
                  .filter((l) => l.kind === "city")
                  .map((l) => {
                    const p = project(l.lng, l.lat);
                    return (
                      <g key={l.text}>
                        <circle cx={p.x} cy={p.y} r="2.6" fill="#4c3520" opacity="0.65" />
                        <text
                          x={p.x + 6}
                          y={p.y + 3.5}
                          fontFamily="var(--font-fell), serif"
                          fontStyle="italic"
                          fontSize={l.size}
                          fill="#4c3520"
                          opacity="0.7"
                        >
                          {l.text}
                        </text>
                      </g>
                    );
                  })}
              </g>

              {/* sea label (outside clip) */}
              {mapLabels
                .filter((l) => l.kind === "sea")
                .map((l) => {
                  const p = project(l.lng, l.lat);
                  return (
                    <text
                      key={l.text}
                      x={p.x}
                      y={p.y}
                      textAnchor="middle"
                      fontFamily="var(--font-cinzel), serif"
                      fontSize={l.size}
                      letterSpacing="6"
                      fill="#5c4526"
                      opacity="0.5"
                      transform={`rotate(${l.rotate} ${p.x} ${p.y})`}
                    >
                      {l.text}
                    </text>
                  );
                })}

              {/* ---------------- MARKERS ---------------- */}
              {placed.map(({ fort, x, y, dx, dy }) => {
                const dim = !matches.has(fort.slug);
                const isActive = fort.slug === activeSlug;
                // With the whole statewide catalog on the sheet, 197 engraved medallions
                // collide into a smear in the Sahyadris. So the wide view uses the small
                // chart-dots of an old survey, and the medallions are engraved only once
                // you draw the sheet closer (or point at one).
                const spread = view.k >= 1.35;
                const detailed = spread || isActive || hover === fort.slug;
                const leader = spread && (dx !== 0 || dy !== 0);
                return (
                  <g
                    key={fort.slug}
                    transform={`translate(${spread ? x + dx : x} ${spread ? y + dy : y}) scale(${
                      1 / view.k
                    })`}
                    opacity={dim ? 0.18 : 1}
                    style={{ pointerEvents: dim ? "none" : "auto" }}
                    tabIndex={dim ? -1 : 0}
                    role="button"
                    aria-label={`${fort.name}, ${fort.district}${
                      fort.visited ? ", visited" : ", not yet visited"
                    }`}
                    onClick={() => focus(fort)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        focus(fort);
                      }
                    }}
                    onMouseEnter={() => setHover(fort.slug)}
                    onMouseLeave={() => setHover((h) => (h === fort.slug ? null : h))}
                    onFocus={() => setHover(fort.slug)}
                    onBlur={() => setHover((h) => (h === fort.slug ? null : h))}
                  >
                    {leader && (
                      <line
                        x1={-dx}
                        y1={-dy}
                        x2={0}
                        y2={0}
                        stroke={fort.visited ? "#7a5527" : "#4b5a48"}
                        strokeWidth="0.55"
                        opacity="0.5"
                        transform={`scale(${view.k})`}
                      />
                    )}
                    <g className={`map-marker ${isActive ? "is-active" : ""}`}>
                      <circle r="13" fill="transparent" />
                      {!detailed && (
                        <>
                          {fort.visited && <circle r="7.5" fill="#C69B55" opacity={0.3} />}
                          <circle
                            r={fort.visited ? 4.4 : 3.5}
                            fill={fort.visited ? "#641E24" : "#44553f"}
                            stroke={fort.visited ? "#8a6a2f" : "#2f3d2c"}
                            strokeWidth="0.6"
                          />
                        </>
                      )}
                      {detailed && (
                        <>
                          {fort.visited && (
                            <circle r="15.5" fill="#C69B55" opacity={isActive ? 0.34 : 0.2} />
                          )}
                          {isActive && (
                            <circle r="18" fill="none" stroke="#641E24" strokeWidth="1.2" opacity="0.8">
                              <animate attributeName="r" values="14;24;14" dur="2.6s" repeatCount="indefinite" />
                              <animate attributeName="opacity" values="0.85;0;0.85" dur="2.6s" repeatCount="indefinite" />
                            </circle>
                          )}
                          <circle
                            r="10"
                            fill="#f4e5c2"
                            stroke={fort.visited ? "#641E24" : "#344333"}
                            strokeWidth={fort.visited ? 1.8 : 1.4}
                          />
                          <circle
                            r="7.6"
                            fill="none"
                            stroke={fort.visited ? "#B58A43" : "#78876f"}
                            strokeWidth="0.55"
                            opacity="0.85"
                          />
                          <path
                            d="M-4.4 2.6 V-1.2 H-2.9 V0.2 H-1.1 V-1.2 H1.1 V0.2 H2.9 V-1.2 H4.4 V2.6 Z"
                            fill={fort.visited ? "#641E24" : "#344333"}
                            strokeLinejoin="round"
                          />
                          <path
                            d={
                              fort.visited
                                ? "M0 -7.8 L1.5 -5.5 L0 -4.2 L-1.5 -5.5 Z"
                                : "M0 -7.4 L1.2 -5.6 L0 -4.5 L-1.2 -5.6 Z"
                            }
                            fill={fort.visited ? "#C69B55" : "#8a9a86"}
                            stroke={fort.visited ? "#6b4d1e" : "#3f5140"}
                            strokeWidth="0.4"
                          />
                          <path d="M-4.6 3.6 H4.6" stroke="#3a271b" strokeWidth="0.5" opacity="0.35" />
                        </>
                      )}
                    </g>
                  </g>
                );
              })}

              {/* ---------------- CARTOUCHE ---------------- */}
              <g transform="translate(688 54)">
                <rect
                  x="0"
                  y="0"
                  width="262"
                  height="112"
                  fill="url(#legendGrad)"
                  stroke="#6d5330"
                  strokeWidth="1.2"
                  opacity="0.94"
                />
                <rect x="5" y="5" width="252" height="102" fill="none" stroke="#8a6a3a" strokeWidth="0.5" />
                <text x="131" y="29" textAnchor="middle" fontFamily="var(--font-cinzel), serif" fontSize="7.5" letterSpacing="4" fill="#6a4d2a">
                  A CHART OF THE
                </text>
                <text x="131" y="52" textAnchor="middle" fontFamily="var(--font-cinzel), serif" fontSize="13.5" letterSpacing="1.4" fill="#3a271b">
                  FORTS OF MAHARASHTRA
                </text>
                <path d="M34 63 H228" stroke="#8a6a3a" strokeWidth="0.6" />
                <text x="131" y="81" textAnchor="middle" fontFamily="var(--font-fell), serif" fontStyle="italic" fontSize="9" fill="#5f4530">
                  drawn after the old surveys · sheet the first
                </text>
                <circle cx="131" cy="96" r="1.8" fill="#641E24" />
              </g>

              {/* ---------------- COMPASS ROSE ---------------- */}
              <g transform={`translate(${compass.x} ${compass.y})`} opacity="0.85">
                <circle r="42" fill="none" stroke="#6d5330" strokeWidth="0.9" />
                <circle r="34" fill="none" stroke="#6d5330" strokeWidth="0.45" opacity="0.7" />
                {Array.from({ length: 16 }).map((_, i) => {
                  const a = (i * Math.PI * 2) / 16;
                  const long = i % 4 === 0;
                  return (
                    <line
                      key={`needle-${i}`}
                      x1={0}
                      y1={0}
                      x2={Math.sin(a) * (long ? 34 : 12)}
                      y2={-Math.cos(a) * (long ? 34 : 12)}
                      stroke="#6d5330"
                      strokeWidth={long ? 0.6 : 0.3}
                      opacity={long ? 0.7 : 0.4}
                    />
                  );
                })}
                <path d="M0 -38 L7 0 L0 8 L-7 0 Z" fill="#641E24" opacity="0.85" />
                <path d="M0 38 L7 0 L0 -8 L-7 0 Z" fill="#e8d5ac" stroke="#6d5330" strokeWidth="0.6" />
                <text y="-48" textAnchor="middle" fontFamily="var(--font-cinzel), serif" fontSize="11" fill="#3a271b">
                  N
                </text>
                <circle r="2.4" fill="#6d5330" />
              </g>

              {/* ---------------- SCALE BAR ---------------- */}
              <g transform={`translate(${scaleP.x} ${scaleP.y})`}>
                {[0, 1, 2, 3].map((i) => (
                  <rect
                    key={`s-${i}`}
                    x={i * 26}
                    y={0}
                    width="26"
                    height="5"
                    fill={i % 2 === 0 ? "#3a271b" : "#e8d5ac"}
                    stroke="#3a271b"
                    strokeWidth="0.6"
                    opacity="0.8"
                  />
                ))}
                <text x="0" y="17" fontFamily="var(--font-fell), serif" fontSize="8" fill="#4c3520">
                  0
                </text>
                <text x="52" y="17" textAnchor="middle" fontFamily="var(--font-fell), serif" fontSize="8" fill="#4c3520">
                  50
                </text>
                <text x="104" y="17" textAnchor="end" fontFamily="var(--font-fell), serif" fontSize="8" fill="#4c3520">
                  100 km
                </text>
              </g>
            </g>
          </svg>

          {/* hover tooltip */}
          {hovered && hoverPos && !active && (
            <div
              className="pointer-events-none absolute z-20 hidden -translate-x-1/2 -translate-y-[calc(100%+16px)] sm:block"
              style={{ left: `${(hoverPos.left / MAP_WIDTH) * 100}%`, top: `${(hoverPos.top / MAP_HEIGHT) * 100}%` }}
            >
              <div className="min-w-[190px] border border-[#6d5330] bg-[#f0e0bc] px-3 py-2 shadow-[0_18px_40px_-20px_#000]">
                <p className="font-display text-[0.72rem] uppercase tracking-[0.16em] text-[#3a271b]">
                  {hovered.name}
                </p>
                <p className="font-body text-[0.82rem] leading-snug text-[#5f4530]">
                  {hovered.district} · {CATEGORY_LABELS[hovered.category]}
                </p>
                <p className="mt-1 font-display text-[0.5rem] uppercase tracking-[0.2em] text-[#641e24]">
                  {hovered.visited ? "★ Visited" : hovered.wishlisted ? "Wishlist" : "Not yet visited"}
                </p>
              </div>
            </div>
          )}

          {/* selected preview */}
          {active && (
            <div className="fixed inset-x-3 bottom-3 z-[70] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[340px]">
              <div className="animate-rise relative border border-[#6d5330] bg-[#f0e0bc] shadow-[0_30px_60px_-25px_#000]">
                <button
                  type="button"
                  onClick={reset}
                  aria-label="Close preview"
                  className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center border border-[#6d5330]/50 text-[#3a271b] transition-colors hover:bg-[#3a271b] hover:text-[#f0e0bc]"
                >
                  ✕
                </button>
                <div className="relative h-32 overflow-hidden">
                  <Image
                    src={active.heroImage}
                    alt={active.name}
                    fill
                    sizes="340px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#2b1c14]/80 to-transparent" />
                  <div className="absolute bottom-2 left-3">
                    <p className="font-display text-[0.5rem] uppercase tracking-[0.22em] text-[#e8d5ac]/80">
                      {CATEGORY_LABELS[active.category]}
                    </p>
                    <p className="font-display text-xl tracking-[0.06em] text-[#f6ead0]">{active.name}</p>
                  </div>
                </div>
                <div className="px-4 py-3">
                  <p className="font-body text-[0.92rem] leading-snug text-[#4a3221]">
                    {active.district} · {active.elevation > 0 ? `${active.elevation} m` : active.region}
                  </p>
                  <p className="mt-1.5 font-diary text-[0.88rem] italic leading-snug text-[#5f4530]">
                    {active.tagline}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="font-display text-[0.5rem] uppercase tracking-[0.18em] text-[#641e24]">
                      {active.visited ? "★ Visited" : active.wishlisted ? "Wishlist" : "Not yet visited"}
                    </span>
                    <button type="button" onClick={() => enter(active)} className="btn !px-4 !py-2 !text-[0.58rem]">
                      Enter Fort →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* zoom controls */}
          <div className="absolute left-3 top-3 z-20 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setView((v) => ({ ...v, k: Math.min(3.4, v.k * 1.35) }))}
              className="flex h-9 w-9 items-center justify-center border border-[#6d5330]/60 bg-[#f0e0bc]/90 font-display text-lg text-[#3a271b] transition-colors hover:bg-[#e3cd9f]"
              aria-label="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setView((v) => ({ ...v, k: Math.max(1, v.k / 1.35) }))}
              className="flex h-9 w-9 items-center justify-center border border-[#6d5330]/60 bg-[#f0e0bc]/90 font-display text-lg text-[#3a271b] transition-colors hover:bg-[#e3cd9f]"
              aria-label="Zoom out"
            >
              −
            </button>
            <button
              type="button"
              onClick={reset}
              className="flex h-9 w-9 items-center justify-center border border-[#6d5330]/60 bg-[#f0e0bc]/90 font-display text-[0.55rem] uppercase text-[#3a271b] transition-colors hover:bg-[#e3cd9f]"
              aria-label="Reset the map"
              title="Reset the sheet"
            >
              ⌂
            </button>
            <button
              type="button"
              onClick={() => setShowLegend((v) => !v)}
              className="flex h-9 w-9 items-center justify-center border border-[#6d5330]/60 bg-[#f0e0bc]/90 font-display text-[0.62rem] text-[#3a271b] transition-colors hover:bg-[#e3cd9f] lg:hidden"
              aria-label="Map legend"
              aria-expanded={showLegend}
            >
              ?
            </button>
          </div>

          {/* legend */}
          <div
            className={`absolute bottom-3 left-3 z-20 max-w-[220px] border border-[#6d5330]/70 bg-[#f0e0bc]/95 px-3 py-2.5 ${
              showLegend ? "block" : "hidden lg:block"
            }`}
          >
            <p className="font-display text-[0.5rem] uppercase tracking-[0.24em] text-[#641e24]">
              The legend
            </p>
            <ul className="mt-1.5 space-y-1 font-body text-[0.8rem] text-[#4a3221]">
              <li className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#C69B55] ring-1 ring-[#641E24]" />
                Visited fort
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#344333]" />
                Not yet visited
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block h-px w-5 bg-[#5d7787]" />
                Rivers
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#641E24]" />
                <span>At this distance each fort is a chart-dot — draw closer for its engraving</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-3 bg-[repeating-linear-gradient(90deg,#5c472a_0_1px,transparent_1px_3px)]" />
                Sahyadri hachures
              </li>
            </ul>
          </div>
        </div>

        <p className="mt-3 px-1 font-diary text-[0.8rem] italic text-parchment/40">
          {matches.size} of {forts.length} forts shown. Positions are plotted from real coordinates;
          the sheet itself is drawn in the manner of the old surveys, so coastlines and rivers are
          schematic rather than navigational.
        </p>
      </div>

      {/* ---------- cinematic entry ---------- */}
      {intro && (
        <div
          className="fixed inset-0 z-[80] overflow-hidden bg-[#0d0806]"
          role="dialog"
          aria-modal="true"
          aria-label={`Entering ${intro.name}`}
        >
          <div className="absolute inset-0 animate-[fadeIn_1.2s_ease]">
            <Image
              src={intro.heroImage}
              alt={`${intro.name} fort`}
              fill
              priority
              sizes="100vw"
              className="kenburns object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d0806]/80 via-[#0d0806]/20 to-[#0d0806]/95" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,#0b0604_100%)]" />
          <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="eyebrow animate-rise">Now entering</p>
            <h2
              className="animate-rise mt-4 font-display text-4xl leading-none tracking-[0.14em] text-parchment sm:text-6xl md:text-7xl"
              style={{ animationDelay: "180ms" }}
            >
              {intro.name.toUpperCase()}
            </h2>
            <p
              className="animate-rise mt-3 font-diary text-sm italic tracking-[0.18em] text-gold-light/90"
              style={{ animationDelay: "300ms" }}
            >
              {intro.district} · {CATEGORY_LABELS[intro.category]}
            </p>
            <div
              className="animate-rise mt-8 h-px w-40 bg-gradient-to-r from-transparent via-gold to-transparent"
              style={{ animationDelay: "420ms" }}
            />
            <p
              className="animate-rise mt-6 max-w-md font-body text-lg italic text-parchment/70"
              style={{ animationDelay: "520ms" }}
            >
              {intro.tagline}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIntro(null)}
            className="absolute right-5 top-5 z-20 border border-gold/50 bg-[#0d0806]/60 px-4 py-2 font-display text-[0.58rem] uppercase tracking-[0.24em] text-parchment/80 transition-colors hover:bg-gold hover:text-ink-deep"
          >
            Skip intro
          </button>
          <div className="absolute inset-x-0 bottom-0 z-20 h-[2px] bg-gold/10">
            <div className="h-full animate-[grow_3.2s_linear_forwards] bg-gold" style={{ width: "0%" }} />
          </div>
          <style jsx>{`
            @keyframes grow {
              to {
                width: 100%;
              }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}
