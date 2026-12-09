"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const SEAL_KEY = "mfd:diary-opened";

/**
 * The diary's opening ritual.
 *
 * - The first page of a browsing session opens behind a wax seal while the
 *   dark doors part — about a second and a half, once.
 * - Every later page turn is a quicker sweep of the same doors.
 *
 * Nothing here blocks interaction: the veil is pointer-events-none and is
 * removed entirely once it has played, and the whole thing is skipped for
 * visitors who prefer reduced motion.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<"seal" | "sweep" | null>(null);
  const decided = useRef(false);

  useEffect(() => {
    // React's development double-effect would otherwise see the key it just
    // wrote and downgrade the opening seal to a plain sweep.
    if (decided.current) return;
    decided.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let firstVisit = true;
    try {
      firstVisit = !sessionStorage.getItem(SEAL_KEY);
      if (firstVisit) sessionStorage.setItem(SEAL_KEY, "1");
    } catch {
      /* private mode — treat it as a sweep */
    }

    setMode(firstVisit ? "seal" : "sweep");
    const done = window.setTimeout(() => setMode(null), firstVisit ? 1900 : 650);
    return () => window.clearTimeout(done);
  }, []);

  return (
    <>
      {mode && (
        <div className={`veil-root ${mode === "sweep" ? "is-sweep" : ""}`} aria-hidden="true">
          <div className="veil-door veil-left" />
          <div className="veil-door veil-right" />
          {mode === "sweep" ? (
            <div className="veil-sheen" />
          ) : (
            <div className="veil-crest">
              <SealEmblem />
              <p className="font-display text-[0.82rem] tracking-[0.42em] text-parchment/85 sm:text-base">
                MY FORT DIARIES
              </p>
              <span className="block h-px w-24 bg-gradient-to-r from-transparent via-gold/70 to-transparent" />
              <p className="font-diary text-[0.8rem] italic tracking-[0.08em] text-gold/60">
                opening the diary…
              </p>
            </div>
          )}
        </div>
      )}
      <div className="route-enter">{children}</div>
    </>
  );
}

function SealEmblem() {
  return (
    <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
      <defs>
        <radialGradient id="wax" cx="35%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#a5484c" />
          <stop offset="55%" stopColor="#7d272d" />
          <stop offset="100%" stopColor="#4a1318" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="62" r="44" fill="#3d0f13" opacity="0.5" />
      <circle cx="60" cy="60" r="43" fill="url(#wax)" />
      <circle cx="60" cy="60" r="35" fill="none" stroke="#e8d5ac" strokeOpacity="0.45" strokeWidth="0.8" />
      <circle cx="60" cy="60" r="30" fill="none" stroke="#e8d5ac" strokeOpacity="0.22" strokeWidth="0.6" />
      {/* a small fort */}
      <path
        d="M44 74V58h6v-6h5v6h5v-6h5v6h5V74z"
        fill="none"
        stroke="#f0dcb4"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M41 74h38" stroke="#f0dcb4" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M60 40l2.2 5.1 5.5.5-4.2 3.7 1.3 5.4L60 52l-4.8 2.7 1.3-5.4-4.2-3.7 5.5-.5z"
        fill="#e8d5ac"
        opacity="0.85"
      />
    </svg>
  );
}
