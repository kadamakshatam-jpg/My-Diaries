export const MAP_BOUNDS = { west: 72.35, east: 81.1, north: 22.25, south: 15.35 };

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 840;

const PX_PER_LNG = MAP_WIDTH / (MAP_BOUNDS.east - MAP_BOUNDS.west);

export function project(lng: number, lat: number) {
  // Equirectangular with a latitude correction for ~19°N, so the antique map
  // keeps real relative distances while staying a hand-drawn sheet.
  const x = (lng - MAP_BOUNDS.west) * PX_PER_LNG;
  const y = (MAP_BOUNDS.north - lat) * PX_PER_LNG * 1.06;
  return { x, y };
}

export function projectRing(ring: number[][]) {
  return ring.map(([lng, lat]) => project(lng, lat));
}

export function ringToPath(ring: number[][]) {
  const pts = projectRing(ring);
  if (!pts.length) return "";
  return (
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + " Z"
  );
}

export function lineToPath(line: number[][]) {
  const pts = line.map(([lng, lat]) => project(lng, lat));
  if (!pts.length) return "";
  return pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
}

/** Catmull-Rom → cubic bezier, so rivers and ridges meander like drawn lines. */
export function smoothLineToPath(line: number[][], tension = 0.5) {
  const pts = line.map(([lng, lat]) => project(lng, lat));
  if (pts.length < 3) return lineToPath(line);
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + ((p2.x - p0.x) / 6) * tension * 2;
    const c1y = p1.y + ((p2.y - p0.y) / 6) * tension * 2;
    const c2x = p2.x - ((p3.x - p1.x) / 6) * tension * 2;
    const c2y = p2.y - ((p3.y - p1.y) / 6) * tension * 2;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
