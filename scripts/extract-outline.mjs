import { readFile, writeFile } from "node:fs/promises";

const geo = JSON.parse(await readFile(".tmp/states.geojson", "utf8"));
const feature = geo.features.find(
  (f) => JSON.stringify(f.properties).toLowerCase().includes("maharashtra")
);
if (!feature) throw new Error("no maharashtra feature");
console.log("props", feature.properties);
console.log("geom", feature.geometry.type);

function simplify(points, tol) {
  // Douglas-Peucker
  if (points.length < 4) return points;
  const sqTol = tol * tol;
  const sqSegDist = (p, a, b) => {
    let x = a[0], y = a[1];
    let dx = b[0] - x, dy = b[1] - y;
    if (dx !== 0 || dy !== 0) {
      const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
      if (t > 1) { x = b[0]; y = b[1]; }
      else if (t > 0) { x += dx * t; y += dy * t; }
    }
    dx = p[0] - x; dy = p[1] - y;
    return dx * dx + dy * dy;
  };
  const out = [points[0]];
  let first = 0, last = points.length - 1;
  // iterative stack version
  const stack = [[first, last]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let maxD = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = sqSegDist(points[i], points[a], points[b]);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > sqTol) {
      out.push(points[idx]);
      stack.push([a, idx], [idx, b]);
    }
  }
  out.push(points[last]);
  // sort by original order
  const order = new Map(points.map((p, i) => [p, i]));
  out.sort((x, y) => order.get(x) - order.get(y));
  return out;
}

const rings = [];
const collect = (coords) => {
  for (const poly of coords) {
    const ring = poly[0];
    if (ring.length > 40) rings.push(simplify(ring, 0.012));
  }
};
if (feature.geometry.type === "MultiPolygon") collect(feature.geometry.coordinates);
else rings.push(simplify(feature.geometry.coordinates[0], 0.012));

const trimmed = rings
  .sort((a, b) => b.length - a.length)
  .slice(0, 8)
  .map((r) => r.map(([lng, lat]) => [Math.round(lng * 1e4) / 1e4, Math.round(lat * 1e4) / 1e4]));

console.log("rings", trimmed.map((r) => r.length));

await writeFile("data/maharashtra.json", JSON.stringify({ rings: trimmed }));
