import fs from "node:fs/promises";
const p = JSON.parse(await fs.readFile(".tmp/geo-progress.json", "utf8"));
const names = Object.values(p).filter(x => !(x.lat && x.lng) && !x.skip?.includes("nearby")).map(x => x.name.replace(/\s*Fort\b/i, "").replace(/\s*fort\b/i, "").trim());
const values = names.map(n => `"${n}"@en`).join(" ");
const query = `
SELECT ?item ?label ?coord WHERE {
  VALUES ?label { ${values} }
  ?item rdfs:label ?label ; wdt:P625 ?coord .
  OPTIONAL { ?item wdt:P17 ?country . }
}`;
const res = await fetch("https://query.wikidata.org/sparql", {
  method: "POST",
  headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/sparql-results+json", "user-agent": "MyFortDiaries/1.0 (local project)" },
  body: "query=" + encodeURIComponent(query),
});
console.log("status", res.status);
const text = await res.text();
if (!res.ok) { console.log(text.slice(0, 300)); process.exit(1); }
const json = JSON.parse(text);
console.log("rows", json.results.bindings.length);
await fs.writeFile(".tmp/wd-unresolved.json", JSON.stringify(json, null, 2));
for (const b of json.results.bindings.slice(0, 60)) console.log(b.label.value, b.coord.value);
