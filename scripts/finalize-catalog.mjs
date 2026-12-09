/**
 * Finishes the statewide fort catalog without re-running the long network pass.
 *
 *  - merges the forts already located in .tmp/geo-progress.json into .tmp/catalog.json
 *  - resolves the last few names through Nominatim (best effort, paced)
 *  - fetches a Commons lead photo for each new fort (best effort)
 *  - regenerates src/data/forts-catalog.ts from the merged records, so repeated
 *    runs can never duplicate entries
 *
 * Run: node scripts/finalize-catalog.mjs
 */
import fs from "node:fs/promises";
import path from "node:path";

const UA = "MyFortDiaries/1.0 (personal heritage archive; local project)";
const BBOX = { west: 72.4, east: 81.3, north: 22.45, south: 15.6 };
const PROGRESS = ".tmp/geo-progress.json";
const CATALOG = ".tmp/catalog.json";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function json(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      last = e;
      await sleep(2000 * (i + 1));
    }
  }
  throw last;
}

const norm = (s) =>
  s
    .toLowerCase()
    .replace(/\bfort(ress)?\b/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

const distanceKm = (a, b) => {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};

async function locate(name) {
  const clean = name.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
  const url =
    "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=in&q=" +
    encodeURIComponent(`${clean} Maharashtra`);
  const hits = await json(url);
  for (const hit of hits) {
    const lat = Number(hit.lat);
    const lng = Number(hit.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (lat < BBOX.south || lat > BBOX.north || lng < BBOX.west || lng > BBOX.east) continue;
    const addr = hit.address ?? {};
    if (addr.state && !/maharashtra/i.test(addr.state)) continue;
    return {
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      district: (addr.state_district || addr.county || addr.city_district || "Maharashtra")
        .replace(/\s*(District|division)$/i, "")
        .trim(),
      place: hit.display_name,
    };
  }
  return null;
}

async function findPhoto(name, district) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=6&gsrsearch=" +
    encodeURIComponent(`filetype:bitmap ${name} fort ${district === "Maharashtra" ? "" : district}`.trim()) +
    "&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1400";
  try {
    const data = await json(url, 2);
    const pages = (data.query?.pages ?? []).filter((p) => p.imageinfo?.[0]);
    if (!pages.length) return null;
    const wanted = norm(name);
    const score = (p) => {
      const title = norm(p.title.replace(/^File:/, ""));
      let s = 0;
      if (wanted && title.includes(wanted)) s += 10;
      if (/map|logo|icon|symbol|diagram/i.test(p.title)) s -= 10;
      return s - p.index * 0.1;
    };
    pages.sort((a, b) => score(b) - score(a));
    const page = pages[0];
    const info = page.imageinfo[0];
    const meta = info.extmetadata ?? {};
    const strip = (v) =>
      (v?.value ?? "")
        .replace(/<[^>]*>/g, "")
        .replace(/\s+/g, " ")
        .trim();
    return {
      file: page.title.replace(/^File:/, ""),
      thumb: info.thumburl ?? info.url,
      artist: strip(meta.Artist) || "Wikimedia Commons contributor",
      license: strip(meta.LicenseShortName) || "see source page",
      descriptionUrl: info.descriptionurl ?? "",
    };
  } catch {
    return null;
  }
}

function theme(name, district) {
  const sea =
    /janjira|sindhudurg|vijaydurg|arnala|vasai|kolaba|suvarnadurg|khanderi|underi|ghodbunder|bankot|jaigad|gopalgad|anjanvel|devgad|yashwantgad|harnai|murud|worli|kasa|satpati|revas|ambol|sarjekot|tadvi|padmadurg/i.test(
      name
    );
  const hill = /gad|durg|garh|giri|fort|hill|machi/i.test(name) || /hill/i.test(district);
  const category = sea ? "sea" : hill ? "hill" : "land";
  return { category, theme: sea ? "sea" : hill ? "trek" : "royal" };
}

async function main() {
  const catalog = JSON.parse(await fs.readFile(CATALOG, "utf8"));
  const images = JSON.parse(await fs.readFile("data/images.json", "utf8"));
  const progress = JSON.parse(await fs.readFile(PROGRESS, "utf8"));

  const present = new Set(catalog.map((r) => norm(r.name)));
  const points = catalog.map((r) => ({ lat: r.lat, lng: r.lng }));

  const skipped = Object.values(progress).filter((p) => !(p.lat && p.lng));
  const located = Object.values(progress).filter((p) => p.lat && p.lng);
  console.log("already located:", located.length, "still unresolved:", skipped.length);

  // resolve the handful of names the earlier pass never reached
  const last = [
    "Vaghera Fort",
    "Vajragad",
    "Vasantgad",
    "Virathan Fort",
  ].filter((n) => !present.has(norm(n)) && !progress[norm(n)]);

  for (const name of last) {
    try {
      const hit = await locate(name);
      if (!hit) {
        progress[norm(name)] = { name, skip: "no match" };
        console.log("no match", name);
      } else if (points.some((p) => distanceKm(p, hit) < 0.4)) {
        progress[norm(name)] = { name, skip: "already plotted nearby", ...hit };
        console.log("skip nearby", name);
      } else {
        points.push(hit);
        progress[norm(name)] = { name, ...hit };
        console.log("located", name, hit.lat, hit.lng, hit.district);
      }
    } catch (e) {
      console.log("gave up on", name, String(e).slice(0, 50));
    }
    await fs.writeFile(PROGRESS, JSON.stringify(progress, null, 2));
    await sleep(1500);
  }

  const used = new Set(catalog.map((r) => r.slug));
  const added = [];

  for (const p of Object.values(progress)) {
    if (!(p.lat && p.lng)) continue;
    if (present.has(norm(p.name))) continue;
    let slug = slugify(p.name);
    if (!slug || used.has(slug)) {
      if (used.has(slug)) continue;
    }
    used.add(slug);
    present.add(norm(p.name));

    const { category, theme: t } = theme(p.name, p.district || "Maharashtra");
    const record = {
      slug,
      name: p.name,
      district: p.district || "Maharashtra",
      category,
      theme: t,
      lat: p.lat,
      lng: p.lng,
      elevation: 0,
      qid: "",
      wikiTitle: "",
      image: "",
      curated: false,
      extract: "",
      source: "OpenStreetMap",
      place: p.place,
      credit: null,
    };

    await fs.mkdir("public/forts", { recursive: true });
    const dest = path.join("public/forts", `${slug}.jpg`);
    let hasPhoto = false;
    try {
      await fs.access(dest);
      hasPhoto = true;
    } catch {
      if (p.photo !== null) {
        const photo = await findPhoto(p.name, record.district);
        progress[norm(p.name)] = { ...progress[norm(p.name)], photo: photo ? photo.file : null };
        await fs.writeFile(PROGRESS, JSON.stringify(progress, null, 2));
        if (photo?.thumb) {
          try {
            const res = await fetch(photo.thumb, { headers: { "user-agent": UA } });
            if (!res.ok) throw new Error(String(res.status));
            const buf = Buffer.from(await res.arrayBuffer());
            if (buf.length < 4000) throw new Error("too small");
            await fs.writeFile(dest, buf);
            images[slug] = {
              hero: `/forts/${slug}.jpg`,
              title: record.name,
              source:
                photo.descriptionUrl ||
                `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(photo.file)}`,
              artist: photo.artist,
              license: photo.license,
            };
            await fs.writeFile("data/images.json", JSON.stringify(images, null, 2));
            hasPhoto = true;
          } catch (e) {
            console.log("image failed", slug, String(e).slice(0, 40));
          }
        }
        await sleep(900);
      }
    }
    record.image = hasPhoto ? `/forts/${slug}.jpg` : "";
    added.push(record);
  }

  const merged = [...catalog, ...added];
  await fs.writeFile(CATALOG, JSON.stringify(merged, null, 2));

  /* --------------------------- regenerate the seed --------------------------- */
  const entries = merged.map((r) => {
    const where =
      !r.district || r.district === "Maharashtra" || r.district === "India"
        ? "Maharashtra"
        : `${r.district}, Maharashtra`;
    const intro =
      r.extract && r.extract.length > 20
        ? r.extract
        : `${r.name} is a fort in ${where}, recorded in the statewide survey of the state's forts.`;
    const history =
      r.extract && r.extract.length > 400
        ? r.extract
        : `No detailed chronicle has been researched for ${r.name} yet. The fort is listed in the survey of forts in Maharashtra and plotted here from its ${r.source === "OpenStreetMap" ? "OpenStreetMap" : "recorded"} position in ${r.district} district. Its history can be written in from the Keeper's Desk.`;
    return `  {
    slug: ${JSON.stringify(r.slug)},
    name: ${JSON.stringify(r.name)},
    district: ${JSON.stringify(r.district)},
    region: "Maharashtra",
    category: ${JSON.stringify(r.category)},
    theme: ${JSON.stringify(r.theme)},
    lat: ${r.lat},
    lng: ${r.lng},
    elevation: ${r.elevation || 0},
    visited: false,
    wishlisted: false,
    tagline: ${JSON.stringify(intro.replace(/\s+/g, " ").slice(0, 150))},
    intro: ${JSON.stringify(intro.slice(0, 400))},
    history: ${JSON.stringify(history.slice(0, 1200))},
    specialty: ${JSON.stringify(
      r.district === "Maharashtra" ? "Recorded fort of Maharashtra" : `Fort in ${r.district}`
    )},
    builtBy: "",
    era: "",
    timeline: [],
    people: [],
    structures: [],
    facts: [],
    landmarks: [],
    researchNote: ${JSON.stringify(
      r.extract
        ? `Opening summary condensed from the English Wikipedia article “${r.wikiTitle}” (CC BY-SA 4.0); the full chronicle can be expanded from the Keeper's Desk.`
        : r.source === "OpenStreetMap"
          ? "Position from OpenStreetMap (© OpenStreetMap contributors, ODbL); the chronicle is still to be researched."
          : "Listed in the Wikipedia “List of forts in Maharashtra”. No detailed article summary is available yet; treat this page as a stub and add a sourced chronicle."
    )},
  },`;
  });

  const file = `import type { SeedFort } from "./seed-royal";

/**
 * The statewide catalog of Maharashtra's forts: names from the Wikipedia list of
 * forts in Maharashtra, coordinates and districts from Wikidata/OpenStreetMap,
 * lead photographs from Wikimedia Commons. Curated chapters take precedence when
 * these records are merged in ./forts.ts.
 */
export const catalogForts: SeedFort[] = [
${entries.join("\n")}
];
`;
  await fs.writeFile("src/data/forts-catalog.ts", file);
  console.log("catalog now", merged.length, "forts;", added.length, "merged in this pass");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
