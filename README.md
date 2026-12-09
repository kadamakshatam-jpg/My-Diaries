# MY FORT DIARIES

A personal digital museum of the forts of Maharashtra — an antique map, researched
chronicles, satellite virtual tours, and the keeper's own memory chapters.

Built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS 4**, **Leaflet** and
**Esri World Imagery** for the tour. No mapping API key is required.

---

## Running it

```bash
npm install
cp .env.example .env.local   # then edit the two secrets
npm run dev                  # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

---

## The Keeper's Desk (admin)

Visit **`/admin`**. Only the keeper can sign in; visitors see a read-only diary.

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | The keeper's password. **Set this before going online.** |
| `AUTH_SECRET` | Signs the 12-hour session cookie. Use a long random string. |

While `ADMIN_PASSWORD` is unset the desk falls back to the built-in default in
`src/lib/auth.ts`, and the login screen and dashboard show a warning until you override it
in the environment. Set `ADMIN_PASSWORD` on the host (Vercel → Settings → Environment
Variables) to keep the password out of the public repository.

From the desk you can:

- **Add a fort** — name, district, category, page theme (royal / trekking / coastal),
  coordinates, elevation. Its marker appears on the royal map immediately, it gets its own
  page, gallery, memory chapter and tour.
- **Mark forts visited / wishlisted**, and set the visit date.
- **Write the memory chapter** — date, companions, the day, what made it special, the
  favourite spot, the funny incident, the unforgettable thing, the hard part, a rating,
  and a recorded voice note.
- **Upload the hero photograph, gallery photographs and videos** (up to 40 MB each).
- **Set the tour stops** — name, coordinates, a guided-tour description, the historical
  account, associated people and a photograph.
- **Publish or keep a chapter as a draft** — drafts are invisible to visitors.
- **Add a fort of your own** if one is missing from the statewide catalog.

Every field on a public page comes from this database, so nothing needs editing in code.

### Sessions and access

- The session cookie is `httpOnly`, signed with `AUTH_SECRET`, and expires after 12 hours.
- Every write route (`POST`/`PATCH`/`DELETE`) re-checks the session server-side and returns
  `401` otherwise. Visitors cannot modify memories, media or forts.
- `/admin/**` is redirected to the sign-in screen by the middleware in `src/proxy.ts`.

---

## Data and persistence

The diary is a server-side JSON document plus an upload folder, not browser storage. Where it
lives depends on the host:

**On your own machine (no extra setup)**

```
.data/museum.json     the whole diary (forts, memories, tour stops, settings)
.data/uploads/        photographs, videos and audio notes
```

Both are git-ignored. **Back them up by copying `.data/`** — that is the complete museum,
including every memory and upload.

**On a read-only host such as Vercel (hosted storage)**

A serverless filesystem cannot keep uploads, so the diary and every print go to object storage
instead. The preferred store is the project's own **Vercel Blob** store, which needs a single
variable, `BLOB_READ_WRITE_TOKEN`; `vercel storage create <name> --type blob` followed by
`vercel storage connect <name>` sets it on the project for you.

A free Supabase project also works, if you would rather keep storage outside Vercel — set two
environment variables instead (locally in `.env`, and in Vercel → Settings → Environment
Variables):

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Project URL, e.g. `https://abcd.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | The project's **service_role** key (server only — never expose it to the browser) |

On first use the app creates its own buckets, `diary-doc` (the JSON document) and
`diary-media` (photographs and videos), so there is no SQL to run. Uploads are served through
`/api/files/<name>`, exactly as they are locally, and there is no cap on how many prints the
keeper adds beyond the 40 MB per-file limit.

Without hosted storage and without a writable disk, the site still renders every chapter from
the seed catalogue, but the Keeper's Desk refuses to save rather than pretending to.

**Adding your own photographs**

Sign in at `/admin/login`, open any fort and a *Keeper's desk* bar appears under its cover
photograph: **Add photographs** (with a caption, the day you stood there, and a wax-seal
favourite) and **Replace cover photograph**. Photographs are shrunk in the browser before they
are sent, appear on the page immediately, and stay there — no code change is ever needed.
Removing prints, editing chapters and tour stops live in the full desk at `/admin/fort/<slug>`.

---

## What is in the app

| Route | What it is |
| --- | --- |
| `/` | Cinematic homepage and the antique interactive map of Maharashtra |
| `/forts` | The archive, with search and filters (visited, unvisited, hill, sea, land, historical, trekking) |
| `/fort/[slug]` | A fort chapter: chronicle, timeline, people, structures, trek, facts, gallery, memory chapter, virtual tour |
| `/journal` | The adventure dashboard, dated entries and the wishlist |
| `/admin` | The keeper's desk |

**The map** is hand-drawn in SVG from real coordinates: the state outline, the Sahyadri crest
with hachures, the great rivers, a compass rose, a cartouche, labels and a legend. Visited
forts carry gold medallions, unvisited ones forest-green. Markers are spread slightly when
forts sit on top of each other, with a leader line back to the true point. Hover for a
preview, click to zoom, then **Enter Fort** for the cinematic transition into that fort's own
photograph.

**The fort pages** change palette by identity: royal maroon and gold for the capitals,
forest green and mist for trekking forts, ocean blue for coastal forts.

**The keeper's scrapbook** on every fort page is the album for your own prints: each upload is
mounted on a deckled paper mat, taped at the corners, captioned and dated in the diary hand,
and sealed in wax if you mark it a favourite. Clicking a print opens a two-page spread with the
photograph facing the writing; the page can be shuffled for a new arrangement. Archive
photographs stay in the album above — the scrapbook only ever shows what you carried home.

**Page entries** are animated throughout: the first page of a session opens behind a wax seal
while two dark doors part, later navigations get a quick sweep of the same doors, and the page
itself rises into place. All of it is skipped when the visitor prefers reduced motion.

**The virtual tour** offers three modes for every fort:

1. **Free Explore** — real Esri satellite or topographic tiles, zoom and pan, terrain,
   plus a link to Google Earth for true 3D tilt.
2. **Guided Tour** — a numbered route through the fort's stops, with a photograph and
   explanation for each, and previous/next controls.
3. **Historical Time Journey** — click a marked place to open a parchment page with its
   account, associated people and era, and optional audio narration (browser speech, or an
   uploaded recording).

Coverage is honest: the tour never claims 3D imagery. Where the provider has only satellite
and shaded relief, that is what you see, attributed on the map.

---

## The statewide catalog

Every fort in Maharashtra that the public record locates is on the map — **240 forts across
32 districts**, not just the curated ones:

- the curated chapters (Raigad, Rajgad, Pratapgad, Panhala, Ratangad, Janjira and the rest)
  carry hand-written, sourced chronicles;
- the rest come from the **Wikipedia list of forts in Maharashtra** (265 listed entries,
  de-duplicated), with coordinates and district resolved through **Wikidata** and
  **OpenStreetMap**, and an opening summary condensed from the English Wikipedia article
  (CC BY-SA 4.0, credited in the page's “Note on the record”);
- 133 forts have a real photograph from Wikimedia Commons; the other 107 show the labelled
  “photograph pending” plate rather than a borrowed or invented image.
- 19 names in the source list could not be located reliably in any published dataset, so they
  are deliberately **not** plotted rather than dropped on the map at a guessed position. They
  can be added from the Keeper's Desk once you know where they are (Ajobagad, Bhawangad,
  Bhivgad, Dhunda, Dubergad, Durgabhandar, Javlya, Kalanandigad, Manjarsubha, Mankigad,
  Narsimhagad, Padmdurang, Pemgiri/Shahagad, Pimpaldoh, Ratandurg, Sakshigad, Sarjekot,
  Virathan, and Terekhol — the last is in Goa, not Maharashtra).

To regenerate the catalog:

```bash
node scripts/build-catalog.mjs     # full rebuild: list → Wikidata → photos → seed
node scripts/finalize-catalog.mjs  # merge already-located forts, no duplicate entries
```

`build-catalog.mjs` reads the saved list (`.tmp/forts-list.json`), queries Wikidata once, paces
its Wikipedia calls, downloads lead images into `public/forts/`, and rewrites
`src/data/forts-catalog.ts` and `data/images.json`. `finalize-catalog.mjs` folds in the forts
located in `.tmp/geo-progress.json`, fixes up the seed text, and refuses to append the same
fort twice. Curated chapters always win when names overlap. If the diary database has already
been created, delete `.data/museum.json` (or add the new entries by hand) so the catalog is
spliced in on the next start.

## Photographs and history

- Fort photographs were gathered from **Wikimedia Commons** with their licence and artist
  recorded in `data/images.json` and `data/gallery.json`; each one is credited in the app.
  Replace them with your own photographs from the desk at any time.
- Forts without an available photograph show a labelled placeholder rather than a fake image.
- Historical text aims at the conventional scholarly chronology. Local traditions and
  legends (for example the execution cliff at Raigad's Takmak Tok) are explicitly marked as
  tradition, and each chapter can carry a "Note on the record".
- Coordinates come from published coordinates for each fort (`data/coords.json`).

## Project layout

```
src/app/            routes (home, forts, fort/[slug], journal, admin, api)
src/components/      map, tour, gallery, admin editor, shared UI
src/data/            researched fort seeds, map geography, generated image metadata
src/lib/             store (the diary database), auth, projection helpers, types
data/                image/coordinate source data and the Maharashtra outline
scripts/             the Wikimedia/coordinate fetch scripts used to build the data
```
