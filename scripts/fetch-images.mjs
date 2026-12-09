import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";

const FORTS = [
  ["raigad", "Raigad Fort"],
  ["rajgad", "Rajgad Fort"],
  ["ratangad", "Ratangad"],
  ["pratapgad", "Pratapgad"],
  ["janjira", "Murud-Janjira"],
  ["panhala", "Panhala Fort"],
  ["shivneri", "Shivneri Fort"],
  ["lohagad", "Lohagad"],
  ["sinhagad", "Sinhagad"],
  ["torna", "Torna Fort"],
  ["purandar", "Purandar Fort"],
  ["harishchandragad", "Harishchandragad"],
  ["rajmachi", "Rajmachi"],
  ["tung", "Tung Fort"],
  ["tikona", "Tikona"],
  ["korigad", "Korigad"],
  ["visapur", "Visapur Fort"],
  ["karnala", "Karnala Fort"],
  ["vijaydurg", "Vijaydurg Fort"],
  ["sindhudurg", "Sindhudurg Fort"],
  ["kolaba", "Kolaba Fort"],
  ["vasai", "Vasai Fort"],
  ["arnala", "Arnala fort"],
  ["daulatabad", "Daulatabad Fort"],
  ["ahmednagar", "Ahmadnagar Fort"],
  ["vishalgad", "Vishalgad"],
  ["ajinkyatara", "Ajinkyatara"],
  ["naldurg", "Naldurg Fort"],
  ["ramsej", "Ramsej"],
  ["kalsubai", "Kalsubai"],
  ["salher", "Salher"],
  ["dhodap", "Dhodap"],
  ["alang", "Alang Fort"],
];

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

async function main() {
  const outDir = path.join(process.cwd(), "public", "forts");
  await mkdir(outDir, { recursive: true });
  let existing = {};
  try {
    existing = JSON.parse(await readFile("data/images.json", "utf8"));
  } catch {}

  const result = { ...existing };

  for (const [slug, title] of FORTS) {
    if (result[slug]?.hero) {
      console.log("skip", slug);
      continue;
    }
    try {
      const page = await api(
        `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=name|original&pithumbsize=1600&redirects=1&titles=${encodeURIComponent(title)}`
      );
      const pages = page.query?.pages ?? {};
      const pg = Object.values(pages)[0];
      const file = pg?.pageimage;
      if (!file) {
        console.log("NO IMAGE", slug, title);
        continue;
      }
      const commons = await api(
        `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1800&titles=${encodeURIComponent("File:" + file)}`
      );
      const info = Object.values(commons.query.pages)[0]?.imageinfo?.[0];
      const meta = info?.extmetadata ?? {};
      const artist = (meta.Artist?.value ?? "").replace(/<[^>]+>/g, "").trim();
      const license = (meta.LicenseShortName?.value ?? "").replace(/<[^>]+>/g, "").trim();
      const descUrl = meta.ImageDescription?.value
        ? meta.ImageDescription.value.replace(/<[^>]+>/g, "").trim().slice(0, 300)
        : "";
      const url = info?.thumburl || info?.url;
      const ext = (url.split(".").pop() || "jpg").split("?")[0].slice(0, 4);
      const local = `${slug}.${ext === "png" ? "png" : "jpg"}`;
      const buf = Buffer.from(await (await fetch(url, { headers: { "user-agent": UA } })).arrayBuffer());
      await writeFile(path.join(outDir, local), buf);
      result[slug] = {
        hero: `/forts/${local}`,
        title,
        source: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`,
        file,
        artist: artist.split("\n")[0].slice(0, 120),
        license,
        description: descUrl,
      };
      console.log("ok", slug, local, license, artist.slice(0, 40));
    } catch (err) {
      console.log("FAIL", slug, String(err).slice(0, 120));
    }
    await sleep(2500);
  }

  await writeFile("data/images.json", JSON.stringify(result, null, 2));
}

main();
