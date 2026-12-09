import Link from "next/link";
import type { ReactNode } from "react";
import LogoutButton from "@/components/admin/logout-button";
import { isAdmin } from "@/lib/auth";

export const metadata = {
  title: "Keeper's Desk",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // The sign-in screen keeps its own quiet, headerless room.
  if (!(await isAdmin())) return <>{children}</>;

  return (
    <div className="min-h-screen bg-[#120b09]">
      <header className="sticky top-0 z-40 border-b border-gold/25 bg-[#150d0a]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1300px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/admin" className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center border border-gold/50 font-display text-xs text-gold">
              ✦
            </span>
            <span>
              <span className="block font-display text-[0.8rem] tracking-[0.24em] text-parchment">
                KEEPER&apos;S DESK
              </span>
              <span className="block font-diary text-[0.62rem] italic text-gold/60">
                My Fort Diaries · private
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="border border-gold/30 px-3 py-1.5 font-display text-[0.55rem] uppercase tracking-[0.16em] text-parchment/70 transition-colors hover:border-gold/70 hover:text-parchment"
            >
              View the diary ↗
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1300px] px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
