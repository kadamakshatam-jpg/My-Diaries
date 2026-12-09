import { mkdir, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const UA = "MyFortDiaries/1.0 (personal heritage project)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(url, attempt = 0) {
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (res.status === 429 && attempt < 5) {
    await sleep(6000 * (attempt + 1));
    return api(url, attempt + 1);
  }
  if (!res.ok) throw new Error(res.status + " " + url);
  return res.json();
}

const FIX = [
  ["ahmednagar", "Ahmednagar Fort"],
  ["dhodap", "Dhodap Fort"],
];

const TITLES = {
  raigad: "Raigad Fort",
  rajgad: "Rajgad Fort",
  ratangad: "Ratangad",
  pratapgad: "Pratapgad",
  janjira: "Murud-Janjira",
  panhala: "Panhala Fort",
  shivneri: "Shivneri Fort",
  lohagad: "Lohagad",
  sinhagad: "Sinhagad",
  torna: "Torna Fort",
  purandar: "Purandar Fort",
  harishchandragad: "Harishchandragad",
  rajmachi: "Rajmachi",
  tung: "Tung Fort",
  tikona: "Tikona",
  korigad: "Korigad",
  visapur: "Visapur Fort",
  karnala: "Karnala Fort",
  vijaydurg: "Vijaydurg Fort",
  sindhudurg: "Sindhudurg Fort",
  kolaba: "Kolaba Fort",
  vasai: "Vasai Fort",
  arnala: "Arnala fort",
  daulatabad: "Daulatabad Fort",
  ahmednagar: "Ahmednagar Fort",
  vishalgad: "Vishalgad",
  ajinkyatara: "Ajinkyatara",
  naldurg: "Naldurg Fort",
  ramsej: "Ramsej",
  kalsubai: "Kalsubai",
  salher: "Salher",
  dhodap: "Dhodap Fort",
  alang: "Alang Fort",
};

async function main() {
  const dir = path.join(process.cwd(), "public", "forts");
  const gdir = path.join(dir, "gallery");
  await mkdir(gdir, { recursive: true });
  const images = JSON.parse(await readFile("data/images.json", "utf8"));
  let gallery = {};
  try {
    gallery = JSON.parse(await readFile("data/gallery.json", "utf8"));
  } catch {}

  // Fix missing hero images first.
  for (const [slug, title] of FIX) {
    if (images[slug]?.hero) continue;
    try {
      const page = await api(
        `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=name&pithumbsize=1600&redirects=1&titles=${encodeURIComponent(title)}`
      );
      const pg = Object.values(page.query?.pages ?? {})[0];
      if (!pg?.pageimage) {
        console.log("still no image", slug);
        await sleep(2500);
        continue;
      }
      const commons = await api(
        `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1800&titles=${encodeURIComponent("File:" + pg.pageimage)}`
      );
      const info = Object.values(commons.query.pages)[0]?.imageinfo?.[0];
      const meta = info?.extmetadata ?? {};
      const local = `${slug}.jpg`;
      const buf = Buffer.from(await (await fetch(info.thumburl, { headers: { "user-agent": UA } })).arrayBuffer());
      await writeFile(path.join(dir, local), buf);
      images[slug] = {
        hero: `/forts/${local}`,
        title,
        source: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(pg.pageimage)}`,
        file: pg.pageimage,
        artist: (meta.Artist?.value ?? "").replace(/<[^>]+>/g, "").trim().slice(0, 120),
        license: (meta.LicenseShortName?.value ?? "").replace(/<[^>]+>/g, "").trim(),
      };
      console.log("fixed", slug);
    } catch (e) {
      console.log("fix fail", slug, String(e).slice(0, 100));
    }
    await sleep(2500);
  }

  for (const [slug, title] of Object.entries(TITLES)) {
    if (gallery[slug]?.length) continue;
    try {
      const res = await api(
        `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${encodeURIComponent(title + " fort Maharashtra")}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1400`
      );
      const pages = Object.values(res.query?.pages ?? {});
      const entries = [];
      let i = 0;
      for (const p of pages) {
        const info = p.imageinfo?.[0];
        if (!info) continue;
        if (/\.(svg|pdf|ogg|webm|tif)$/i.test(p.title)) continue;
        if (images[slug] && p.title === "File:" + images[slug].file) continue;
        const meta = info.extmetadata ?? {};
        const local = `${slug}-${i + 1}.jpg`;
        try {
          const dest = path.join(gdir, local);
          if (!existsSync(dest)) {
            const buf = Buffer.from(await (await fetch(info.thumburl, { headers: { "user-agent": UA } })).arrayBuffer());
            await writeFile(dest, buf);
          }
        } catch {
          continue;
        }
        entries.push({
          src: `/forts/gallery/${local}`,
          source: `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`,
          artist: (meta.Artist?.value ?? "").replace(/<[^>]+>/g, "").trim().slice(0, 100),
          license: (meta.LicenseShortName?.value ?? "").replace(/<[^>]+>/g, "").trim(),
          title: p.title.replace(/^File:/, "").replace(/\.(jpe?g|png)$/i, "").replace(/_/g, " "),
        });
        i++;
        if (i >= 3) break;
      }
      gallery[slug] = entries;
      await writeFile("data/gallery.json", JSON.stringify(gallery, null, 2));
      console.log("gallery", slug, entries.length);
    } catch (e) {
      console.log("gallery fail", slug, String(e).slice(0, 100));
    }
    await sleep(1200);
  }

  await writeFile("data/images.json", JSON.stringify(images, null, 2));
  await writeFile("data/gallery.json", JSON.stringify(gallery, null, 2));
}

main();
