import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Gallery from "@/components/fort/gallery";
import KeeperDesk from "@/components/fort/keeper-desk";
import Scrapbook from "@/components/fort/scrapbook";
import Reveal from "@/components/reveal";
import FortTour from "@/components/tour/fort-tour";
import { Ornament } from "@/components/ui";
import { getFort, getForts } from "@/lib/store";
import { isAdmin } from "@/lib/auth";
import { CATEGORY_LABELS, type Fort } from "@/lib/types";

export const dynamic = "force-dynamic";

const THEMES = {
  royal: {
    page: "#150d0a",
    panel: "#1d1310",
    accent: "#641E24",
    accentSoft: "#8a3a3f",
    light: "#C69B55",
    text: "#e8d5ac",
    label: "A royal chapter",
    cover: "linear-gradient(160deg,#251612 0%,#1a100d 60%,#120a08 100%)",
  },
  trek: {
    page: "#101512",
    panel: "#17201a",
    accent: "#344333",
    accentSoft: "#4d6049",
    light: "#a8b89c",
    text: "#e4e1cd",
    label: "An explorer's chapter",
    cover: "linear-gradient(160deg,#1b241c 0%,#131a15 60%,#0d1210 100%)",
  },
  sea: {
    page: "#0c161d",
    panel: "#132430",
    accent: "#1C3341",
    accentSoft: "#2d5568",
    light: "#8fb6c6",
    text: "#e6ded0",
    label: "A coastal chapter",
    cover: "linear-gradient(160deg,#142630 0%,#0e1a21 60%,#0a1319 100%)",
  },
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fort = await getFort(slug);
  if (!fort) return { title: "Fort not found" };
  return {
    title: `${fort.name} — ${fort.district}`,
    description: fort.intro.slice(0, 180),
    openGraph: {
      title: `${fort.name} · My Fort Diaries`,
      description: fort.tagline,
      images: [{ url: fort.heroImage }],
    },
  };
}

function ordinalDate(date?: string) {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export default async function FortPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const fort = await getFort(slug);
  if (!fort || fort.status === "draft") notFound();

  const theme = THEMES[fort.theme] ?? THEMES.royal;
  const keeper = await isAdmin();
  // Printed on the page: every photograph the keeper added travels with the diary.
  const keeperPhotos = fort.gallery.filter((item) =>
    (item.credit ?? "").startsWith("Uploaded by the keeper")
  );
  const all = await getForts();
  const nearby = all
    .filter((f) => f.slug !== fort.slug)
    .sort((a, b) => a.district === fort.district ? -1 : b.district === fort.district ? 1 : 0)
    .slice(0, 3);

  const memory = fort.memory ?? {};
  const hasMemory = Boolean(
    memory.experience || memory.visitDate || memory.special || memory.unforgettable || memory.thoughts
  );

  return (
    <article style={{ backgroundColor: theme.page, color: theme.text }}>
      {/* ---------------- HERO ---------------- */}
      <section className="relative flex min-h-[86vh] items-end overflow-hidden">
        <Image
          src={fort.heroImage}
          alt={`${fort.name} fort, ${fort.district}`}
          fill
          priority
          sizes="100vw"
          className="kenburns object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0806] via-[#0c0806]/50 to-[#0c0806]/25" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,#0a0605_100%)]" />

        <div className="relative z-10 mx-auto w-full max-w-[1300px] px-6 pb-16 pt-32 lg:px-10">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="border px-2.5 py-1 font-display text-[0.5rem] uppercase tracking-[0.18em]"
              style={{ borderColor: `${theme.light}80`, color: theme.light, backgroundColor: "#0c080680" }}
            >
              {theme.label}
            </span>
            <span className="border border-parchment/30 bg-[#0c080680] px-2.5 py-1 font-display text-[0.5rem] uppercase tracking-[0.18em] text-parchment/75">
              {CATEGORY_LABELS[fort.category]}
            </span>
            <span
              className="px-2.5 py-1 font-display text-[0.5rem] uppercase tracking-[0.18em]"
              style={{
                backgroundColor: fort.visited ? "#C69B55" : "#0c0806cc",
                color: fort.visited ? "#1a100d" : "#e8d5acaa",
                border: fort.visited ? "1px solid #C69B55" : "1px solid #e8d5ac44",
              }}
            >
              {fort.visited ? "★ Visited by the keeper" : fort.wishlisted ? "On the wishlist" : "Not yet visited"}
            </span>
          </div>

          {fort.marathiName && (
            <p className="animate-rise mt-6 font-body text-xl tracking-wide text-parchment/60" lang="mr">
              {fort.marathiName}
            </p>
          )}
          <h1
            className="animate-rise mt-2 font-display text-[2.6rem] leading-[1.02] tracking-[0.06em] text-parchment sm:text-6xl md:text-7xl"
            style={{ animationDelay: "120ms" }}
          >
            {fort.name}
          </h1>
          <p
            className="animate-rise mt-3 max-w-2xl font-diary text-lg italic text-parchment/70 sm:text-xl"
            style={{ animationDelay: "220ms" }}
          >
            {fort.tagline}
          </p>

          <div className="animate-rise mt-8 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: "330ms" }}>
            <a href="#tour" className="btn">
              Explore Fort — Start Virtual Tour
            </a>
            {hasMemory && (
              <a href="#memory" className="btn btn-light">
                Read My Memory Chapter
              </a>
            )}
          </div>

          <dl className="animate-rise mt-9 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-3 border-t border-parchment/15 pt-5 sm:grid-cols-4" style={{ animationDelay: "440ms" }}>
            {[
              ["District", fort.district],
              ["Elevation", fort.elevation ? `${fort.elevation} m` : "—"],
              ["Region", fort.region],
              ["Era", fort.era || "—"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-parchment/40">
                  {label}
                </dt>
                <dd className="mt-1 font-body text-[0.98rem] text-parchment/85">{value}</dd>
              </div>
            ))}
          </dl>

          {fort.heroCredit && (
            <p className="relative z-10 mt-6 max-w-xl font-diary text-[0.68rem] italic leading-snug text-parchment/35">
              {fort.heroCredit}
            </p>
          )}
        </div>
      </section>

      {keeper && <KeeperDesk slug={fort.slug} name={fort.name} />}

      {/* ---------------- THE KEEPER'S SCRAPBOOK (first thing after the cover) ---------------- */}
      {(keeper || keeperPhotos.length > 0) && (
      <section
        id="scrapbook"
        className="scroll-mt-28 border-y px-4 py-16 sm:px-6 lg:px-10"
        style={{ borderColor: `${theme.light}22`, backgroundColor: theme.page }}
      >
        <div className="mx-auto max-w-[1300px]">
          <Reveal>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p
                  className="font-display text-[0.58rem] uppercase tracking-[0.3em]"
                  style={{ color: theme.light }}
                >
                  Pasted, not printed
                </p>
                <h2 className="mt-3 font-display text-3xl tracking-[0.06em] text-parchment sm:text-4xl">
                  My photographs
                </h2>
                <p className="mt-3 max-w-2xl font-body text-[1.02rem] leading-relaxed text-parchment/60">
                  Every print I carry home from {fort.name} is taped into this album — crooked
                  corners, handwriting under each one, and a wax seal on the ones I would save from
                  a fire. A photograph appears here the moment I add it. Click one to turn its page.
                </p>
              </div>
              {keeper && (
                <Link
                  href={`/admin/fort/${fort.slug}`}
                  className="btn btn-ghost shrink-0 self-start sm:self-auto"
                >
                  Add a photograph
                </Link>
              )}
            </div>
          </Reveal>
          <Reveal delay={90}>
            <div className="mt-9">
              <Scrapbook
                items={fort.gallery}
                fortName={fort.name}
                slug={fort.slug}
                accent={theme.light}
                canEdit={keeper}
              />
            </div>
          </Reveal>
        </div>
      </section>
      )}

      {/* ---------------- CHAPTER INDEX ---------------- */}
      <nav
        aria-label="Chapter sections"
        className="sticky top-14 z-30 hidden border-y md:block"
        style={{ backgroundColor: `${theme.panel}f2`, borderColor: `${theme.light}33` }}
      >
        <div className="mx-auto flex max-w-[1300px] items-center gap-7 overflow-x-auto px-6 py-3 lg:px-10">
          {[
            ["#scrapbook", "My Photographs"],
            ["#chronicle", "The Chronicle"],
            ["#timeline", "Timeline"],
            ["#ground", "The Ground"],
            ["#gallery", "Gallery"],
            ["#memory", "Memory Chapter"],
            ["#tour", "Virtual Tour"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="shrink-0 font-display text-[0.55rem] uppercase tracking-[0.2em] text-parchment/55 transition-colors hover:text-parchment"
            >
              {label}
            </a>
          ))}
          <span className="ml-auto shrink-0 font-diary text-[0.75rem] italic text-parchment/35">
            {fort.slug}
          </span>
        </div>
      </nav>

      {/* ---------------- INTRO + CHRONICLE ---------------- */}
      <section id="chronicle" className="scroll-mt-28 px-6 py-20 lg:px-10">
        <div className="mx-auto grid max-w-[1300px] gap-12 lg:grid-cols-[1.5fr_1fr]">
          <Reveal>
            <p className="font-display text-[0.58rem] uppercase tracking-[0.3em]" style={{ color: theme.light }}>
              The chronicle
            </p>
            <p
              className="drop-cap mt-5 font-body text-[1.22rem] leading-relaxed"
              style={{ color: `${theme.text}e0` }}
            >
              {fort.intro}
            </p>
            <div className="my-8 flex items-center gap-4">
              <div className="h-px flex-1" style={{ backgroundColor: `${theme.light}33` }} />
              <span style={{ color: theme.light }}>✦</span>
              <div className="h-px flex-1" style={{ backgroundColor: `${theme.light}33` }} />
            </div>
            <p className="font-body text-[1.08rem] leading-[1.85] text-parchment/72">
              {fort.history}
            </p>
            {fort.specialty && (
              <p
                className="mt-7 border-l-2 pl-5 font-diary text-[1.02rem] italic leading-relaxed"
                style={{ borderColor: theme.light, color: `${theme.light}` }}
              >
                {fort.specialty}
              </p>
            )}
            {fort.researchNote && (
              <div className="mt-8 border border-dashed p-4" style={{ borderColor: `${theme.light}44` }}>
                <p className="font-display text-[0.5rem] uppercase tracking-[0.2em]" style={{ color: theme.light }}>
                  Note on the record
                </p>
                <p className="mt-2 font-body text-[0.95rem] leading-relaxed text-parchment/60">
                  {fort.researchNote}
                </p>
              </div>
            )}
          </Reveal>

          <Reveal delay={120}>
            <aside
              className="border p-6"
              style={{ borderColor: `${theme.light}33`, backgroundColor: theme.panel }}
            >
              <p className="font-display text-[0.56rem] uppercase tracking-[0.26em]" style={{ color: theme.light }}>
                The fort at a glance
              </p>
              <dl className="mt-4 space-y-3">
                {[
                  ["Also known as", fort.marathiName || "—"],
                  ["Built / held by", fort.builtBy || "—"],
                  ["Era", fort.era || "—"],
                  ["Category", CATEGORY_LABELS[fort.category]],
                  ["District", fort.district],
                  ["Region", fort.region],
                  ["Elevation", fort.elevation ? `${fort.elevation} m above sea level` : "—"],
                  ["Coordinates", `${fort.lat.toFixed(4)}° N, ${fort.lng.toFixed(4)}° E`],
                  ...(fort.trek?.difficulty ? [["Trek grade", fort.trek.difficulty]] : []),
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 border-b pb-2" style={{ borderColor: `${theme.light}18` }}>
                    <dt className="font-display text-[0.5rem] uppercase tracking-[0.16em] text-parchment/40">
                      {label}
                    </dt>
                    <dd className="text-right font-body text-[0.92rem] text-parchment/80">{value}</dd>
                  </div>
                ))}
              </dl>
              <a href="#tour" className="btn mt-6 w-full !text-[0.55rem]">
                Start virtual tour
              </a>
            </aside>
          </Reveal>
        </div>
      </section>

      {/* ---------------- TIMELINE ---------------- */}
      {fort.timeline.length > 0 && (
        <section id="timeline" className="scroll-mt-28 border-y px-6 py-20 lg:px-10" style={{ borderColor: `${theme.light}22`, backgroundColor: theme.panel }}>
          <div className="mx-auto max-w-[1000px]">
            <Reveal>
              <div className="text-center">
                <p className="font-display text-[0.58rem] uppercase tracking-[0.3em]" style={{ color: theme.light }}>
                  The sequence of years
                </p>
                <h2 className="mt-3 font-display text-3xl tracking-[0.06em] text-parchment sm:text-4xl">
                  A timeline of {fort.name}
                </h2>
                <div className="mt-4 flex justify-center">
                  <Ornament />
                </div>
              </div>
            </Reveal>
            <ol className="relative mt-12 space-y-9 border-l pl-6 sm:pl-10" style={{ borderColor: `${theme.light}44` }}>
              {fort.timeline.map((entry, i) => (
                <Reveal key={`${entry.year}-${entry.title}`} delay={i * 50}>
                  <li className="relative">
                    <span
                      className="absolute -left-[1.72rem] top-1.5 flex h-3 w-3 items-center justify-center rounded-full border sm:-left-[2.72rem]"
                      style={{ borderColor: theme.light, backgroundColor: theme.page }}
                    >
                      <span className="h-1 w-1 rounded-full" style={{ backgroundColor: theme.light }} />
                    </span>
                    <p className="font-display text-sm tracking-[0.18em]" style={{ color: theme.light }}>
                      {entry.year}
                    </p>
                    <h3 className="mt-1 font-display text-lg tracking-[0.05em] text-parchment">
                      {entry.title}
                    </h3>
                    <p className="mt-2 font-body text-[1.02rem] leading-relaxed text-parchment/65">
                      {entry.text}
                    </p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ---------------- PEOPLE ---------------- */}
      {fort.people.length > 0 && (
        <section className="px-6 py-20 lg:px-10">
          <div className="mx-auto max-w-[1300px]">
            <Reveal>
              <p className="font-display text-[0.58rem] uppercase tracking-[0.3em]" style={{ color: theme.light }}>
                Personalities
              </p>
              <h2 className="mt-3 font-display text-3xl tracking-[0.06em] text-parchment sm:text-4xl">
                The people of this fort
              </h2>
            </Reveal>
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {fort.people.map((person, i) => (
                <Reveal key={person.name} delay={i * 50}>
                  <div className="h-full border p-5" style={{ borderColor: `${theme.light}2a`, backgroundColor: theme.panel }}>
                    <p className="font-display text-[0.5rem] uppercase tracking-[0.2em]" style={{ color: theme.light }}>
                      {person.role}
                    </p>
                    <h3 className="mt-2 font-display text-base tracking-[0.05em] text-parchment">
                      {person.name}
                    </h3>
                    <p className="mt-2 font-body text-[0.98rem] leading-relaxed text-parchment/65">
                      {person.text}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------------- GROUND / STRUCTURES / TREK ---------------- */}
      <section id="ground" className="scroll-mt-28 border-t px-6 py-20 lg:px-10" style={{ borderColor: `${theme.light}22` }}>
        <div className="mx-auto max-w-[1300px]">
          <Reveal>
            <p className="font-display text-[0.58rem] uppercase tracking-[0.3em]" style={{ color: theme.light }}>
              The ground
            </p>
            <h2 className="mt-3 font-display text-3xl tracking-[0.06em] text-parchment sm:text-4xl">
              Gates, temples and viewpoints
            </h2>
            <p className="mt-3 max-w-2xl font-body text-[1.02rem] leading-relaxed text-parchment/60">
              What still stands on the hill — and, where the fort is a trek, the route that takes you
              there.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_1fr]">
            <div className="grid gap-3 sm:grid-cols-2">
              {fort.structures.map((structure, i) => (
                <Reveal key={structure.name} delay={i * 40}>
                  <div className="h-full border p-5" style={{ borderColor: `${theme.light}26`, backgroundColor: `${theme.panel}` }}>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-[0.6rem]" style={{ color: `${theme.light}99` }}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h3 className="font-display text-[0.95rem] uppercase tracking-[0.08em] text-parchment">
                        {structure.name}
                      </h3>
                    </div>
                    <p className="mt-2 font-body text-[0.97rem] leading-relaxed text-parchment/62">
                      {structure.text}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>

            <div className="space-y-5">
              {fort.trek && (
                <Reveal>
                  <div className="border p-6" style={{ borderColor: `${theme.light}33`, backgroundColor: theme.panel }}>
                    <p className="font-display text-[0.55rem] uppercase tracking-[0.24em]" style={{ color: theme.light }}>
                      The trail
                    </p>
                    <dl className="mt-4 space-y-2.5">
                      {[
                        ["Grade", fort.trek.difficulty],
                        ["Distance", fort.trek.distance],
                        ["Time", fort.trek.duration],
                        ["Base village", fort.trek.baseVillage],
                        ["Best season", fort.trek.bestSeason],
                        ["Route", fort.trek.route],
                      ]
                        .filter(([, v]) => Boolean(v))
                        .map(([label, value]) => (
                          <div key={label as string} className="flex justify-between gap-4 border-b pb-2" style={{ borderColor: `${theme.light}18` }}>
                            <dt className="font-display text-[0.48rem] uppercase tracking-[0.16em] text-parchment/40">
                              {label}
                            </dt>
                            <dd className="max-w-[65%] text-right font-body text-[0.9rem] text-parchment/80">
                              {value}
                            </dd>
                          </div>
                        ))}
                    </dl>
                    <p className="mt-3 font-diary text-[0.72rem] italic text-parchment/35">
                      Route details change with the season and the forest department&apos;s rules —
                      confirm locally before climbing.
                    </p>
                  </div>
                </Reveal>
              )}

              {fort.facts.length > 0 && (
                <Reveal delay={80}>
                  <div className="border p-6" style={{ borderColor: `${theme.light}33`, backgroundColor: theme.panel }}>
                    <p className="font-display text-[0.55rem] uppercase tracking-[0.24em]" style={{ color: theme.light }}>
                      Curious details
                    </p>
                    <ul className="mt-4 space-y-3">
                      {fort.facts.map((fact) => (
                        <li key={fact} className="flex gap-3 font-body text-[0.97rem] leading-relaxed text-parchment/70">
                          <span style={{ color: theme.light }}>✦</span>
                          <span>{fact}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              )}

              <Reveal delay={140}>
                <a
                  href={`https://www.google.com/maps/@?api=1&map_action=map&center=${fort.lat},${fort.lng}&zoom=15&basemap=satellite`}
                  target="_blank"
                  rel="noreferrer"
                  className="block border p-4 text-center transition-colors hover:bg-white/5"
                  style={{ borderColor: `${theme.light}33` }}
                >
                  <span className="font-display text-[0.55rem] uppercase tracking-[0.2em]" style={{ color: theme.light }}>
                    View the location on Google Maps ↗
                  </span>
                </a>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- GALLERY ---------------- */}
      <section id="gallery" className="scroll-mt-28 border-t px-6 py-20 lg:px-10" style={{ borderColor: `${theme.light}22`, backgroundColor: theme.panel }}>
        <div className="mx-auto max-w-[1300px]">
          <Reveal>
            <p className="font-display text-[0.58rem] uppercase tracking-[0.3em]" style={{ color: theme.light }}>
              The album
            </p>
            <h2 className="mt-3 font-display text-3xl tracking-[0.06em] text-parchment sm:text-4xl">
              {fort.name} in pictures
            </h2>
            <p className="mt-3 max-w-2xl font-body text-[1.02rem] leading-relaxed text-parchment/60">
              Archive photographs of the fort, each credited to its source. The keeper&apos;s own
              photographs are taped into the album at the top of this page.
            </p>
          </Reveal>
          <div className="mt-9">
            <Gallery items={fort.gallery} fortName={fort.name} />
          </div>
        </div>
      </section>

      {/* ---------------- MEMORY CHAPTER ---------------- */}
      <section id="memory" className="scroll-mt-28 px-4 py-20 sm:px-6 lg:px-10" style={{ backgroundColor: theme.page }}>
        <div className="mx-auto max-w-[1100px]">
          <Reveal>
            <div className="text-center">
              <p className="font-display text-[0.58rem] uppercase tracking-[0.3em]" style={{ color: theme.light }}>
                Written in my own hand
              </p>
              <h2 className="mt-3 font-display text-3xl tracking-[0.1em] text-parchment sm:text-5xl">
                MY MEMORY CHAPTER
              </h2>
              <div className="mt-4 flex justify-center">
                <Ornament />
              </div>
              <p className="mx-auto mt-4 max-w-xl font-diary text-[0.95rem] italic text-parchment/50">
                {hasMemory
                  ? "The fort's history is public. This page is not."
                  : "This page is still blank. The keeper's account of the climb will be written here."}
              </p>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div className="paper corner-ornament relative mt-10 p-6 sm:p-10">
              <div className="relative z-10">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#5f4530]/30 pb-5">
                  <div>
                    <p className="font-display text-[0.5rem] uppercase tracking-[0.26em] text-[#641e24]">
                      Entry · {fort.name}
                    </p>
                    <p className="mt-1 font-fell text-2xl italic text-[#3a271b]">
                      {memory.visitDate ? ordinalDate(memory.visitDate) : "Date of visit not entered"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-[0.5rem] uppercase tracking-[0.22em] text-[#641e24]">
                      Companions
                    </p>
                    <p className="mt-1 max-w-[240px] font-fell text-[1.05rem] italic text-[#4a3221]">
                      {memory.companions || "—"}
                    </p>
                  </div>
                </div>

                {memory.rating ? (
                  <div className="mt-4 flex items-center gap-2">
                    <span className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-[#5f4530]">
                      The climb, out of five
                    </span>
                    <span className="text-lg tracking-[0.2em] text-[#B58A43]">
                      {"★".repeat(Math.max(0, Math.min(5, memory.rating)))}
                      <span className="text-[#5f4530]/30">
                        {"★".repeat(Math.max(0, 5 - Math.min(5, memory.rating)))}
                      </span>
                    </span>
                  </div>
                ) : null}

                {hasMemory ? (
                  <div className="mt-6 grid gap-6 md:grid-cols-2">
                    {[
                      ["The day itself", memory.experience],
                      ["What made it special", memory.special],
                      ["The favourite spot", memory.favouriteSpot],
                      ["Something that made me laugh", memory.funny],
                      ["What I will never forget", memory.unforgettable],
                      ["The hard part", memory.challenges],
                      ["What I still think about", memory.thoughts],
                    ]
                      .filter(([, text]) => Boolean(text))
                      .map(([label, text]) => (
                        <div key={label} className={label === "The day itself" ? "md:col-span-2" : ""}>
                          <p className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-[#641e24]">
                            {label}
                          </p>
                          <p
                            className={`mt-1.5 font-fell text-[1.02rem] leading-[1.75] text-[#3a271b] ${
                              label === "The day itself" ? "text-[1.1rem]" : ""
                            }`}
                          >
                            {text}
                          </p>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="mt-6 font-fell text-[1.05rem] leading-relaxed text-[#4a3221]">
                    Nothing is written here yet. This fort is{" "}
                    {fort.visited ? "marked as visited" : "still on the list"}. Sign in at the
                    Keeper&apos;s Desk to add the date, the companions and the small things worth
                    keeping.
                  </p>
                )}

                {memory.voiceUrl && (
                  <div className="mt-6 border-t border-[#5f4530]/30 pt-4">
                    <p className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-[#641e24]">
                      A voice note from the fort
                    </p>
                    <audio controls src={memory.voiceUrl} className="mt-2 w-full max-w-md">
                      <track kind="captions" />
                    </audio>
                  </div>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#5f4530]/30 pt-4">
                  <p className="font-fell text-[0.85rem] italic text-[#5f4530]">
                    {fort.visited ? "Signed at the rampart." : "To be signed after the climb."}
                  </p>
                  <Link
                    href={`/admin/fort/${fort.slug}`}
                    className="font-display text-[0.5rem] uppercase tracking-[0.18em] text-[#641e24] underline decoration-[#641e24]/30 underline-offset-4 hover:decoration-[#641e24]"
                  >
                    Keeper: write this page →
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------------- TOUR ---------------- */}
      <section className="border-t px-4 py-20 sm:px-6 lg:px-10" style={{ borderColor: `${theme.light}22`, backgroundColor: theme.panel }}>
        <div className="mx-auto max-w-[1300px]">
          <Reveal>
            <div className="text-center">
              <p className="font-display text-[0.58rem] uppercase tracking-[0.3em]" style={{ color: theme.light }}>
                The virtual tour
              </p>
              <h2 className="mt-3 font-display text-3xl tracking-[0.06em] text-parchment sm:text-4xl">
                Explore {fort.name} from the air
              </h2>
              <div className="mt-4 flex justify-center">
                <Ornament />
              </div>
              <p className="mx-auto mt-4 max-w-2xl font-body text-[1.02rem] leading-relaxed text-parchment/60">
                Real satellite imagery and surveyed terrain. Three ways to travel: wander freely,
                follow the guided route, or open the historical pages attached to each place.
              </p>
            </div>
          </Reveal>
          <Reveal delay={100} className="mt-8">
            <FortTour fort={fort} />
          </Reveal>
        </div>
      </section>

      {/* ---------------- NEXT CHAPTERS ---------------- */}
      <section className="border-t px-6 py-16 lg:px-10" style={{ borderColor: `${theme.light}22` }}>
        <div className="mx-auto max-w-[1300px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-display text-[0.55rem] uppercase tracking-[0.26em]" style={{ color: theme.light }}>
                Turn the page
              </p>
              <h2 className="mt-2 font-display text-2xl tracking-[0.06em] text-parchment sm:text-3xl">
                Other chapters in the diary
              </h2>
            </div>
            <Link href="/forts" className="btn btn-ghost !text-[0.55rem]">
              The whole archive →
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {nearby.map((other: Fort) => (
              <Link
                key={other.slug}
                href={`/fort/${other.slug}`}
                className="group relative block overflow-hidden border"
                style={{ borderColor: `${theme.light}2a` }}
              >
                <div className="relative h-40">
                  <Image
                    src={other.heroImage}
                    alt={other.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover opacity-80 transition-all duration-700 group-hover:scale-105 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c0806] to-transparent" />
                  <div className="absolute inset-x-3 bottom-2">
                    <p className="font-display text-sm tracking-[0.1em] text-parchment">{other.name}</p>
                    <p className="font-body text-[0.82rem] text-parchment/55">{other.district}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
