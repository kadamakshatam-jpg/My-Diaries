/**
 * The first catalog pass leaned on batched Wikipedia coordinate lookups, and a
 * rate-limit burst lost ~70 forts (Harihar, Suvarnadurg, Khanderi, Underi,
 * Narnala, Revdanda, Anjaneri…). This pass resolves those names one at a time
 * through OpenStreetMap's Nominatim, finds a freely licensed lead photograph on
 * Wikimedia Commons, and appends the forts to the catalog.
 *
 * It is resumable: each fort is cached in .tmp/wd-progress.json as it resolves,
 * so a throttle only means "run it again", never "start over".
 *
 * Run: node scripts/enrich-missing.mjs
 */
import fs from "node:fs/promises";
import path from "node:path";

const UA = "MyFortDiaries/1.0 (personal heritage archive; local project)";
const BBOX = { west: 72.4, east: 81.3, north: 22.45, south: 15.6 };
const PROGRESS = ".tmp/geo-progress.json";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function json(url, tries = 4) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
      const text = await res.text();
      if (/too many requests|rate limit/i.test(text)) throw new Error("rate limited");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return JSON.parse(text);
    } catch (e) {
      last = e;
      await sleep(1500 * (i + 1) * (i + 1));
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

function cleanName(raw) {
  return raw
    .replace(/''+/g, "")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------ names to add ------------------------------ */

async function namesFromList() {
  const page = await json(
    "https://en.wikipedia.org/w/api.php?action=parse&page=List_of_forts_in_Maharashtra&prop=wikitext&format=json&formatversion=2"
  );
  const t = page.parse.wikitext;
  const entries = [];

  const table = t.slice(0, t.lastIndexOf("|}") + 2);
  for (const row of table.split(/\n\|-\n/).slice(1)) {
    const cells = row
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.startsWith("|"))
      .map((l) => l.replace(/^\|/, "").trim())
      .filter((c) => c && c !== "50px" && !/^\[\[(File|Image):/i.test(c));
    if (!cells.length) continue;
    const cell = cells[cells.length - 1];
    const link = cell.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
    const name = cleanName(link ? link[2] || link[1] : cell);
    if (name) entries.push(name);
  }

  const bullets = t
    .slice(t.lastIndexOf("|}") + 2)
    .split("\n")
    .filter((l) => /^\*/.test(l.trim()) && !/\[https?:/.test(l));
  for (const line of bullets) {
    const body = line.replace(/^\*+/, "").trim();
    if (!body || /^\[\[List of forts/i.test(body)) continue;
    const first = body.split(",")[0].trim();
    const link = first.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
    const raw = link ? link[2] || link[1] : first;
    const name = cleanName(raw)
      .replace(/\s*\([^)]*\)\s*$/, "")
      .trim();
    if (name && name.length >= 3) entries.push(name);
  }
  return entries;
}

/* -------------------------------- geocoding -------------------------------- */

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

/* ------------------------------- commons photo ------------------------------ */

async function findPhoto(name, district) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=6&gsrsearch=" +
    encodeURIComponent(`filetype:bitmap ${name} fort ${district === "Maharashtra" ? "" : district}`.trim()) +
    "&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1400";
  try {
    const data = await json(url);
    const pages = (data.query?.pages ?? []).filter((p) => p.imageinfo?.[0]);
    if (!pages.length) return null;
    const wanted = norm(name).replace(/^bhairavgad$/, "");
    const score = (p) => {
      const title = norm(p.title.replace(/^File:/, ""));
      let s = 0;
      if (wanted && title.includes(wanted)) s += 10;
      if (/map/i.test(p.title)) s -= 8;
      if (/logo|icon|symbol/i.test(p.title)) s -= 8;
      if (/\.(jpe?g|png)$/i.test(p.title)) s += 1;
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
  } catch (e) {
    console.log("photo search failed", name, String(e).slice(0, 40));
    return null;
  }
}

/* ---------------------------------- main ---------------------------------- */

async function main() {
  await fs.mkdir(".tmp", { recursive: true });
  const catalog = JSON.parse(await fs.readFile(".tmp/catalog.json", "utf8"));
  const images = JSON.parse(await fs.readFile("data/images.json", "utf8"));

  let progress = {};
  try {
    progress = JSON.parse(await fs.readFile(PROGRESS, "utf8"));
  } catch {
    /* first run */
  }

  const existingNames = new Set(catalog.map((r) => norm(r.name)));
  for (const src of ["seed-royal.ts", "seed-trek.ts", "seed-sea.ts", "forts-catalog.ts"]) {
    const text = await fs.readFile(path.join("src/data", src), "utf8");
    for (const m of text.matchAll(/^\s*name:\s*"([^"]+)"/gm)) existingNames.add(norm(m[1]));
  }
  const existingPoints = catalog.map((r) => ({ lat: r.lat, lng: r.lng }));

  const names = await namesFromList();
  const todo = [];
  const seen = new Set();
  for (const name of names) {
    const key = norm(name);
    if (!key || seen.has(key) || existingNames.has(key)) continue;
    seen.add(key);
    if (!progress[key]) todo.push({ name, key });
  }
  console.log("names still to resolve:", todo.length);

  for (const { name, key } of todo) {
    try {
      const hit = await locate(name);
      if (hit) {
        const clash = existingPoints.some((p) => distanceKm(p, hit) < 0.4);
        if (clash) {
          progress[key] = { name, skip: "already plotted nearby" };
          console.log("skip (same ground as a plotted fort)", name);
        } else {
          existingPoints.push(hit);
          progress[key] = { name, ...hit };
          console.log("located", name, hit.lat, hit.lng, hit.district);
        }
      } else {
        progress[key] = { name, skip: "no match" };
        console.log("no match", name);
      }
    } catch (e) {
      console.log("gave up on", name, String(e).slice(0, 50));
      await fs.writeFile(PROGRESS, JSON.stringify(progress, null, 2));
      throw e;
    }
    await fs.writeFile(PROGRESS, JSON.stringify(progress, null, 2));
    await sleep(1200);
  }

  const usable = Object.values(progress).filter((p) => p.lat && p.lng);
  console.log("forts with coordinates:", usable.length);

  const usedSlugs = new Set();
  const records = [];

  for (const p of usable) {
    let slug = slugify(p.name);
    if (!slug || usedSlugs.has(slug)) continue;
    usedSlugs.add(slug);

    const isSea =
      /janjira|sindhudurg|vijaydurg|arnala|vasai|kolaba|suvarnadurg|khanderi|underi|ghodbunder|bankot|jaigad|gopalgad|anjanvel|devgad|yashwantgad|harnai|murud|worli|kasa|satpati|revas|ambol|sarjekot|tadvi|padmadurg/i.test(
        p.name
      );
    const isHill =
      /gad|durg|garh|giri|fort|hill|machi/i.test(p.name) || /hill/i.test(p.district ?? "");
    const category = isSea ? "sea" : isHill ? "hill" : "land";

    records.push({
      slug,
      name: p.name,
      district: p.district || "Maharashtra",
      category,
      theme: isSea ? "sea" : category === "hill" ? "trek" : "royal",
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
    });
  }

  /* ------------------------------ lead images ------------------------------ */

  await fs.mkdir("public/forts", { recursive: true });
  let downloaded = 0;

  for (const r of records) {
    try {
      await fs.access(path.join("public/forts", `${r.slug}.jpg`));
      const existing = images[r.slug];
      if (existing) continue;
    } catch {
      /* needs a photo */
    }
    if (progress[norm(r.name)]?.photo === null) continue;

    const photo = await findPhoto(r.name, r.district);
    progress[norm(r.name)] = { ...progress[norm(r.name)], photo: photo ? photo.file : null };
    await sleep(1200);
    if (!photo?.thumb) continue;

    try {
      const res = await fetch(photo.thumb, { headers: { "user-agent": UA } });
      if (!res.ok) throw new Error(String(res.status));
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 4000) throw new Error("too small");
      await fs.writeFile(path.join("public/forts", `${r.slug}.jpg`), buf);
      images[r.slug] = {
        hero: `/forts/${r.slug}.jpg`,
        title: r.name,
        source:
          photo.descriptionUrl ||
          `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(photo.file)}`,
        artist: photo.artist,
        license: photo.license,
      };
      downloaded++;
      await fs.writeFile("data/images.json", JSON.stringify(images, null, 2));
    } catch (err) {
      console.log("image failed", r.slug, String(err).slice(0, 40));
    }
    await sleep(300);
  }
  console.log("images downloaded:", downloaded);

  await fs.writeFile(PROGRESS, JSON.stringify(progress, null, 2));
  await fs.writeFile(".tmp/missing.json", JSON.stringify(records, null, 2));
  await fs.writeFile("data/images.json", JSON.stringify(images, null, 2));

  /* --------------------------- append to catalog --------------------------- */

  const entries = records.map((r) => {
    const intro = `${r.name} is a fort in ${r.district}, Maharashtra, recorded in the statewide survey of the state's forts.`;
    return `  {
    slug: ${JSON.stringify(r.slug)},
    name: ${JSON.stringify(r.name)},
    district: ${JSON.stringify(r.district)},
    region: "Maharashtra",
    category: ${JSON.stringify(r.category)},
    theme: ${JSON.stringify(r.theme)},
    lat: ${r.lat},
    lng: ${r.lng},
    elevation: ${r.elevation},
    visited: false,
    wishlisted: false,
    tagline: ${JSON.stringify(intro.slice(0, 150))},
    intro: ${JSON.stringify(intro)},
    history: ${JSON.stringify(
      `No detailed chronicle has been researched for ${r.name} yet. The fort is listed in the survey of forts in Maharashtra and plotted here from its OpenStreetMap position in ${r.district} district. Its history can be written in from the Keeper's Desk.`
    )},
    specialty: ${JSON.stringify(`Fort in ${r.district}`)},
    builtBy: "",
    era: "",
    timeline: [],
    people: [],
    structures: [],
    facts: [],
    landmarks: [],
    researchNote:
      "Position from OpenStreetMap (© OpenStreetMap contributors, ODbL); the chronicle is still to be researched.",
  },`;
  });

  const catalogPath = "src/data/forts-catalog.ts";
  let ts = await fs.readFile(catalogPath, "utf8");
  const marker = "\n];\n";
  const at = ts.lastIndexOf(marker);
  if (at === -1) throw new Error("catalog file shape changed");
  ts = `${ts.slice(0, at)}\n${entries.join("\n")}${ts.slice(at)}`;
  await fs.writeFile(catalogPath, ts);

  console.log("appended", records.length, "forts to the catalog");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
