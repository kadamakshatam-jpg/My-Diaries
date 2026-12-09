"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function WishlistButton({
  slug,
  wishlisted,
}: {
  slug: string;
  wishlisted: boolean;
}) {
  const router = useRouter();
  const [on, setOn] = useState(wishlisted);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setBusy(true);
    setError("");
    const next = !on;
    try {
      const res = await fetch(`/api/forts/${slug}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ wishlisted: next }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Could not update the wishlist.");
      }
      setOn(next);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update the wishlist.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shrink-0 text-right">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={on}
        className={`border px-2.5 py-1.5 font-display text-[0.45rem] uppercase tracking-[0.14em] transition-colors disabled:opacity-50 ${
          on
            ? "border-gold bg-gold/15 text-gold-light"
            : "border-gold/30 text-parchment/55 hover:border-gold/70 hover:text-parchment"
        }`}
      >
        {busy ? "…" : on ? "★ On list" : "+ Wishlist"}
      </button>
      {error && <p className="mt-1 max-w-[120px] font-diary text-[0.65rem] text-[#d08a7e]">{error}</p>}
    </div>
  );
}
