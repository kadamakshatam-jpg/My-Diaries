import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { deleteFort, getFort, updateFort } from "@/lib/store";
import type { Fort, Memory } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EDITABLE = new Set<keyof Fort>([
  "name",
  "marathiName",
  "district",
  "region",
  "category",
  "theme",
  "lat",
  "lng",
  "elevation",
  "visited",
  "visitDate",
  "wishlisted",
  "tagline",
  "intro",
  "history",
  "specialty",
  "builtBy",
  "era",
  "timeline",
  "people",
  "structures",
  "facts",
  "trek",
  "heroImage",
  "heroCredit",
  "gallery",
  "memory",
  "landmarks",
  "status",
  "researchNote",
]);

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const fort = await getFort(slug);
  if (!fort) return NextResponse.json({ error: "No such fort." }, { status: 404 });
  return NextResponse.json({ fort });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "Only the keeper may edit the diary." },
      { status: 401 }
    );
  }
  const { slug } = await params;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const patch: Partial<Fort> = {};
  for (const [key, value] of Object.entries(body)) {
    if (EDITABLE.has(key as keyof Fort)) {
      (patch as Record<string, unknown>)[key] = value;
    }
  }

  if (patch.name !== undefined && !String(patch.name).trim()) {
    return NextResponse.json({ error: "A fort needs a name." }, { status: 400 });
  }
  if (patch.lat !== undefined && !Number.isFinite(Number(patch.lat))) {
    return NextResponse.json({ error: "Latitude must be a number." }, { status: 400 });
  }
  if (patch.lng !== undefined && !Number.isFinite(Number(patch.lng))) {
    return NextResponse.json({ error: "Longitude must be a number." }, { status: 400 });
  }
  if (patch.memory !== undefined) {
    const current = (await getFort(slug))?.memory ?? {};
    patch.memory = { ...current, ...(patch.memory as Memory) };
  }

  try {
    const fort = await updateFort(slug, patch);
    if (!fort) return NextResponse.json({ error: "No such fort." }, { status: 404 });
    return NextResponse.json({ fort });
  } catch {
    return NextResponse.json({ error: "The change could not be saved." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Only the keeper may remove a chapter." }, { status: 401 });
  }
  const { slug } = await params;
  const removed = await deleteFort(slug);
  if (!removed) return NextResponse.json({ error: "No such fort." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
