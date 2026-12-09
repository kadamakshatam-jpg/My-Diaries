"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

/**
 * The keeper's desk, shown on a fort's page only while the keeper is signed in.
 *
 * Adds photographs (and videos or voice notes) straight into the album, or
 * replaces the cover photograph, then refreshes the page so the new prints are
 * on it immediately. Nothing here is code-edited by hand: whatever is uploaded
 * is written to the diary's storage.
 */

/** Phone photographs are huge; shrink them in the browser so an upload stays quick. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.size < 1_200_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const max = 2400;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (!blob) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export default function KeeperDesk({ slug, name }: { slug: string; name: string }) {
  const router = useRouter();
  const addRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState<"add" | "cover" | null>(null);
  const [caption, setCaption] = useState("");
  const [date, setDate] = useState("");
  const [favourite, setFavourite] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  async function upload(files: FileList | null, purpose: "gallery" | "hero") {
    if (!files?.length) return;
    setBusy(purpose === "hero" ? "cover" : "add");
    setError("");
    setNote("");
    try {
      const body = new FormData();
      for (const file of Array.from(files)) {
        body.append("files", await shrink(file));
      }
      body.append("purpose", purpose);
      body.append("caption", caption);
      body.append("date", date);
      body.append("favourite", String(favourite));

      const res = await fetch(`/api/forts/${slug}/media`, { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        added?: { url: string }[];
      };
      if (!res.ok) throw new Error(data.error ?? "The upload failed.");

      if (purpose === "hero" && data.added?.[0]) {
        const patch = await fetch(`/api/forts/${slug}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            heroImage: data.added[0].url,
            heroCredit: "Photograph uploaded by the keeper.",
          }),
        });
        if (!patch.ok) {
          const info = (await patch.json().catch(() => ({}))) as { error?: string };
          throw new Error(info.error ?? "The cover photograph was stored but not set.");
        }
        setNote("Cover photograph replaced.");
      } else {
        setNote(
          `${data.added?.length ?? 0} ${(data.added?.length ?? 0) === 1 ? "photograph" : "photographs"} taped into the album.`
        );
        setCaption("");
        setDate("");
        setFavourite(false);
      }

      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload failed.");
    } finally {
      setBusy(null);
      if (addRef.current) addRef.current.value = "";
      if (coverRef.current) coverRef.current.value = "";
    }
  }

  return (
    <section
      aria-label="Keeper's desk"
      className="relative z-20 border-y border-gold/25 bg-[#100b08]"
    >
      <div className="mx-auto max-w-[1300px] px-6 py-5 lg:px-10">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="font-display text-[0.52rem] uppercase tracking-[0.28em] text-gold">
            Keeper&apos;s desk · signed in
          </p>

          <button
            type="button"
            onClick={() => addRef.current?.click()}
            disabled={busy !== null}
            className="btn !px-4 !py-2 !text-[0.62rem] disabled:opacity-50"
          >
            {busy === "add" ? "Taping in…" : "Add photographs"}
          </button>

          <button
            type="button"
            onClick={() => coverRef.current?.click()}
            disabled={busy !== null}
            className="btn btn-ghost !px-4 !py-2 !text-[0.62rem] disabled:opacity-50"
          >
            {busy === "cover" ? "Replacing…" : "Replace cover photograph"}
          </button>

          <Link
            href={`/admin/fort/${slug}`}
            className="font-display text-[0.52rem] uppercase tracking-[0.2em] text-parchment/50 underline decoration-gold/40 underline-offset-4 transition-colors hover:text-gold"
          >
            Full desk for {name}
          </Link>

          <span className="ml-auto font-diary text-[0.72rem] italic text-parchment/35">
            photographs appear on the page as soon as they are saved
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_170px_auto]">
          <label className="block">
            <span className="label text-parchment/50">Handwritten caption</span>
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="The wind at the rampart that evening…"
              className="field field-dark mt-1 !py-2 !text-[0.85rem]"
            />
          </label>
          <label className="block">
            <span className="label text-parchment/50">The day you stood there</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="field field-dark mt-1 !py-2 !text-[0.85rem]"
            />
          </label>
          <label className="flex items-end gap-2 pb-2 font-body text-[0.8rem] text-parchment/60">
            <input
              type="checkbox"
              checked={favourite}
              onChange={(e) => setFavourite(e.target.checked)}
              className="h-4 w-4 accent-[#b58a43]"
            />
            Seal as a favourite
          </label>
        </div>

        {(note || error) && (
          <p
            className={`mt-3 font-diary text-[0.8rem] italic ${error ? "text-[#e2001a]" : "text-gold"}`}
            role={error ? "alert" : "status"}
          >
            {error || note}
          </p>
        )}

        <input
          ref={addRef}
          type="file"
          accept="image/*,video/*,audio/*"
          multiple
          hidden
          onChange={(e) => upload(e.target.files, "gallery")}
        />
        <input
          ref={coverRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => upload(e.target.files, "hero")}
        />
      </div>
    </section>
  );
}
