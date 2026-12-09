import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import Reveal from "@/components/reveal";
import WishlistButton from "@/components/wishlist-button";
import { Ornament, SectionHeading, StatTile } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { computeStats, getForts } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Journal",
  description:
    "The keeper's adventure dashboard: forts visited, districts explored, photographs kept and the wishlist of climbs to come.",
};

export default async function JournalPage() {
  const [forts, admin] = await Promise.all([getForts(true), isAdmin()]);
  const published = forts.filter((f) => f.status === "published");
  const stats = computeStats(published);
  const visited = published
    .filter((f) => f.visited)
    .sort((a, b) => (b.memory.visitDate ?? b.visitDate ?? "").localeCompare(a.memory.visitDate ?? a.visitDate ?? ""));
  const wishlist = published.filter((f) => f.wishlisted && !f.visited);
  const unvisited = published.filter((f) => !f.visited && !f.wishlisted);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-gold/20 bg-[#150d0a]">
        <div className="grain absolute inset-0" aria-hidden />
        <div className="relative mx-auto max-w-[1300px] px-6 py-20 lg:px-10">
          <Reveal>
            <SectionHeading
              eyebrow="The keeper's ledger"
              title="My Journal"
              intro="The tally of every climb, every district walked and every photograph kept — with the list of forts still waiting at the bottom of the page."
            />
          </Reveal>

          <Reveal delay={120} className="mt-12">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <StatTile value={stats.visited} label="Forts visited" note="standing on the rampart" />
              <StatTile value={stats.wishlist} label="On the wishlist" note="next in line" />
              <StatTile value={stats.districts} label="Districts" note="explored" />
              <StatTile value={stats.adventures} label="Adventures" note="dated entries" />
              <StatTile value={stats.photos} label="Photographs" note="in the albums" />
              <StatTile value={stats.videos} label="Videos" note="in the albums" />
            </div>
          </Reveal>

          <Reveal delay={200} className="mt-8">
            <div className="paper corner-ornament relative p-6 sm:p-8">
              <div className="relative z-10 grid gap-8 sm:grid-cols-[1.2fr_1fr]">
                <div>
                  <p className="font-display text-[0.55rem] uppercase tracking-[0.26em] text-[#641e24]">
                    Visited against the whole atlas
                  </p>
                  <div className="mt-5">
                    <div className="flex h-3 w-full overflow-hidden border border-[#5f4530]/40">
                      <div
                        className="bg-[#641e24]"
                        style={{ width: `${(stats.visited / Math.max(1, stats.totalForts)) * 100}%` }}
                      />
                      <div
                        className="bg-[#5f4530]/40"
                        style={{
                          width: `${((stats.totalForts - stats.visited) / Math.max(1, stats.totalForts)) * 100}%`,
                        }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between font-display text-[0.52rem] uppercase tracking-[0.16em] text-[#5f4530]">
                      <span>{stats.visited} visited</span>
                      <span>{stats.totalForts - stats.visited} still to walk</span>
                    </div>
                  </div>
                  <p className="mt-5 font-fell text-[0.98rem] leading-relaxed text-[#4a3221]">
                    {stats.totalForts} forts are charted in this diary. {stats.visited} have been
                    climbed, across {stats.districts} districts. {stats.landmarks} named places are
                    mapped inside the forts for the virtual tours.
                  </p>
                </div>
                <div className="border-t border-[#5f4530]/25 pt-5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                  <p className="font-display text-[0.55rem] uppercase tracking-[0.26em] text-[#641e24]">
                    On the shelf
                  </p>
                  <ul className="mt-4 space-y-2">
                    {wishlist.slice(0, 4).map((f) => (
                      <li key={f.slug}>
                        <Link
                          href={`/fort/${f.slug}`}
                          className="flex items-baseline justify-between gap-3 border-b border-[#5f4530]/20 pb-1.5 font-fell text-[0.98rem] italic text-[#3a271b] hover:text-[#641e24]"
                        >
                          <span>{f.name}</span>
                          <span className="font-display text-[0.48rem] not-italic uppercase tracking-[0.16em] text-[#5f4530]">
                            {f.district}
                          </span>
                        </Link>
                      </li>
                    ))}
                    {!wishlist.length && (
                      <li className="font-fell text-[0.9rem] italic text-[#5f4530]">
                        Nothing on the list yet — mark a fort from the Keeper&apos;s Desk.
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* VISITED CHAPTERS */}
      <section className="mx-auto max-w-[1300px] px-6 py-16 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">The dated entries</p>
            <h2 className="mt-3 text-3xl text-parchment sm:text-4xl">Chapters already written</h2>
          </div>
          <p className="font-diary text-sm italic text-parchment/45">
            {visited.length} {visited.length === 1 ? "fort" : "forts"} in the ledger
          </p>
        </div>

        <div className="mt-9 space-y-4">
          {visited.map((fort, i) => (
            <Reveal key={fort.slug} delay={i * 40}>
              <Link
                href={`/fort/${fort.slug}`}
                className="group grid gap-0 overflow-hidden border border-gold/20 bg-[#1a110d] transition-colors hover:border-gold/50 sm:grid-cols-[260px_1fr]"
              >
                <div className="relative h-44 sm:h-auto">
                  <Image
                    src={fort.heroImage}
                    alt={fort.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 260px"
                    className="object-cover opacity-85 transition-opacity group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#1a110d]/40" />
                </div>
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-gold/70">
                      {fort.memory.visitDate || fort.visitDate
                        ? new Date(fort.memory.visitDate || fort.visitDate!).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "Undated"}
                    </p>
                    <span className="h-1 w-1 rounded-full bg-gold/40" />
                    <p className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-parchment/45">
                      {fort.district}
                    </p>
                  </div>
                  <h3 className="mt-2 font-display text-xl tracking-[0.08em] text-parchment group-hover:text-gold-light">
                    {fort.name}
                  </h3>
                  <p className="mt-2 max-w-2xl font-diary text-[0.95rem] italic leading-relaxed text-parchment/60 line-clamp-2">
                    {fort.memory.experience || fort.intro}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 font-display text-[0.48rem] uppercase tracking-[0.18em] text-gold/60">
                    <span>Read the chapter →</span>
                    {fort.memory.companions && <span className="text-parchment/35">with {fort.memory.companions}</span>}
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
          {!visited.length && (
            <p className="border border-dashed border-gold/25 px-6 py-12 text-center font-diary italic text-parchment/50">
              No fort is yet marked as visited. The keeper can mark one in the Keeper&apos;s Desk.
            </p>
          )}
        </div>
      </section>

      {/* WISHLIST */}
      <section className="border-y border-gold/20 bg-[#1a110d]">
        <div className="mx-auto max-w-[1300px] px-6 py-16 lg:px-10">
          <div className="text-center">
            <p className="eyebrow">Still to walk</p>
            <h2 className="mt-3 text-3xl text-parchment sm:text-4xl">The wishlist</h2>
            <div className="mt-4 flex justify-center">
              <Ornament />
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {(wishlist.length ? wishlist : unvisited.slice(0, 6)).map((fort, i) => (
              <Reveal key={fort.slug} delay={i * 40}>
                <div className="flex items-center gap-4 border border-gold/20 bg-[#201510] p-3">
                  <div className="relative h-20 w-24 shrink-0 overflow-hidden border border-gold/20">
                    <Image src={fort.heroImage} alt={fort.name} fill sizes="96px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/fort/${fort.slug}`} className="group">
                      <p className="font-display text-[0.95rem] tracking-[0.08em] text-parchment group-hover:text-gold-light">
                        {fort.name}
                      </p>
                      <p className="font-body text-[0.85rem] text-parchment/50">{fort.district}</p>
                    </Link>
                    <p className="mt-1 font-diary text-[0.8rem] italic text-parchment/40 line-clamp-1">
                      {fort.tagline}
                    </p>
                  </div>
                  {admin ? (
                    <WishlistButton slug={fort.slug} wishlisted={fort.wishlisted} />
                  ) : (
                    <span className="shrink-0 border border-gold/25 px-2 py-1 font-display text-[0.45rem] uppercase tracking-[0.16em] text-parchment/45">
                      {fort.wishlisted ? "Wishlist" : "Unvisited"}
                    </span>
                  )}
                </div>
              </Reveal>
            ))}
          </div>

          {!admin && (
            <p className="mt-8 text-center font-diary text-[0.85rem] italic text-parchment/40">
              Editing the wishlist belongs to the keeper.{" "}
              <Link href="/admin" className="text-gold/70 underline decoration-gold/30 underline-offset-4 hover:text-gold">
                Open the Keeper&apos;s Desk
              </Link>
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1300px] px-6 py-16 text-center lg:px-10">
        <p className="font-diary text-[0.95rem] italic text-parchment/45">
          The tally keeps itself. Every fort marked visited, every photograph uploaded and every
          memory saved updates this page immediately.
        </p>
      </section>
    </div>
  );
}
