"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function StatusToggles({
  slug,
  visited,
  wishlisted,
}: {
  slug: string;
  visited: boolean;
  wishlisted: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState({ visited, wishlisted });
  const [busy, setBusy] = useState(false);

  async function patch(body: Record<string, boolean>) {
    setBusy(true);
    try {
      const res = await fetch(`/api/forts/${slug}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) return;
      setState((s) => ({ ...s, ...body }));
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={() => patch({ visited: !state.visited, wishlisted: state.visited ? state.wishlisted : false })}
        className={`border px-2 py-1 font-display text-[0.45rem] uppercase tracking-[0.14em] transition-colors disabled:opacity-50 ${
          state.visited
            ? "border-gold bg-gold/20 text-gold-light"
            : "border-parchment/20 text-parchment/45 hover:border-parchment/50"
        }`}
        aria-pressed={state.visited}
      >
        {state.visited ? "★ Visited" : "Mark visited"}
      </button>
      <button
        type="button"
        disabled={busy || state.visited}
        onClick={() => patch({ wishlisted: !state.wishlisted })}
        className={`border px-2 py-1 font-display text-[0.45rem] uppercase tracking-[0.14em] transition-colors disabled:opacity-30 ${
          state.wishlisted
            ? "border-gold/70 bg-gold/10 text-gold-light"
            : "border-parchment/20 text-parchment/45 hover:border-parchment/50"
        }`}
        aria-pressed={state.wishlisted}
      >
        {state.wishlisted ? "On wishlist" : "+ Wishlist"}
      </button>
    </div>
  );
}
