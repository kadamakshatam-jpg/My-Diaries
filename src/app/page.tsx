import Image from "next/image";
import Link from "next/link";
import AntiqueMap, { type MapFort } from "@/components/map/antique-map";
import Reveal from "@/components/reveal";
import { FortCard, Ornament, SectionHeading, StatsStrip } from "@/components/ui";
import { computeStats, getForts } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const forts = await getForts();
  const stats = computeStats(forts);
  const visited = forts.filter((f) => f.visited);
  const wishlist = forts.filter((f) => !f.visited).slice(0, 6);

  const mapForts: MapFort[] = forts.map((f) => ({
    slug: f.slug,
    name: f.name,
    district: f.district,
    region: f.region,
    category: f.category,
    theme: f.theme,
    lat: f.lat,
    lng: f.lng,
    visited: f.visited,
    wishlisted: f.wishlisted,
    tagline: f.tagline,
    heroImage: f.heroImage,
    elevation: f.elevation,
    memory: f.memory,
  }));

  return (
    <div>
      {/* ---------------- HERO ---------------- */}
      <section className="relative flex min-h-[88vh] items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="/forts/raigad.jpg"
            alt="The Nagarkhana gate at Raigad fort"
            fill
            priority
            sizes="100vw"
            className="kenburns object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#140c09]/70" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#140c09]/85 via-[#140c09]/40 to-[#140c09]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#120b09_100%)]" />
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-6 pb-16 pt-24 text-center">
          <div className="animate-rise flex justify-center">
            <CrestSeal />
          </div>
          <p className="animate-rise eyebrow mt-8 !text-[0.6rem] sm:!text-[0.68rem]" style={{ animationDelay: "120ms" }}>
            A personal museum of the forts of Maharashtra
          </p>
          <h1
            className="animate-rise mt-5 font-display text-[2.35rem] leading-[1.04] tracking-[0.1em] text-parchment sm:text-6xl md:text-[4.6rem]"
            style={{ animationDelay: "220ms" }}
          >
            MY FORT
            <br />
            <span className="text-gold-light">DIARIES</span>
          </h1>
          <div className="animate-rise mt-7 flex justify-center" style={{ animationDelay: "320ms" }}>
            <Ornament className="w-72" />
          </div>
          <p
            className="animate-rise mx-auto mt-6 max-w-2xl font-body text-[1.12rem] leading-relaxed text-parchment/80 sm:text-[1.25rem]"
            style={{ animationDelay: "400ms" }}
          >
            An antique atlas of the Sahyadri forts, a chronicle of the Maratha state, and the
            notebook I carry to every rampart — photographs, histories and the small things I do not
            want to forget.
          </p>
          <div
            className="animate-rise mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
            style={{ animationDelay: "520ms" }}
          >
            <a href="#royal-map" className="btn w-full sm:w-auto">
              Open the Royal Map
            </a>
            <Link href="/forts" className="btn btn-ghost w-full sm:w-auto">
              Browse the Archive
            </Link>
          </div>

          <div
            className="animate-rise mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-diary text-sm italic text-parchment/55"
            style={{ animationDelay: "650ms" }}
          >
            <span className="text-gold-light">{stats.visited} forts visited</span>
            <span className="h-1 w-1 rounded-full bg-gold/50" />
            <span>{stats.totalForts} forts charted</span>
            <span className="h-1 w-1 rounded-full bg-gold/50" />
            <span>{stats.districts} districts walked</span>
          </div>
        </div>

        <a
          href="#royal-map"
          className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 font-display text-[0.55rem] uppercase tracking-[0.4em] text-parchment/50 transition-colors hover:text-gold"
        >
          <span className="drift block">↓</span>
          <span className="mt-1 block">Descend</span>
        </a>
      </section>

      {/* ---------------- OPENING NOTE + STATS ---------------- */}
      <section className="relative border-y border-gold/20 bg-[#1a110d]">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-6 py-16 lg:grid-cols-[1.1fr_1fr] lg:px-10 lg:py-20">
          <Reveal>
            <p className="eyebrow">The opening page</p>
            <h2 className="mt-4 text-3xl leading-tight text-parchment sm:text-4xl">
              Every fort keeps two histories.
            </h2>
            <div className="mt-6 space-y-4 font-body text-[1.08rem] leading-relaxed text-parchment/75">
              <p className="drop-cap">
                The first is carved in stone: the gates, the cisterns, the coronation, the siege.
                It belongs to everyone. The second is written in the margins of a traveller&apos;s
                notebook — the hour the mist lifted, the friend who slipped on the steps, the
                tea stall at the base village, the silence on the rampart at sunrise.
              </p>
              <p>
                This diary keeps both. Wander the hand-drawn map, enter a fort through its own
                photograph, read its documented history alongside the legends that cling to it,
                walk its satellite terrain, and then read the chapter I wrote there.
              </p>
            </div>
            <div className="mt-8 flex items-center gap-4">
              <div className="h-px flex-1 bg-gold/25" />
              <p className="font-diary text-sm italic text-gold/70">kept since the first climb</p>
            </div>
          </Reveal>
          <Reveal delay={120} className="self-center">
            <div className="paper corner-ornament relative p-6 sm:p-8">
              <div className="relative z-10">
                <p className="font-display text-[0.6rem] uppercase tracking-[0.3em] text-[#641e24]">
                  The diary in numbers
                </p>
                <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
                  {[
                    { value: stats.visited, label: "Forts visited" },
                    { value: stats.totalForts, label: "Forts charted" },
                    { value: stats.districts, label: "Districts explored" },
                    { value: stats.wishlist, label: "Next on the list" },
                    { value: stats.photos, label: "Photographs kept" },
                    { value: stats.totalForts - stats.visited, label: "Still to walk" },
                  ].map((item) => (
                    <div key={item.label}>
                      <p className="font-display text-3xl leading-none text-[#641e24]">{item.value}</p>
                      <p className="mt-1.5 font-display text-[0.55rem] uppercase tracking-[0.18em] text-[#5f4530]">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-6 h-px bg-[#5f4530]/25" />
                <p className="mt-4 font-diary text-[0.9rem] italic text-[#5f4530]">
                  Tallies update themselves whenever a new fort is entered in the Keeper&apos;s Desk.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------------- MAP ---------------- */}
      <section id="royal-map" className="relative scroll-mt-16 bg-[#0f0a08]">
        <div className="mx-auto max-w-[1400px] px-6 pb-2 pt-16 text-center lg:px-10">
          <p className="eyebrow">The heart of the diary</p>
          <h2 className="mt-4 text-3xl leading-tight text-parchment sm:text-4xl md:text-5xl">
            The Royal Map of Maharashtra
          </h2>
          <div className="mt-5 flex justify-center">
            <Ornament />
          </div>
          <p className="mx-auto mt-5 max-w-2xl font-body text-[1.05rem] leading-relaxed text-parchment/65">
            A hand-drawn sheet after the old surveys — Sahyadri hachures, the great rivers, the
            Konkan coast. Every fort in the diary has its marker, set at its true bearing. Gold for
            the ones I have stood on; muted green for the ones still waiting.
          </p>
        </div>
        <div className="mt-8">
          <AntiqueMap forts={mapForts} />
        </div>
      </section>

      {/* ---------------- THE CHAPTERS WRITTEN ---------------- */}
      <section className="relative bg-[#1a110d]">
        <div className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10">
          <Reveal>
            <SectionHeading
              eyebrow="Written in stone and ink"
              title="The chapters already written"
              intro="The forts I have climbed, each with its history, its gallery and the page of memory I keep for it."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visited.map((fort, i) => (
              <Reveal key={fort.slug} delay={i * 60}>
                <FortCard fort={fort} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- ARCHIVE TEASER ---------------- */}
      <section className="relative overflow-hidden border-y border-gold/20 bg-[#15100c]">
        <div className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <Reveal>
              <SectionHeading
                align="left"
                eyebrow="Still to walk"
                title="Forts waiting on the wishlist"
                intro="Marked, researched and ready. These are the next climbs the diary is looking forward to."
              />
            </Reveal>
            <Reveal delay={100}>
              <Link href="/forts" className="btn btn-ghost shrink-0">
                All {stats.totalForts} forts
              </Link>
            </Reveal>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {wishlist.map((fort, i) => (
              <Reveal key={fort.slug} delay={i * 50}>
                <FortCard fort={fort} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- WHAT IS INSIDE ---------------- */}
      <section className="relative bg-[#1a110d]">
        <div className="mx-auto max-w-[1400px] px-6 py-20 lg:px-10">
          <Reveal>
            <SectionHeading
              eyebrow="Inside every chapter"
              title="What each fort page holds"
              intro="Thirteen sections of history, geography and memory — arranged differently for royal, trekking and coastal forts."
            />
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { n: "I", t: "The Chronicle", d: "Documented history, a timeline and the personalities who shaped the fort — with legends clearly labelled." },
              { n: "II", t: "The Ground", d: "Elevation, district, gait, structures and the actual trek route with distance and difficulty." },
              { n: "III", t: "The Gallery", d: "Archive photographs and the keeper's own pictures and videos, in a cinematic album with full-screen viewing." },
              { n: "IV", t: "The Memory", d: "The personal chapter: companions, the funny incident, the hard hour, the favourite viewpoint, the rating." },
              { n: "V", t: "The Virtual Tour", d: "Real satellite imagery and terrain, a guided route through the fort, and a historical time journey." },
            ].map((item, i) => (
              <Reveal key={item.t} delay={i * 60} className={i === 0 ? "sm:col-span-2 lg:col-span-1" : ""}>
                <div className="h-full border border-gold/20 bg-[#201510] p-5">
                  <p className="font-display text-xs tracking-[0.3em] text-gold/60">{item.n}</p>
                  <h3 className="mt-3 font-display text-base uppercase tracking-[0.14em] text-parchment">
                    {item.t}
                  </h3>
                  <p className="mt-3 font-body text-[0.95rem] leading-relaxed text-parchment/60">{item.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- CLOSING ---------------- */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <Image src="/forts/pratapgad.jpg" alt="Pratapgad fort" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-[#120b09]/85" />
        </div>
        <div className="relative mx-auto max-w-3xl px-6 py-24 text-center">
          <p className="eyebrow">The keeper&apos;s invitation</p>
          <h2 className="mt-5 font-display text-3xl leading-tight text-parchment sm:text-5xl">
            Come stand on the rampart.
          </h2>
          <p className="mx-auto mt-6 max-w-xl font-body text-[1.1rem] leading-relaxed text-parchment/75">
            Choose a fort on the map. The sheet will carry you to its gate, and the door will open
            onto its own photograph. Everything after that is the fort&apos;s to tell.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/#royal-map" className="btn">
              Return to the map
            </Link>
            <Link href="/journal" className="btn btn-light">
              Read my journal
            </Link>
          </div>
          <p className="mt-8 font-diary text-sm italic text-parchment/45">
            Only the keeper can edit the diary. Visitors may wander freely.
          </p>
        </div>
      </section>

      <div className="bg-[#120b09] pb-4 pt-2">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
          <StatsStrip stats={stats} />
        </div>
      </div>
    </div>
  );
}

function CrestSeal() {
  return (
    <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-gold/40">
      <div className="absolute inset-1.5 rounded-full border border-gold/20" />
      <svg width="52" height="52" viewBox="0 0 48 48" aria-hidden>
        <path d="M24 4 L28.5 11 L24 14 L19.5 11 Z" fill="#C69B55" />
        <path
          d="M12 38 V24 L17 28 L24 19 L31 28 L36 24 V38 Z"
          fill="#641E24"
          stroke="#B58A43"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path d="M20 38 V31 a4 4 0 0 1 8 0 v7" fill="none" stroke="#E8D5AC" strokeWidth="1.1" />
        <path d="M8 40.5 H40" stroke="#B58A43" strokeWidth="0.9" />
      </svg>
    </div>
  );
}
