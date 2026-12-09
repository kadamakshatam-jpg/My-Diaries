import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { addMedia, deleteMedia, saveUpload } from "@/lib/store";
import type { MediaItem } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 40 * 1024 * 1024;

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Only the keeper may add media." }, { status: 401 });
  }
  const { slug } = await params;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "The upload could not be read." }, { status: 400 });
  }

  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) return NextResponse.json({ error: "No files were attached." }, { status: 400 });

  const caption = String(form.get("caption") ?? "");
  const date = String(form.get("date") ?? "");
  const description = String(form.get("description") ?? "");
  const favourite = form.get("favourite") === "true";

  const created: MediaItem[] = [];
  for (const file of files) {
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: `${file.name} is larger than 40 MB.` },
        { status: 413 }
      );
    }
    const isVideo = file.type.startsWith("video/");
    const isAudio = file.type.startsWith("audio/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage && !isAudio) {
      return NextResponse.json(
        { error: `${file.name} is not a photograph, video or audio file.` },
        { status: 415 }
      );
    }
    try {
      const url = await saveUpload(file);
      created.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type: isVideo ? "video" : "photo",
        url,
        caption: caption || file.name.replace(/\.[^.]+$/, ""),
        date,
        description,
        favourite,
        credit: isAudio ? "Audio note by the keeper." : "Uploaded by the keeper.",
      });
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof Error && e.message
              ? e.message
              : `Could not store ${file.name}.`,
        },
        { status: 500 }
      );
    }
  }

  const purpose = String(form.get("purpose") ?? "gallery");
  if (purpose === "hero" || purpose === "voice") {
    return NextResponse.json({ added: created }, { status: 201 });
  }

  const fort = await addMedia(slug, created);
  if (!fort) return NextResponse.json({ error: "No such fort." }, { status: 404 });
  return NextResponse.json({ added: created, fort }, { status: 201 });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Only the keeper may remove media." }, { status: 401 });
  }
  const { slug } = await params;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Which item should be removed?" }, { status: 400 });

  const fort = await deleteMedia(slug, id);
  if (!fort) return NextResponse.json({ error: "No such fort or item." }, { status: 404 });
  return NextResponse.json({ ok: true, fort });
}
