import { writeFile } from "node:fs/promises";

const TITLES = [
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
  ["ahmednagar", "Ahmednagar Fort"],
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

const out = {};
for (const [slug, title] of TITLES) {
  const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=coordinates&redirects=1&titles=${encodeURIComponent(
    title
  )}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { "user-agent": UA } });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)));
      continue;
    }
    const data = await res.json();
    const page = Object.values(data.query?.pages ?? {})[0];
    const c = page?.coordinates?.[0];
    out[slug] = c ? { lat: c.lat, lon: c.lon, title: page.title } : null;
    console.log(slug, c ? `${c.lat}, ${c.lon}` : "NO COORDS");
    break;
  }
  await new Promise((r) => setTimeout(r, 700));
}

await writeFile("data/coords.json", JSON.stringify(out, null, 2));
console.log("done");
