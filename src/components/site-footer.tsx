"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="relative mt-24 border-t border-gold/20 bg-ink-deep">
      <div className="grain absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-[1400px] px-6 py-14 lg:px-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="eyebrow">My Fort Diaries</p>
            <p className="mt-4 max-w-md font-body text-[1.05rem] leading-relaxed text-parchment/75">
              A private museum of the forts of Maharashtra — part atlas, part chronicle, part
              explorer&apos;s notebook. Built to keep the ramparts, the histories and the memories in
              one place.
            </p>
            <p className="mt-5 font-diary text-sm italic text-gold/70">
              &ldquo;The fort is not the stones. The fort is the remembering.&rdquo;
            </p>
          </div>
          <div>
            <p className="eyebrow">Wander</p>
            <ul className="mt-4 space-y-2 font-body text-parchment/70">
              <li><Link className="link-underline hover:text-gold-light" href="/">The Royal Map</Link></li>
              <li><Link className="link-underline hover:text-gold-light" href="/forts">The Fort Archive</Link></li>
              <li><Link className="link-underline hover:text-gold-light" href="/journal">Journal &amp; Wishlist</Link></li>
              <li><Link className="link-underline hover:text-gold-light" href="/admin">Keeper&apos;s Desk</Link></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow">Colophon</p>
            <p className="mt-4 font-body text-[0.95rem] leading-relaxed text-parchment/60">
              Archive photographs are sourced from Wikimedia Commons under their stated licences and
              credited with each image. Historical notes cite the conventional scholarly chronology;
              legends and local traditions are labelled as such.
            </p>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-center gap-4">
          <div className="gold-rule w-full max-w-md" />
          <p className="font-display text-[0.58rem] uppercase tracking-[0.3em] text-gold/50">
            Maharashtra · Swarajya · A private diary
          </p>
        </div>
      </div>
    </footer>
  );
}
