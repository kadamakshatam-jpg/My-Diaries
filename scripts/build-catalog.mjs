/**
 * Builds the statewide fort catalog for Maharashtra.
 *
 * Sources:
 *  - the saved Wikipedia "List of forts in Maharashtra" wikitext (.tmp/forts-list.json)
 *  - one Wikidata SPARQL call for coordinates, district, elevation and lead image
 *  - a handful of paced Wikipedia calls for lead-image credits and intro summaries
 *
 * Outputs:
 *  .tmp/catalog.json, src/data/forts-catalog.ts, data/images.json, public/forts/*.jpg
 */
import { promises as fs } from "node:fs";
import path from "node:path";

const UA = "MyFortDiaries/1.0 (personal heritage project; educational)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------- the list ------------------------------- */

async function readList() {
  let json;
  try {
    json = JSON.parse(await fs.readFile(".tmp/forts-list.json", "utf8"));
  } catch {
    const res = await fetch(
      "https://en.wikipedia.org/w/api.php?action=parse&page=List_of_forts_in_Maharashtra&prop=wikitext&format=json&formatversion=2",
      { headers: { "user-agent": UA } }
    );
    json = await res.json();
    await fs.mkdir(".tmp", { recursive: true });
    await fs.writeFile(".tmp/forts-list.json", JSON.stringify(json));
  }
  return json.parse.wikitext;
}

function cleanName(raw) {
  return raw
    .replace(/<ref[^>]*>.*?<\/ref>/g, "")
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/'{2,}/g, "")
    .replace(/\s*\([^)]*district[^)]*\)/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseList(t) {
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
    if (name) entries.push({ name, title: link ? link[1] : null });
  }

  const bullets = t
    .slice(t.lastIndexOf("|}") + 2)
    .split("\n")
    .filter((l) => /^\*/.test(l.trim()) && !/\[https?:/.test(l));

  for (const line of bullets) {
    const body = line.replace(/^\*+/, "").trim();
    if (!body || /^\[\[List of forts/i.test(body)) continue;
    const firstPart = body.split(",")[0].trim();
    if (!firstPart) continue;
    const link = firstPart.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
    const raw = link ? link[2] || link[1] : firstPart;
    const name = cleanName(raw)
      .replace(/^\[\[|\]\]$/g, "")
      .replace(/\s*\([^)]*\)\s*$/, "")
      .trim();
    if (name && name.length >= 3) entries.push({ name, title: link ? link[1] : null });
  }

  return entries;
}

const norm = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\(.*?\)/g, "")
    .replace(/\bfort(ress)?\b/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();

function slugify(s) {
  return norm(s).replace(/\s+/g, "-").slice(0, 60) || `fort-${Date.now()}`;
}

/* ------------------------------- Wikidata ------------------------------- */

async function sparql(names) {
  const values = names.map((n) => `"${n.replace(/"/g, '\\"')}"@en`).join(" ");
  const query = `
SELECT ?item ?label ?coord ?districtLabel ?elev ?image ?article WHERE {
  VALUES ?label { ${values} }
  ?item rdfs:label ?label .
  ?item wdt:P625 ?coord .
  OPTIONAL { ?item wdt:P131 ?district . }
  OPTIONAL { ?item wdt:P2044 ?elev . }
  OPTIONAL { ?item wdt:P18 ?image . }
  OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
  const res = await fetch("https://query.wikidata.org/sparql", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/sparql-results+json",
      "user-agent": UA,
    },
    body: "query=" + encodeURIComponent(query),
  });
  if (!res.ok) throw new Error(`SPARQL ${res.status}`);
  const json = await res.json();
  return json.results.bindings.map((b) => {
    const m = b.coord.value.match(/Point\(([-\d.]+) ([-\d.]+)\)/);
    return {
      qid: b.item.value.split("/").pop(),
      label: b.label.value,
      lat: m ? Number(m[2]) : null,
      lng: m ? Number(m[1]) : null,
      district: (b.districtLabel?.value ?? "").replace(/\s*district$/i, ""),
      elevation: b.elev ? Math.round(Number(b.elev.value)) : 0,
      image: b.image?.value ?? "",
      article: decodeURIComponent(b.article?.value.split("/wiki/")[1] ?? "").replace(/_/g, " "),
    };
  });
}

/* -------------------------------- Wikipedia -------------------------------- */

async function wiki(params) {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.searchParams.set("format", "json");
  url.searchParams.set("formatversion", "2");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { "user-agent": UA } });
    if (res.ok) return res.json();
    if (res.status === 429) {
      const wait = Number(res.headers.get("retry-after") ?? 5) * 1000;
      console.log("429 — waiting", wait);
      await sleep(wait + 1000);
      continue;
    }
    await sleep(2000 * (attempt + 1));
  }
  throw new Error(`wiki failed ${url}`);
}

async function chunk(arr, size, fn) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(...(await fn(arr.slice(i, i + size))));
    await sleep(1300);
  }
  return out;
}

async function summaries(titles) {
  const map = new Map();
  await chunk(titles, 20, async (batch) => {
    const json = await wiki({
      action: "query",
      prop: "extracts",
      exintro: 1,
      explaintext: 1,
      exchars: 1100,
      redirects: 1,
      titles: batch.join("|"),
    });
    for (const page of json.query?.pages ?? []) {
      if (!page.missing && page.extract) map.set(page.title, page.extract);
    }
    return [];
  });
  return map;
}

async function credits(titles) {
  const map = new Map();
  await chunk(titles, 20, async (batch) => {
    const json = await wiki({
      action: "query",
      prop: "pageimages",
      piprop: "name",
      redirects: 1,
      titles: batch.join("|"),
    });
    const files = (json.query?.pages ?? [])
      .filter((p) => p.pageimage)
      .map((p) => ({ title: p.title, file: p.pageimage }));
    if (!files.length) return [];

    const info = await wiki({
      action: "query",
      prop: "imageinfo",
      iiprop: "extmetadata",
      iiurlwidth: 1400,
      titles: files.map((f) => `File:${f.file}`).join("|"),
    });
    const byFile = new Map();
    for (const page of info.query?.pages ?? []) {
      const meta = page.imageinfo?.[0]?.extmetadata ?? {};
      byFile.set(page.title, {
        url: page.imageinfo?.[0]?.thumburl ?? "",
        artist: (meta.Artist?.value ?? "").replace(/<[^>]+>/g, "").trim().slice(0, 90),
        license: (meta.LicenseShortName?.value ?? "").replace(/<[^>]+>/g, "").trim(),
      });
      await sleep(300);
    }
    for (const f of files) {
      map.set(f.title, byFile.get(`File:${f.file}`) ?? null);
    }
    return [];
  });
  return map;
}

/* -------------------------------- helpers -------------------------------- */

const SEA_HINTS =
  /janjira|sindhudurg|vijaydurg|arnala|vasai|kolaba|suvarnadurg|khanderi|underi|ghodbunder|bankot|jaigad|gopalgad|anjanvel|devgad|yashwantgad|harnai|murud|worli|kasa|satpati|revas|bombay castle|castella|fort george|elephanta/i;

function firstSentence(text, max = 170) {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const cut = clean.match(/^.{30,}?[.!?](\s|$)/);
  const sentence = (cut ? cut[0] : clean).trim();
  return sentence.length > max ? `${sentence.slice(0, max - 1).trimEnd()}…` : sentence;
}

function trimText(text, max) {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/* --------------------------------- main --------------------------------- */

async function main() {
  await fs.mkdir(".tmp", { recursive: true });
  const wikitext = await readList();
  const parsed = parseList(wikitext);

  const curated = new Set();
  for (const file of ["seed-royal.ts", "seed-trek.ts", "seed-sea.ts"]) {
    const src = await fs.readFile(path.join("src/data", file), "utf8");
    for (const m of src.matchAll(/^\s*name:\s*"([^"]+)"/gm)) curated.add(norm(m[1]));
  }

  // unique, de-duplicated list of names to look up
  const seen = new Set();
  const wanted = [];
  for (const e of parsed) {
    const key = norm(e.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    wanted.push({ ...e, key });
  }
  console.log("wanted", wanted.length);

  // Wikidata in two halves so the query stays quick
  const wdRows = [];
  for (const half of [wanted.slice(0, Math.ceil(wanted.length / 2)), wanted.slice(Math.ceil(wanted.length / 2))]) {
    wdRows.push(...(await sparql(half.map((w) => w.name.replace(/\s*\(.*?\)\s*$/, "")))));
    await sleep(1200);
  }
  console.log("wikidata rows", wdRows.length);

  const inState = (r) => r.lat !== null && r.lat > 15.3 && r.lat < 22.3 && r.lng > 72.3 && r.lng < 81.2;
  const byLabel = new Map();
  for (const row of wdRows) {
    if (!inState(row)) continue;
    const key = norm(row.label);
    if (!key) continue;
    const existing = byLabel.get(key);
    // prefer an entry that links to an English article
    if (!existing || (!existing.article && row.article)) byLabel.set(key, row);
  }

  const matched = [];
  const unmatched = [];
  for (const w of wanted) {
    const row = byLabel.get(w.key);
    if (row) matched.push({ entry: w, row });
    else unmatched.push(w);
  }
  console.log("matched", matched.length, "unmatched", unmatched.length);

  // second pass: Wikipedia coordinates for the unmatched ones that have articles
  const remaining = unmatched.filter((u) => u.title);
  const coordPages = new Map();
  const titles = [...new Set(remaining.map((u) => u.title))];
  await chunk(titles, 25, async (batch) => {
    const json = await wiki({
      action: "query",
      prop: "coordinates|pageimages",
      piprop: "thumbnail|name",
      pithumbsize: 1400,
      redirects: 1,
      titles: batch.join("|"),
    });
    for (const page of json.query?.pages ?? []) {
      if (!page.missing) coordPages.set(page.title, page);
    }
    return [];
  });

  for (const u of remaining) {
    const page = coordPages.get(u.title);
    const c = page?.coordinates?.[0];
    if (!c) continue;
    if (!(c.lat > 15.3 && c.lat < 22.3 && c.lon > 72.3 && c.lon < 81.2)) continue;
    matched.push({
      entry: u,
      row: {
        qid: "",
        label: page.title,
        lat: c.lat,
        lng: c.lon,
        district: "",
        elevation: 0,
        image: "",
        article: page.title,
      },
    });
  }
  console.log("after wiki coords", matched.length);

  // de-duplicate by slug, keeping the first occurrence
  const used = new Set();
  const records = [];
  for (const { entry, row } of matched) {
    let slug = slugify(entry.name);
    if (!slug) continue;
    let n = 2;
    const base = slug;
    while (used.has(slug)) slug = `${base}-${n++}`;
    used.add(slug);

    const name = entry.name.replace(/\s+/g, " ").trim();
    const isSea = SEA_HINTS.test(name) || SEA_HINTS.test(slug);
    const isHill = /gad|durg|garh|giri|fort/i.test(name) || /hill/i.test(row.district);
    const category = isSea ? "sea" : isHill ? "hill" : "land";
    records.push({
      slug,
      name,
      district: row.district || "Maharashtra",
      category,
      theme: isSea ? "sea" : category === "hill" ? "trek" : "royal",
      lat: Number(row.lat.toFixed(4)),
      lng: Number(row.lng.toFixed(4)),
      elevation: row.elevation || 0,
      qid: row.qid,
      wikiTitle: row.article || entry.title || "",
      image: row.image,
      curated: curated.has(norm(name)),
    });
  }

  // summaries for the Wikipedia-linked records
  const articleTitles = [
    ...new Set(
      records
        .filter((r) => r.wikiTitle && !r.curated)
        .map((r) => r.wikiTitle.replace(/_/g, " "))
    ),
  ];
  const extractMap = await summaries(articleTitles);
  console.log("summaries", extractMap.size);

  // lead-image credits
  const creditMap = await credits(articleTitles);
  console.log("credits", creditMap.size);

  for (const r of records) {
    const key = r.wikiTitle.replace(/_/g, " ");
    r.extract = extractMap.get(key) ?? "";
    r.credit = creditMap.get(key) ?? null;
  }

  await fs.writeFile(".tmp/catalog.json", JSON.stringify(records, null, 2));

  /* ----------------------------- hero images ----------------------------- */
  const images = JSON.parse(await fs.readFile("data/images.json", "utf8"));
  await fs.mkdir("public/forts", { recursive: true });
  let downloaded = 0;
  let skippedNoImage = 0;

  for (const r of records) {
    if (r.curated) continue;
    const dest = path.join("public/forts", `${r.slug}.jpg`);
    const localUrl = `/forts/${r.slug}.jpg`;

    let file = r.image ? decodeURIComponent(r.image.split("Special:FilePath/")[1] ?? "") : "";
    if (!file) file = r.wikiTitle ? "" : "";
    if (!file && r.wikiTitle) {
      // use the article's lead image through Commons
      const page = [...coordPages.values()].find((p) => p.title === r.wikiTitle);
      file = page?.pageimage ?? "";
    }

    try {
      await fs.access(dest);
      if (!images[r.slug]) {
        images[r.slug] = {
          hero: localUrl,
          title: r.name,
          source: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`,
          artist: r.credit?.artist || "Wikimedia Commons contributor",
          license: r.credit?.license || "see source page",
        };
      }
      continue;
    } catch {
      /* needs download */
    }

    const remote =
      r.credit?.url ||
      (file
        ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1400`
        : "");

    if (!remote) {
      skippedNoImage++;
      continue;
    }

    try {
      const res = await fetch(remote, { headers: { "user-agent": UA } });
      if (!res.ok) throw new Error(String(res.status));
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 4000) throw new Error("too small");
      await fs.writeFile(dest, buf);
      images[r.slug] = {
        hero: localUrl,
        title: r.name,
        source: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`,
        artist: r.credit?.artist || "Wikimedia Commons contributor",
        license: r.credit?.license || "see source page",
      };
      downloaded++;
      if (downloaded % 15 === 0) {
        await fs.writeFile("data/images.json", JSON.stringify(images, null, 2));
        console.log("downloaded", downloaded);
      }
      await sleep(60);
    } catch (e) {
      skippedNoImage++;
      if (skippedNoImage % 15 === 0) console.log("image issues", skippedNoImage, r.slug, String(e).slice(0, 40));
    }
  }
  await fs.writeFile("data/images.json", JSON.stringify(images, null, 2));
  console.log("downloaded", downloaded, "without usable image", skippedNoImage);

  /* --------------------------- TypeScript seed --------------------------- */
  const entries = records.map((r) => {
    const intro =
      firstSentence(r.extract, 260) ||
      `A ${r.category === "sea" ? "coastal" : "hill"} fort in ${r.district}, Maharashtra, recorded in the statewide survey of forts.`;
    const history =
      trimText(r.extract, 950) ||
      `No documented chronicle has been attached to this entry yet. The fort is recorded in the Wikipedia list of forts in Maharashtra${r.wikiTitle ? ` as “${r.wikiTitle}”` : ""}; its history can be researched and written from the Keeper's Desk.`;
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
    tagline: ${JSON.stringify(intro.replace(/^"|"$/g, "").slice(0, 150))},
    intro: ${JSON.stringify(intro)},
    history: ${JSON.stringify(history)},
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
        : `Listed in the Wikipedia “List of forts in Maharashtra”. No detailed article summary is available yet; treat this page as a stub and add a sourced chronicle.`
    )},
  },`;
  });

  const file = `import type { SeedFort } from "./seed-royal";

/**
 * The statewide catalog of Maharashtra's forts, built from the Wikipedia list of
 * forts in Maharashtra with real coordinates, Wikidata districts and lead images.
 * Curated chapters (royal, trekking, coastal) take precedence when merged.
 */
export const catalogForts: SeedFort[] = [
${entries.join("\n")}
];
`;
  await fs.writeFile("src/data/forts-catalog.ts", file);
  console.log("catalog written", records.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
