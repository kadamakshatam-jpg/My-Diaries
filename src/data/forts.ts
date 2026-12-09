import type { Fort, MediaItem } from "@/lib/types";
import { royalForts, type SeedFort } from "./seed-royal";
import { trekForts } from "./seed-trek";
import { seaForts, landForts } from "./seed-sea";
import { catalogForts } from "./forts-catalog";
import images from "../../data/images.json";
import galleryData from "../../data/gallery.json";

type ImageRecord = { hero: string; title: string; source: string; artist?: string; license?: string };
type GalleryRecord = { src: string; source: string; artist?: string; license?: string; title?: string };

const imageMap = images as Record<string, ImageRecord>;
const galleryMap = galleryData as Record<string, GalleryRecord[]>;

const NOW = "2026-12-06T00:00:00.000Z";

function archiveGallery(slug: string): MediaItem[] {
  const entries = galleryMap[slug] ?? [];
  return entries.map((entry, index) => ({
    id: `${slug}-archive-${index + 1}`,
    type: "photo" as const,
    url: entry.src,
    caption: entry.title ?? "",
    description:
      "Archive photograph of the fort, sourced from Wikimedia Commons. Your own photographs can replace these in the admin diary.",
    credit: `Photo: ${entry.artist || "Wikimedia Commons contributor"} · ${entry.license || "see source"} · Wikimedia Commons`,
  }));
}

function normalise(seed: SeedFort): Fort {
  const meta = imageMap[seed.slug];
  const gallery = archiveGallery(seed.slug);
  const archiveHero = meta?.hero ? null : gallery[0]?.url;
  const placeholder = !meta?.hero && !archiveHero;
  return {
    id: seed.slug,
    slug: seed.slug,
    name: seed.name,
    marathiName: seed.marathiName ?? "",
    district: seed.district,
    region: seed.region,
    category: seed.category,
    theme: seed.theme,
    lat: seed.lat,
    lng: seed.lng,
    elevation: seed.elevation,
    visited: seed.visited,
    visitDate: seed.visitDate,
    wishlisted: seed.wishlisted ?? false,
    tagline: seed.tagline,
    intro: seed.intro,
    history: seed.history,
    specialty: seed.specialty,
    builtBy: seed.builtBy ?? "",
    era: seed.era ?? "",
    timeline: seed.timeline ?? [],
    people: seed.people ?? [],
    structures: seed.structures ?? [],
    facts: seed.facts ?? [],
    trek: seed.trek,
    heroImage: meta?.hero ?? archiveHero ?? "/placeholder-fort.svg",
    heroCredit: placeholder
      ? "Placeholder image — add a real photograph from the admin diary."
      : archiveHero
        ? gallery[0].credit ?? "Photo: Wikimedia Commons"
        : `Photo: ${meta!.artist || "Wikimedia Commons contributor"} · ${meta!.license || "see source"} · Wikimedia Commons`,
    gallery,
    memory: seed.memory ?? {},
    landmarks: seed.landmarks ?? [],
    status: seed.status ?? "published",
    researchNote: seed.researchNote,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

export function buildSeedForts(): Fort[] {
  // Curated chapters come first; the statewide catalog fills in everything else.
  const seeds = [...royalForts, ...trekForts, ...seaForts, ...landForts, ...catalogForts];
  const seenSlugs = new Set<string>();
  const seenNames = new Set<string>();
  const unique: SeedFort[] = [];

  for (const seed of seeds) {
    const name = seed.name.toLowerCase().replace(/\bfort(ress)?\b/g, "").replace(/[^a-z0-9]/g, "").trim();
    if (seenSlugs.has(seed.slug) || (name && seenNames.has(name))) continue;
    seenSlugs.add(seed.slug);
    if (name) seenNames.add(name);
    unique.push(seed);
  }

  return unique.map(normalise);
}

export const SEED_FORTS = buildSeedForts();
