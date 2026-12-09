/**
 * Last-resort geocoding pass for the ~30 hamlet forts Nominatim missed on the
 * first sweep. Tries lighter query variants and keeps only hits inside
 * Maharashtra's bounding box whose state resolves to Maharashtra.
 *
 * Run: node .tmp/resolve-rest.mjs
 */
import fs from "node:fs/promises";

const UA = "MyFortDiaries/1.0 (personal heritage archive; local project)";
const BBOX = { west: 72.4, east: 81.3, north: 22.45, south: 15.6 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      await sleep(2500 * (i + 1));
    }
  }
  return null;
}

const progress = JSON.parse(await fs.readFile(".tmp/geo-progress.json", "utf8"));
const todo = Object.values(progress).filter(
  (p) => !(p.lat && p.lng) && !/nearby/i.test(p.skip ?? "")
);

const distanceKm = (a, b) => {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};
const points = Object.values(progress)
  .filter((p) => p.lat && p.lng)
  .map((p) => ({ lat: p.lat, lng: p.lng }));

let found = 0;
for (const item of todo) {
  const bare = item.name.replace(/\s*fort\b/i, "").replace(/\s*Fort\b/, "").trim();
  const variants = [`${bare} fort Maharashtra`, `${bare} Maharashtra`, bare];
  let hit = null;

  for (const q of variants) {
    const url =
      "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&countrycodes=in&q=" +
      encodeURIComponent(q);
    const hits = (await get(url)) ?? [];
    for (const h of hits) {
      const lat = Number(h.lat);
      const lng = Number(h.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      if (lat < BBOX.south || lat > BBOX.north || lng < BBOX.west || lng > BBOX.east) continue;
      const addr = h.address ?? {};
      if (addr.state && !/maharashtra/i.test(addr.state)) continue;
      if (!/maharashtra/i.test(h.display_name ?? "")) continue;
      hit = {
        lat: +lat.toFixed(4),
        lng: +lng.toFixed(4),
        district: (addr.state_district || addr.county || addr.city_district || "Maharashtra")
          .replace(/\s*(District|division)$/i, "")
          .trim(),
        place: h.display_name,
      };
      break;
    }
    if (hit) break;
    await sleep(1100);
  }

  if (!hit) {
    console.log("still no match", item.name);
  } else if (points.some((p) => distanceKm(p, hit) < 0.4)) {
    progress[Object.keys(progress).find((k) => progress[k].name === item.name)] = {
      ...item,
      ...hit,
      skip: "already plotted nearby",
    };
    console.log("nearby duplicate", item.name);
  } else {
    points.push(hit);
    progress[Object.keys(progress).find((k) => progress[k].name === item.name)] = { ...item, ...hit };
    found++;
    console.log("located", item.name, hit.lat, hit.lng, hit.district);
  }
  await fs.writeFile(".tmp/geo-progress.json", JSON.stringify(progress, null, 2));
  await sleep(1200);
}
console.log("newly located", found);
