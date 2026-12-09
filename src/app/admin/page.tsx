import Link from "next/link";
import { redirect } from "next/navigation";
import StatusToggles from "@/components/admin/status-toggles";
import { StatTile } from "@/components/ui";
import { isAdmin, USING_DEFAULT_PASSWORD } from "@/lib/auth";
import { computeStats, getForts } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/admin/login?next=/admin");

  const forts = await getForts(true);
  const stats = computeStats(forts.filter((f) => f.status === "published"));
  const drafts = forts.filter((f) => f.status === "draft");
  const visited = forts.filter((f) => f.visited);
  const rest = forts.filter((f) => !f.visited);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">The ledger</p>
          <h1 className="mt-2 font-display text-3xl tracking-[0.1em] text-parchment">
            The Keeper&apos;s Desk
          </h1>
          <p className="mt-2 max-w-2xl font-diary text-[0.9rem] italic text-parchment/50">
            Add a fort, write a memory, hang a photograph, set a tour stop. Everything saved here
            appears on the public diary at once.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/new" className="btn !text-[0.55rem]">
            + Add a fort
          </Link>
          <Link href="/journal" className="btn btn-ghost !text-[0.55rem]">
            The public journal
          </Link>
        </div>
      </div>

      {USING_DEFAULT_PASSWORD && (
        <div className="mt-6 border border-[#B58A43]/40 bg-[#641e24]/15 p-4">
          <p className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-gold/80">
            Security note
          </p>
          <p className="mt-1.5 font-body text-[0.92rem] leading-relaxed text-parchment/70">
            The keeper password is still the default. Add{" "}
            <code className="text-gold-light">ADMIN_PASSWORD</code> and{" "}
            <code className="text-gold-light">AUTH_SECRET</code> to <code>.env.local</code> before you
            share this site.
          </p>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile value={stats.visited} label="Visited" />
        <StatTile value={stats.wishlist} label="Wishlist" />
        <StatTile value={stats.districts} label="Districts" />
        <StatTile value={stats.totalForts} label="Chapters" />
        <StatTile value={stats.photos} label="Photographs" />
        <StatTile value={stats.videos} label="Videos" />
      </div>

      {drafts.length > 0 && (
        <p className="mt-4 border border-gold/25 px-3 py-2 font-body text-[0.88rem] text-parchment/60">
          {drafts.length} draft{drafts.length === 1 ? "" : "s"} hidden from visitors.{" "}
          {drafts.map((d) => (
            <Link key={d.slug} href={`/admin/fort/${d.slug}`} className="text-gold underline decoration-gold/30 underline-offset-4">
              {d.name}
            </Link>
          ))}
        </p>
      )}

      <section className="mt-8">
        <h2 className="font-display text-[0.6rem] uppercase tracking-[0.24em] text-gold/70">
          Visited — {visited.length}
        </h2>
        <div className="mt-3 divide-y divide-gold/10 border border-gold/20 bg-[#1a110d]">
          {visited.map((fort) => (
            <div key={fort.slug} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/fort/${fort.slug}`} className="font-display text-[0.85rem] tracking-[0.06em] text-parchment hover:text-gold-light">
                  {fort.name}
                </Link>
                <p className="font-body text-[0.8rem] text-parchment/40">
                  {fort.district || "District not set"} · {fort.memory.visitDate || fort.visitDate || "no date"}
                </p>
              </div>
              <StatusToggles slug={fort.slug} visited={fort.visited} wishlisted={fort.wishlisted} />
              <Link
                href={`/admin/fort/${fort.slug}`}
                className="font-display text-[0.5rem] uppercase tracking-[0.16em] text-gold/70 hover:text-gold-light"
              >
                Edit →
              </Link>
            </div>
          ))}
          {!visited.length && (
            <p className="px-3 py-6 font-diary text-[0.85rem] italic text-parchment/40">
              No fort marked as visited yet.
            </p>
          )}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-[0.6rem] uppercase tracking-[0.24em] text-gold/70">
          The rest of the atlas — {rest.length}
        </h2>
        <div className="mt-3 divide-y divide-gold/10 border border-gold/20 bg-[#1a110d]">
          {rest.map((fort) => (
            <div key={fort.slug} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/fort/${fort.slug}`} className="font-display text-[0.85rem] tracking-[0.06em] text-parchment hover:text-gold-light">
                  {fort.name}
                </Link>
                <p className="font-body text-[0.8rem] text-parchment/40">
                  {fort.district} · {fort.wishlisted ? "wishlist" : "unvisited"}
                  {fort.status === "draft" ? " · draft" : ""}
                </p>
              </div>
              <StatusToggles slug={fort.slug} visited={fort.visited} wishlisted={fort.wishlisted} />
              <Link
                href={`/admin/fort/${fort.slug}`}
                className="font-display text-[0.5rem] uppercase tracking-[0.16em] text-gold/70 hover:text-gold-light"
              >
                Edit →
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
