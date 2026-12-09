"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Sign-in failed.");
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/admin") ? next : "/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="keeper-password" className="label ink-text">
          The keeper&apos;s password
        </label>
        <input
          id="keeper-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="field"
          placeholder="••••••••"
        />
      </div>

      {error && (
        <p role="alert" className="border border-[#641e24]/40 bg-[#641e24]/10 px-3 py-2 font-body text-[0.9rem] text-[#641e24]">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn w-full">
        {busy ? "Unlocking…" : "Unlock the desk"}
      </button>

      <p className="text-center font-fell text-[0.8rem] italic text-[#5f4530]">
        The session lasts twelve hours, then closes itself.
      </p>
    </form>
  );
}
