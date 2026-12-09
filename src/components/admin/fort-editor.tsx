"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Fort, FortCategory, FortTheme, Landmark, Memory } from "@/lib/types";

type Tab = "chapter" | "ground" | "memory" | "album" | "tour";

const TABS: [Tab, string][] = [
  ["chapter", "The chapter"],
  ["ground", "The ground"],
  ["memory", "Memory chapter"],
  ["album", "Album & images"],
  ["tour", "Tour stops"],
];

const CATEGORIES: [FortCategory, string][] = [
  ["historical", "Historical fort"],
  ["hill", "Hill fort"],
  ["sea", "Sea fort"],
  ["land", "Land fort"],
  ["trek", "Trekking fort / peak"],
];

const THEMES: [FortTheme, string][] = [
  ["royal", "Royal — maroon & gold"],
  ["trek", "Trekking — forest green"],
  ["sea", "Coastal — ocean blue"],
];

function linesToArray(text: string) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

function splitRows(text: string, columns: number) {
  return linesToArray(text).map((line) => {
    const parts = line.split("|").map((p) => p.trim());
    while (parts.length < columns) parts.push("");
    return parts.slice(0, columns);
  });
}

export default function FortEditor({ fort }: { fort?: Fort }) {
  const router = useRouter();
  const isEdit = Boolean(fort);

  const [tab, setTab] = useState<Tab>("chapter");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [hero, setHero] = useState(fort?.heroImage ?? "");
  const [gallery, setGallery] = useState(fort?.gallery ?? []);
  const [mediaCaption, setMediaCaption] = useState("");
  const [mediaDate, setMediaDate] = useState("");
  const [mediaFavourite, setMediaFavourite] = useState(false);
  const [landmarks, setLandmarks] = useState<Landmark[]>(fort?.landmarks ?? []);

  const [form, setForm] = useState({
    name: fort?.name ?? "",
    marathiName: fort?.marathiName ?? "",
    district: fort?.district ?? "",
    region: fort?.region ?? "Maharashtra",
    category: (fort?.category ?? "hill") as FortCategory,
    theme: (fort?.theme ?? "royal") as FortTheme,
    lat: String(fort?.lat ?? "19.0"),
    lng: String(fort?.lng ?? "75.0"),
    elevation: String(fort?.elevation ?? "0"),
    visited: fort?.visited ?? false,
    visitDate: fort?.visitDate ?? "",
    wishlisted: fort?.wishlisted ?? false,
    tagline: fort?.tagline ?? "",
    intro: fort?.intro ?? "",
    history: fort?.history ?? "",
    specialty: fort?.specialty ?? "",
    builtBy: fort?.builtBy ?? "",
    era: fort?.era ?? "",
    researchNote: fort?.researchNote ?? "",
    status: (fort?.status ?? "published") as "published" | "draft",
    factsText: (fort?.facts ?? []).join("\n"),
    structuresText: (fort?.structures ?? []).map((s) => `${s.name} | ${s.text}`).join("\n"),
    timelineText: (fort?.timeline ?? []).map((t) => `${t.year} | ${t.title} | ${t.text}`).join("\n"),
    peopleText: (fort?.people ?? []).map((p) => `${p.name} | ${p.role} | ${p.text}`).join("\n"),
    trek: {
      difficulty: fort?.trek?.difficulty ?? "",
      distance: fort?.trek?.distance ?? "",
      duration: fort?.trek?.duration ?? "",
      route: fort?.trek?.route ?? "",
      baseVillage: fort?.trek?.baseVillage ?? "",
      bestSeason: fort?.trek?.bestSeason ?? "",
    },
    memory: {
      visitDate: fort?.memory.visitDate ?? fort?.visitDate ?? "",
      companions: fort?.memory.companions ?? "",
      experience: fort?.memory.experience ?? "",
      special: fort?.memory.special ?? "",
      favouriteSpot: fort?.memory.favouriteSpot ?? "",
      funny: fort?.memory.funny ?? "",
      unforgettable: fort?.memory.unforgettable ?? "",
      challenges: fort?.memory.challenges ?? "",
      thoughts: fort?.memory.thoughts ?? "",
      rating: fort?.memory.rating ?? 0,
      voiceUrl: fort?.memory.voiceUrl ?? "",
    } as Memory,
  });

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function payload() {
    return {
      name: form.name.trim(),
      marathiName: form.marathiName,
      district: form.district,
      region: form.region,
      category: form.category,
      theme: form.theme,
      lat: Number(form.lat),
      lng: Number(form.lng),
      elevation: Number(form.elevation) || 0,
      visited: form.visited,
      visitDate: form.visitDate,
      wishlisted: form.wishlisted,
      tagline: form.tagline,
      intro: form.intro,
      history: form.history,
      specialty: form.specialty,
      builtBy: form.builtBy,
      era: form.era,
      researchNote: form.researchNote,
      status: form.status,
      heroImage: hero,
      facts: linesToArray(form.factsText),
      structures: splitRows(form.structuresText, 2).map(([name, text]) => ({ name, text })),
      timeline: splitRows(form.timelineText, 3).map(([year, title, text]) => ({ year, title, text })),
      people: splitRows(form.peopleText, 3).map(([name, role, text]) => ({ name, role, text })),
      trek: form.trek,
      memory: form.memory,
      landmarks,
      gallery,
    };
  }

  async function save() {
    setBusy(true);
    setError("");
    setMessage("");
    if (!form.name.trim()) {
      setError("Give the fort a name first.");
      setBusy(false);
      return;
    }
    try {
      const res = await fetch(isEdit ? `/api/forts/${fort!.slug}` : "/api/forts", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload()),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; fort?: Fort };
      if (!res.ok) throw new Error(data.error ?? "The diary could not be saved.");
      setMessage("Saved to the diary.");
      router.refresh();
      if (!isEdit && data.fort) router.push(`/admin/fort/${data.fort.slug}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The diary could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function removeFort() {
    if (!isEdit) return;
    if (!window.confirm(`Remove ${form.name} from the diary? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/forts/${fort!.slug}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Could not remove the fort.");
      }
      router.push("/admin");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove the fort.");
      setBusy(false);
    }
  }

  async function upload(
    files: FileList | null,
    purpose: "hero" | "gallery" | "voice",
    caption = "",
    date = "",
    favourite = false
  ) {
    if (!files?.length || !isEdit) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const body = new FormData();
      Array.from(files).forEach((f) => body.append("files", f));
      body.append("purpose", purpose);
      body.append("caption", caption);
      body.append("date", date);
      body.append("favourite", String(favourite));

      const res = await fetch(`/api/forts/${fort!.slug}/media`, { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        added?: { url: string; type: string }[];
        fort?: Fort;
      };
      if (!res.ok) throw new Error(data.error ?? "The upload failed.");
      const added = data.added ?? [];

      if (purpose === "hero" && added[0]) {
        setHero(added[0].url);
        await fetch(`/api/forts/${fort!.slug}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ heroImage: added[0].url, heroCredit: "Photograph uploaded by the keeper." }),
        });
      }
      if (purpose === "voice" && added[0]) {
        setForm((f) => ({ ...f, memory: { ...f.memory, voiceUrl: added[0].url } }));
        await fetch(`/api/forts/${fort!.slug}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ memory: { voiceUrl: added[0].url } }),
        });
      }
      if (purpose === "gallery" && data.fort) {
        setGallery(data.fort.gallery);
        setMediaCaption("");
        setMediaDate("");
        setMediaFavourite(false);
      }
      setMessage(purpose === "gallery" ? "Taped into the scrapbook." : "Uploaded.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function removeMedia(id: string) {
    if (!isEdit) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/forts/${fort!.slug}/media?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; fort?: Fort };
      if (!res.ok) throw new Error(data.error ?? "Could not remove the item.");
      if (data.fort) setGallery(data.fort.gallery);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove the item.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin" className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-gold/60 hover:text-gold">
            ← Back to the desk
          </Link>
          <h1 className="mt-2 font-display text-2xl tracking-[0.1em] text-parchment sm:text-3xl">
            {isEdit ? fort!.name : "A new chapter"}
          </h1>
          <p className="mt-1 font-diary text-[0.85rem] italic text-parchment/45">
            {isEdit
              ? `/${fort!.slug} · last saved ${new Date(fort!.updatedAt).toLocaleString("en-IN")}`
              : "Enter the fort's name and ground, then fill the chapter at your leisure."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isEdit && (
            <Link href={`/fort/${fort!.slug}`} className="btn btn-ghost !text-[0.55rem]">
              View the page ↗
            </Link>
          )}
          <button type="button" onClick={save} disabled={busy} className="btn !text-[0.55rem]">
            {busy ? "Saving…" : isEdit ? "Save the chapter" : "Create the chapter"}
          </button>
        </div>
      </div>

      {(message || error) && (
        <p
          role="status"
          className={`mt-4 border px-3 py-2 font-body text-[0.9rem] ${
            error
              ? "border-[#641e24]/60 bg-[#641e24]/15 text-[#e7b3ae]"
              : "border-gold/40 bg-gold/10 text-gold-light"
          }`}
        >
          {error || message}
        </p>
      )}

      <div className="mt-6 flex gap-2 overflow-x-auto border-b border-gold/20 pb-2">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`shrink-0 border px-3 py-1.5 font-display text-[0.52rem] uppercase tracking-[0.16em] transition-colors ${
              tab === id
                ? "border-gold bg-gold text-ink-deep"
                : "border-gold/25 text-parchment/60 hover:border-gold/60 hover:text-parchment"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">
          {/* ---------------- CHAPTER ---------------- */}
          {tab === "chapter" && (
            <section className="space-y-5 border border-gold/20 bg-[#1a110d] p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Fort name">
                  <input className="field field-dark" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Raigad" />
                </Field>
                <Field label="Marathi name">
                  <input className="field field-dark" value={form.marathiName} onChange={(e) => set("marathiName", e.target.value)} placeholder="रायगड" />
                </Field>
                <Field label="District">
                  <input className="field field-dark" value={form.district} onChange={(e) => set("district", e.target.value)} placeholder="Raigad" />
                </Field>
                <Field label="Region">
                  <input className="field field-dark" value={form.region} onChange={(e) => set("region", e.target.value)} placeholder="Konkan / Western Ghats" />
                </Field>
                <Field label="Category">
                  <select className="field field-dark" value={form.category} onChange={(e) => set("category", e.target.value as FortCategory)}>
                    {CATEGORIES.map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Page theme">
                  <select className="field field-dark" value={form.theme} onChange={(e) => set("theme", e.target.value as FortTheme)}>
                    {THEMES.map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field label="Tagline (one line under the name)">
                <input className="field field-dark" value={form.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="The throne of Swarajya" />
              </Field>

              <Field label="Opening introduction">
                <textarea rows={4} className="field field-dark" value={form.intro} onChange={(e) => set("intro", e.target.value)} />
              </Field>

              <Field label="Historical background">
                <textarea rows={8} className="field field-dark" value={form.history} onChange={(e) => set("history", e.target.value)} />
              </Field>

              <Field label="Speciality (shown as a pull quote)">
                <input className="field field-dark" value={form.specialty} onChange={(e) => set("specialty", e.target.value)} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Built / held by">
                  <input className="field field-dark" value={form.builtBy} onChange={(e) => set("builtBy", e.target.value)} />
                </Field>
                <Field label="Era">
                  <input className="field field-dark" value={form.era} onChange={(e) => set("era", e.target.value)} placeholder="17th century Maratha" />
                </Field>
              </div>

              <Field label="Note on the record (sources, legends flagged as such)">
                <textarea rows={3} className="field field-dark" value={form.researchNote} onChange={(e) => set("researchNote", e.target.value)} />
              </Field>

              <p className="border border-dashed border-gold/25 px-3 py-2 font-diary text-[0.78rem] italic text-parchment/45">
                Historical entries should be research-backed. If something is a legend or a local
                tradition, say so in the note above — the page prints it verbatim.
              </p>
            </section>
          )}

          {/* ---------------- GROUND ---------------- */}
          {tab === "ground" && (
            <section className="space-y-5 border border-gold/20 bg-[#1a110d] p-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Latitude">
                  <input className="field field-dark" value={form.lat} onChange={(e) => set("lat", e.target.value)} inputMode="decimal" />
                </Field>
                <Field label="Longitude">
                  <input className="field field-dark" value={form.lng} onChange={(e) => set("lng", e.target.value)} inputMode="decimal" />
                </Field>
                <Field label="Elevation (m)">
                  <input className="field field-dark" value={form.elevation} onChange={(e) => set("elevation", e.target.value)} inputMode="numeric" />
                </Field>
              </div>
              <p className="font-diary text-[0.75rem] italic text-parchment/40">
                Coordinates place the marker on the royal map and centre the virtual tour. Right-click
                the spot in Google Maps → &ldquo;What&rsquo;s here?&rdquo; to copy them.
              </p>

              <div>
                <p className="label text-parchment/70">Timeline — one entry per line: year | title | text</p>
                <textarea
                  rows={7}
                  className="field field-dark font-mono !text-[0.8rem]"
                  value={form.timelineText}
                  onChange={(e) => set("timelineText", e.target.value)}
                  placeholder="6 June 1674 | The coronation | Shivaji is crowned Chhatrapati at Raigad."
                />
              </div>

              <div>
                <p className="label text-parchment/70">People — one per line: name | role | text</p>
                <textarea
                  rows={5}
                  className="field field-dark font-mono !text-[0.8rem]"
                  value={form.peopleText}
                  onChange={(e) => set("peopleText", e.target.value)}
                />
              </div>

              <div>
                <p className="label text-parchment/70">Structures — one per line: name | description</p>
                <textarea
                  rows={5}
                  className="field field-dark font-mono !text-[0.8rem]"
                  value={form.structuresText}
                  onChange={(e) => set("structuresText", e.target.value)}
                />
              </div>

              <div>
                <p className="label text-parchment/70">Curious details — one per line</p>
                <textarea
                  rows={4}
                  className="field field-dark font-mono !text-[0.8rem]"
                  value={form.factsText}
                  onChange={(e) => set("factsText", e.target.value)}
                />
              </div>

              <div className="border-t border-gold/15 pt-4">
                <p className="label text-parchment/70">The trail</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ["difficulty", "Grade"],
                      ["distance", "Distance"],
                      ["duration", "Time"],
                      ["baseVillage", "Base village"],
                      ["bestSeason", "Best season"],
                      ["route", "Route"],
                    ] as [keyof typeof form.trek, string][]
                  ).map(([key, label]) => (
                    <Field key={key} label={label}>
                      <input
                        className="field field-dark"
                        value={form.trek[key]}
                        onChange={(e) =>
                          set("trek", { ...form.trek, [key]: e.target.value })
                        }
                      />
                    </Field>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ---------------- MEMORY ---------------- */}
          {tab === "memory" && (
            <section className="space-y-5 border border-gold/20 bg-[#1a110d] p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Date of visit">
                  <input type="date" className="field field-dark" value={form.memory.visitDate ?? ""} onChange={(e) => setForm((f) => ({ ...f, memory: { ...f.memory, visitDate: e.target.value } }))} />
                </Field>
                <Field label="Rating out of five">
                  <select
                    className="field field-dark"
                    value={form.memory.rating ?? 0}
                    onChange={(e) => setForm((f) => ({ ...f, memory: { ...f.memory, rating: Number(e.target.value) } }))}
                  >
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n === 0 ? "Not rated" : `${n} star${n > 1 ? "s" : ""}`}</option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field label="Friends / people who came along">
                <input className="field field-dark" value={form.memory.companions ?? ""} onChange={(e) => setForm((f) => ({ ...f, memory: { ...f.memory, companions: e.target.value } }))} />
              </Field>

              {(
                [
                  ["experience", "The day itself"],
                  ["special", "What made this fort special"],
                  ["favouriteSpot", "Favourite location on the fort"],
                  ["funny", "Something that made me laugh"],
                  ["unforgettable", "What I will never forget"],
                  ["challenges", "The hard part"],
                  ["thoughts", "What I still think about"],
                ] as [keyof Memory, string][]
              ).map(([key, label]) => (
                <Field key={key} label={label}>
                  <textarea
                    rows={3}
                    className="field field-dark"
                    value={(form.memory[key] as string) ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, memory: { ...f.memory, [key]: e.target.value } }))}
                  />
                </Field>
              ))}

              <div className="border-t border-gold/15 pt-4">
                <p className="label text-parchment/70">Voice note from the fort</p>
                {isEdit ? (
                  <>
                    <input
                      type="file"
                      accept="audio/*"
                      className="field field-dark !py-2 !text-[0.8rem]"
                      onChange={(e) => upload(e.target.files, "voice")}
                    />
                    {form.memory.voiceUrl ? (
                      <div className="mt-2 flex items-center gap-3">
                        <audio controls src={form.memory.voiceUrl} className="h-9 max-w-full">
                          <track kind="captions" />
                        </audio>
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, memory: { ...f.memory, voiceUrl: "" } }))}
                          className="font-display text-[0.5rem] uppercase tracking-[0.16em] text-[#d08a7e]"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <p className="mt-2 font-diary text-[0.75rem] italic text-parchment/40">
                        Mentions, laughter, the wind at the top — record it and keep it here.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="font-diary text-[0.78rem] italic text-parchment/40">
                    Create the chapter first, then upload audio.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* ---------------- ALBUM ---------------- */}
          {tab === "album" && (
            <section className="space-y-5 border border-gold/20 bg-[#1a110d] p-5">
              <div>
                <p className="label text-parchment/70">Hero photograph</p>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="relative h-32 w-48 shrink-0 overflow-hidden border border-gold/25 bg-[#0f0a08]">
                    {hero ? (
                      <Image src={hero} alt="Fort hero" fill sizes="192px" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center font-diary text-[0.7rem] italic text-parchment/30">
                        No image
                      </span>
                    )}
                  </div>
                  <div className="flex-1">
                    {isEdit ? (
                      <input
                        type="file"
                        accept="image/*"
                        className="field field-dark !py-2 !text-[0.8rem]"
                        onChange={(e) => upload(e.target.files, "hero")}
                      />
                    ) : (
                      <p className="font-diary text-[0.8rem] italic text-parchment/40">
                        Create the chapter first, then upload its hero photograph.
                      </p>
                    )}
                    <Field label="Or paste an image URL">
                      <input
                        className="field field-dark mt-2"
                        value={hero}
                        onChange={(e) => setHero(e.target.value)}
                        placeholder="https://…"
                      />
                    </Field>
                  </div>
                </div>
              </div>

              <div className="border-t border-gold/15 pt-4">
                <p className="label text-parchment/70">Tape a print into the scrapbook</p>
                <p className="font-diary text-[0.82rem] italic text-parchment/45">
                  Your own photographs and videos go straight onto this fort&apos;s album sheet —
                  the caption is written in ink beneath the print, in the same hand as the memory
                  chapter.
                </p>
                {isEdit ? (
                  <div className="mt-3 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Written under the print">
                        <input
                          className="field field-dark mt-2"
                          value={mediaCaption}
                          onChange={(e) => setMediaCaption(e.target.value)}
                          placeholder="The mist lifting over the third gate"
                        />
                      </Field>
                      <Field label="The date you stood there">
                        <input
                          type="date"
                          className="field field-dark mt-2"
                          value={mediaDate}
                          onChange={(e) => setMediaDate(e.target.value)}
                        />
                      </Field>
                    </div>
                    <label className="flex cursor-pointer items-center justify-between gap-3 border border-dashed border-gold/35 px-4 py-3 transition-colors hover:border-gold/70">
                      <span className="font-display text-[0.52rem] uppercase tracking-[0.18em] text-gold/80">
                        Choose prints or videos
                      </span>
                      <span className="font-diary text-[0.75rem] italic text-parchment/40">
                        up to 40 MB each
                      </span>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        multiple
                        className="sr-only"
                        onChange={(e) =>
                          upload(
                            e.target.files,
                            "gallery",
                            mediaCaption,
                            mediaDate,
                            mediaFavourite
                          )
                        }
                      />
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-body text-[0.85rem] text-parchment/60">
                      <input
                        type="checkbox"
                        checked={mediaFavourite}
                        onChange={(e) => setMediaFavourite(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[#b58a43]"
                      />
                      Seal these as favourites — they take a wax seal on the album page
                    </label>
                  </div>
                ) : (
                  <p className="font-diary text-[0.8rem] italic text-parchment/40">
                    Available once the chapter exists.
                  </p>
                )}

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {gallery.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 border border-gold/15 p-2">
                      <div className="relative h-14 w-20 shrink-0 overflow-hidden bg-[#0f0a08]">
                        {item.type === "video" ? (
                          <video src={item.url} className="h-full w-full object-cover" muted />
                        ) : (
                          <Image src={item.url} alt={item.caption ?? ""} fill sizes="80px" className="object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-body text-[0.85rem] text-parchment/80">
                          {item.caption || item.url}
                        </p>
                        <p className="font-display text-[0.45rem] uppercase tracking-[0.16em] text-parchment/35">
                          {item.type} · {item.credit?.slice(0, 40) || "archive"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMedia(item.id)}
                        className="shrink-0 font-display text-[0.48rem] uppercase tracking-[0.14em] text-[#d08a7e] hover:text-[#f0b7ad]"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {!gallery.length && (
                    <p className="font-diary text-[0.8rem] italic text-parchment/40">
                      The album is empty.
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ---------------- TOUR ---------------- */}
          {tab === "tour" && (
            <section className="space-y-4 border border-gold/20 bg-[#1a110d] p-5">
              <p className="font-diary text-[0.82rem] leading-relaxed text-parchment/50">
                These are the numbered stops of the guided tour and the pages of the historical
                journey. Keep the accounts factual; label legend as legend.
              </p>

              {landmarks.map((stop, index) => (
                <div key={stop.id} className="border border-gold/20 bg-[#160f0c] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-display text-[0.52rem] uppercase tracking-[0.18em] text-gold/70">
                      Stop {index + 1}
                    </p>
                    <button
                      type="button"
                      onClick={() => setLandmarks((l) => l.filter((s) => s.id !== stop.id))}
                      className="font-display text-[0.48rem] uppercase tracking-[0.14em] text-[#d08a7e] hover:text-[#f0b7ad]"
                    >
                      Remove stop
                    </button>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Name">
                      <input
                        className="field field-dark"
                        value={stop.name}
                        onChange={(e) =>
                          setLandmarks((l) => l.map((s) => (s.id === stop.id ? { ...s, name: e.target.value } : s)))
                        }
                      />
                    </Field>
                    <Field label="Era">
                      <input
                        className="field field-dark"
                        value={stop.era ?? ""}
                        onChange={(e) =>
                          setLandmarks((l) => l.map((s) => (s.id === stop.id ? { ...s, era: e.target.value } : s)))
                        }
                      />
                    </Field>
                    <Field label="Latitude">
                      <input
                        className="field field-dark"
                        value={stop.lat}
                        onChange={(e) =>
                          setLandmarks((l) => l.map((s) => (s.id === stop.id ? { ...s, lat: Number(e.target.value) } : s)))
                        }
                      />
                    </Field>
                    <Field label="Longitude">
                      <input
                        className="field field-dark"
                        value={stop.lng}
                        onChange={(e) =>
                          setLandmarks((l) => l.map((s) => (s.id === stop.id ? { ...s, lng: Number(e.target.value) } : s)))
                        }
                      />
                    </Field>
                  </div>
                  <div className="mt-3">
                    <Field label="Short description (guided tour)">
                      <textarea
                        rows={2}
                        className="field field-dark"
                        value={stop.description}
                        onChange={(e) =>
                          setLandmarks((l) => l.map((s) => (s.id === stop.id ? { ...s, description: e.target.value } : s)))
                        }
                      />
                    </Field>
                  </div>
                  <div className="mt-3">
                    <Field label="Historical account (time journey)">
                      <textarea
                        rows={4}
                        className="field field-dark"
                        value={stop.story ?? ""}
                        onChange={(e) =>
                          setLandmarks((l) => l.map((s) => (s.id === stop.id ? { ...s, story: e.target.value } : s)))
                        }
                      />
                    </Field>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="People (comma separated)">
                      <input
                        className="field field-dark"
                        value={(stop.people ?? []).join(", ")}
                        onChange={(e) =>
                          setLandmarks((l) =>
                            l.map((s) =>
                              s.id === stop.id
                                ? { ...s, people: e.target.value.split(",").map((p) => p.trim()).filter(Boolean) }
                                : s
                            )
                          )
                        }
                      />
                    </Field>
                    <Field label="Photograph URL">
                      <input
                        className="field field-dark"
                        value={stop.image ?? ""}
                        onChange={(e) =>
                          setLandmarks((l) => l.map((s) => (s.id === stop.id ? { ...s, image: e.target.value } : s)))
                        }
                      />
                    </Field>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setLandmarks((l) => [
                    ...l,
                    {
                      id: `stop-${Date.now()}`,
                      name: "A new place",
                      lat: Number(form.lat),
                      lng: Number(form.lng),
                      description: "",
                      story: "",
                    },
                  ])
                }
                className="btn btn-ghost w-full !text-[0.55rem]"
              >
                + Add a tour stop
              </button>
              <p className="font-diary text-[0.75rem] italic text-parchment/40">
                Remember to save the chapter after editing stops.
              </p>
            </section>
          )}
        </div>

        {/* ---------------- SIDEBAR ---------------- */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="border border-gold/20 bg-[#1a110d] p-4">
            <p className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-gold/70">
              Status
            </p>
            <label className="mt-3 flex items-center gap-3 font-body text-[0.95rem] text-parchment/80">
              <input
                type="checkbox"
                checked={form.visited}
                onChange={(e) => set("visited", e.target.checked)}
                className="h-4 w-4 accent-[#B58A43]"
              />
              I have visited this fort
            </label>
            <label className="mt-2 flex items-center gap-3 font-body text-[0.95rem] text-parchment/80">
              <input
                type="checkbox"
                checked={form.wishlisted}
                onChange={(e) => set("wishlisted", e.target.checked)}
                className="h-4 w-4 accent-[#B58A43]"
              />
              Add to the wishlist
            </label>
            <Field label="Visit date (map ledger)">
              <input type="date" className="field field-dark mt-2" value={form.visitDate} onChange={(e) => set("visitDate", e.target.value)} />
            </Field>
            <Field label="Visibility">
              <select className="field field-dark mt-2" value={form.status} onChange={(e) => set("status", e.target.value as "published" | "draft")}>
                <option value="published">Published — visible to visitors</option>
                <option value="draft">Draft — only the keeper can see it</option>
              </select>
            </Field>
          </div>

          <div className="border border-gold/20 bg-[#1a110d] p-4">
            <p className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-gold/70">
              Quick facts
            </p>
            <p className="mt-2 font-diary text-[0.8rem] italic leading-relaxed text-parchment/45">
              {landmarks.length} tour stop{landmarks.length === 1 ? "" : "s"} · {gallery.length} album
              item{gallery.length === 1 ? "" : "s"} ·{" "}
              {splitRows(form.timelineText, 3).length} timeline entries
            </p>
            <button type="button" onClick={save} disabled={busy} className="btn mt-3 w-full !text-[0.55rem]">
              {busy ? "Saving…" : "Save the chapter"}
            </button>
            {isEdit && (
              <button
                type="button"
                onClick={removeFort}
                disabled={busy}
                className="mt-2 w-full border border-[#641e24]/60 px-3 py-2 font-display text-[0.5rem] uppercase tracking-[0.16em] text-[#d08a7e] transition-colors hover:bg-[#641e24]/20"
              >
                Remove this fort
              </button>
            )}
          </div>

          <div className="border border-dashed border-gold/20 p-4">
            <p className="font-diary text-[0.78rem] italic leading-relaxed text-parchment/40">
              Every save writes to the diary database, so the public page, the map marker and the
              statistics all update together.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label text-parchment/70">{label}</span>
      {children}
    </label>
  );
}
