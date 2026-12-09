import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { SEED_FORTS } from "@/data/forts";
import { getRemoteFile, putRemoteFile, readRemoteDoc, REMOTE_ENABLED, writeRemoteDoc } from "@/lib/remote";
import type { Fort, Landmark, MediaItem, Memory, SiteStats } from "@/lib/types";

export type FortInput = Partial<Omit<Fort, "id" | "slug">> & { name: string };

export interface MuseumDB {
  version: number;
  settings: {
    ownerName: string;
    diarySubtitle: string;
  };
  forts: Fort[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "museum.json");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

export const SUPABASE_ENABLED = REMOTE_ENABLED;
export const HOSTED_STORAGE = REMOTE_ENABLED;

/** A short per-instance cache keeps one object download from serving every request. */
let remoteCache: { db: MuseumDB; at: number } | null = null;
const REMOTE_CACHE_MS = 15_000;

let writeQueue: Promise<unknown> = Promise.resolve();

/**
 * Serverless hosts (Vercel, Workers) mount a read-only filesystem, so the diary
 * cannot be written to disk there. The site must still render from the seeded
 * chapters instead of failing every request, and edits must fail loudly rather
 * than pretend to save.
 */
export const READ_ONLY_HOST = process.env.VERCEL === "1" || process.env.MFD_READ_ONLY === "1";

let diskWritable: boolean | null = READ_ONLY_HOST ? false : null;

async function canWriteDisk() {
  if (diskWritable !== null) return diskWritable;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    diskWritable = true;
  } catch {
    diskWritable = false;
  }
  return diskWritable;
}

function freshDb(): MuseumDB {
  return {
    version: 1,
    settings: {
      ownerName: "The Keeper of this Diary",
      diarySubtitle: "A personal museum of the forts of Maharashtra",
    },
    forts: SEED_FORTS,
  };
}

async function ensureFile() {
  try {
    await fs.access(DB_PATH);
    return;
  } catch {
    // No diary on disk yet: write the seeded one, or fall through when read-only.
  }
  try {
    await fs.writeFile(DB_PATH, JSON.stringify(freshDb(), null, 2), "utf8");
  } catch {
    diskWritable = false;
  }
}

export async function readDb(): Promise<MuseumDB> {
  if (REMOTE_ENABLED) {
    if (remoteCache && Date.now() - remoteCache.at < REMOTE_CACHE_MS) return remoteCache.db;
    const doc = await readRemoteDoc<MuseumDB>();
    if (doc && Array.isArray(doc.forts)) {
      remoteCache = { db: doc, at: Date.now() };
      return doc;
    }
    return freshDb();
  }
  if (!(await canWriteDisk())) return freshDb();
  try {
    await ensureFile();
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as MuseumDB;
    if (!Array.isArray(parsed.forts)) return freshDb();
    return parsed;
  } catch {
    return freshDb();
  }
}

async function writeDb(db: MuseumDB) {
  if (REMOTE_ENABLED) {
    await writeRemoteDoc(db);
    remoteCache = { db, at: Date.now() };
    return;
  }
  if (!(await canWriteDisk())) {
    throw new Error(
      "The diary is read-only on this host: its pages are stored on a read-only filesystem. Run the site locally to make edits, or give it hosted storage."
    );
  }
  const tmp = DB_PATH + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DB_PATH);
}

async function mutate<T>(fn: (db: MuseumDB) => Promise<T> | T): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = await readDb();
    const result = await fn(db);
    await writeDb(db);
    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run as Promise<T>;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

export async function getForts(includeDrafts = false): Promise<Fort[]> {
  const db = await readDb();
  return db.forts
    .filter((f) => includeDrafts || f.status !== "draft")
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getFort(slug: string): Promise<Fort | null> {
  const db = await readDb();
  return db.forts.find((f) => f.slug === slug) ?? null;
}

export async function getSettings() {
  const db = await readDb();
  return db.settings;
}

export async function createFort(input: FortInput): Promise<Fort> {
  return mutate((db) => {
    const base = slugify(input.name) || `fort-${Date.now()}`;
    let slug = base;
    let n = 2;
    while (db.forts.some((f) => f.slug === slug)) slug = `${base}-${n++}`;
    const now = new Date().toISOString();
    const fort: Fort = {
      id: crypto.randomUUID(),
      slug,
      name: input.name,
      marathiName: input.marathiName ?? "",
      district: input.district ?? "",
      region: input.region ?? "Maharashtra",
      category: input.category ?? "hill",
      theme: input.theme ?? "royal",
      lat: Number(input.lat ?? 19.0),
      lng: Number(input.lng ?? 75.0),
      elevation: Number(input.elevation ?? 0),
      visited: Boolean(input.visited),
      visitDate: input.visitDate ?? "",
      wishlisted: Boolean(input.wishlisted),
      tagline: input.tagline ?? "",
      intro: input.intro ?? "",
      history: input.history ?? "",
      specialty: input.specialty ?? "",
      builtBy: input.builtBy ?? "",
      era: input.era ?? "",
      timeline: input.timeline ?? [],
      people: input.people ?? [],
      structures: input.structures ?? [],
      facts: input.facts ?? [],
      trek: input.trek,
      heroImage: input.heroImage?.trim() || "/placeholder-fort.svg",
      heroCredit: input.heroCredit ?? "Photograph uploaded by the diary's keeper.",
      gallery: input.gallery ?? [],
      memory: input.memory ?? {},
      landmarks: input.landmarks ?? [],
      status: input.status ?? "published",
      researchNote: input.researchNote ?? "",
      createdAt: now,
      updatedAt: now,
    };
    db.forts.push(fort);
    return fort;
  });
}

export async function updateFort(slug: string, patch: Partial<Fort>): Promise<Fort | null> {
  return mutate((db) => {
    const fort = db.forts.find((f) => f.slug === slug);
    if (!fort) return null;
    const clean: Record<string, unknown> = { ...patch };
    delete clean.id;
    delete clean.slug;
    delete clean.createdAt;
    Object.assign(fort, clean, { updatedAt: new Date().toISOString() });
    if (typeof fort.lat === "string") fort.lat = Number(fort.lat);
    if (typeof fort.lng === "string") fort.lng = Number(fort.lng);
    if (typeof fort.elevation === "string") fort.elevation = Number(fort.elevation);
    return fort;
  });
}

export async function deleteFort(slug: string): Promise<boolean> {
  return mutate((db) => {
    const index = db.forts.findIndex((f) => f.slug === slug);
    if (index === -1) return false;
    db.forts.splice(index, 1);
    return true;
  });
}

export async function setVisited(slug: string, visited: boolean, visitDate?: string) {
  return updateFort(slug, {
    visited,
    visitDate: visitDate ?? undefined,
    wishlisted: visited ? false : undefined,
  } as Partial<Fort>);
}

export async function setWishlist(slug: string, wishlisted: boolean) {
  return updateFort(slug, { wishlisted } as Partial<Fort>);
}

export async function updateMemory(slug: string, memory: Memory) {
  return mutate((db) => {
    const fort = db.forts.find((f) => f.slug === slug);
    if (!fort) return null;
    fort.memory = { ...fort.memory, ...memory };
    fort.updatedAt = new Date().toISOString();
    if (memory.visitDate) fort.visitDate = memory.visitDate;
    return fort;
  });
}

export async function addMedia(slug: string, items: MediaItem[]) {
  return mutate((db) => {
    const fort = db.forts.find((f) => f.slug === slug);
    if (!fort) return null;
    fort.gallery = [...fort.gallery, ...items];
    fort.updatedAt = new Date().toISOString();
    return fort;
  });
}

export async function updateMedia(slug: string, id: string, patch: Partial<MediaItem>) {
  return mutate((db) => {
    const fort = db.forts.find((f) => f.slug === slug);
    if (!fort) return null;
    const item = fort.gallery.find((m) => m.id === id);
    if (!item) return null;
    Object.assign(item, patch, { id: item.id, url: item.url, type: item.type });
    fort.updatedAt = new Date().toISOString();
    return fort;
  });
}

export async function deleteMedia(slug: string, id: string) {
  return mutate((db) => {
    const fort = db.forts.find((f) => f.slug === slug);
    if (!fort) return null;
    fort.gallery = fort.gallery.filter((m) => m.id !== id);
    fort.updatedAt = new Date().toISOString();
    return fort;
  });
}

export async function reorderMedia(slug: string, orderedIds: string[]) {
  return mutate((db) => {
    const fort = db.forts.find((f) => f.slug === slug);
    if (!fort) return null;
    const map = new Map(fort.gallery.map((m) => [m.id, m]));
    const ordered = orderedIds.map((id) => map.get(id)).filter(Boolean) as MediaItem[];
    const rest = fort.gallery.filter((m) => !orderedIds.includes(m.id));
    fort.gallery = [...ordered, ...rest];
    fort.updatedAt = new Date().toISOString();
    return fort;
  });
}

export async function addLandmark(slug: string, landmark: Omit<Landmark, "id">) {
  return mutate((db) => {
    const fort = db.forts.find((f) => f.slug === slug);
    if (!fort) return null;
    fort.landmarks.push({ ...landmark, id: crypto.randomUUID() });
    fort.updatedAt = new Date().toISOString();
    return fort;
  });
}

export async function updateLandmark(slug: string, id: string, patch: Partial<Landmark>) {
  return mutate((db) => {
    const fort = db.forts.find((f) => f.slug === slug);
    if (!fort) return null;
    const lm = fort.landmarks.find((l) => l.id === id);
    if (!lm) return null;
    Object.assign(lm, patch, { id: lm.id });
    fort.updatedAt = new Date().toISOString();
    return fort;
  });
}

export async function deleteLandmark(slug: string, id: string) {
  return mutate((db) => {
    const fort = db.forts.find((f) => f.slug === slug);
    if (!fort) return null;
    fort.landmarks = fort.landmarks.filter((l) => l.id !== id);
    fort.updatedAt = new Date().toISOString();
    return fort;
  });
}

export function computeStats(forts: Fort[]): SiteStats {
  const visitedForts = forts.filter((f) => f.visited);
  const photos = forts.reduce((sum, f) => sum + f.gallery.filter((g) => g.type === "photo").length, 0);
  const videos = forts.reduce((sum, f) => sum + f.gallery.filter((g) => g.type === "video").length, 0);
  return {
    totalForts: forts.length,
    visited: visitedForts.length,
    wishlist: forts.filter((f) => f.wishlisted && !f.visited).length,
    districts: new Set(visitedForts.map((f) => f.district).filter(Boolean)).size,
    adventures: visitedForts.filter((f) => f.memory.visitDate || f.visitDate).length,
    photos,
    videos,
    landmarks: forts.reduce((sum, f) => sum + f.landmarks.length, 0),
  };
}

export async function getStats() {
  return computeStats(await getForts(true));
}

const EXT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/mp4",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};

export async function saveUpload(file: File): Promise<string> {
  const ext = (path.extname(file.name) || "").toLowerCase().slice(0, 8);
  const safeExt = /^\.(jpe?g|png|webp|gif|mp4|webm|mov|m4v|mp3|m4a|wav|ogg)$/.test(ext) ? ext : "";
  const name = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${safeExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (REMOTE_ENABLED) {
    const contentType = file.type || EXT_TYPES[safeExt] || "application/octet-stream";
    return putRemoteFile(name, new Uint8Array(buffer), contentType);
  }

  if (!(await canWriteDisk())) {
    throw new Error("This deployment cannot store uploads: its filesystem is read-only.");
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  return `/api/files/${name}`;
}

export async function readUpload(name: string) {
  const safe = path.basename(name);

  if (REMOTE_ENABLED) {
    const file = await getRemoteFile(safe);
    return file ? { data: file.data, name: safe, contentType: file.contentType } : null;
  }

  const full = path.join(UPLOAD_DIR, safe);
  if (!full.startsWith(UPLOAD_DIR)) return null;
  try {
    const data = await fs.readFile(full);
    return { data, name: safe, contentType: undefined as string | undefined };
  } catch {
    return null;
  }
}
