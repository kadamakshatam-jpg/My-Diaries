"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function lock() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={lock}
      className="border border-gold/30 px-3 py-1.5 font-display text-[0.55rem] uppercase tracking-[0.16em] text-gold/80 transition-colors hover:border-gold hover:text-gold-light disabled:opacity-50"
    >
      {busy ? "Closing…" : "Lock the desk"}
    </button>
  );
}
