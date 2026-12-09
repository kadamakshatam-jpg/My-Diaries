import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { createFort, getForts } from "@/lib/store";
import type { FortCategory, FortTheme } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CATEGORIES: FortCategory[] = ["hill", "sea", "land", "historical", "trek"];
const THEMES: FortTheme[] = ["royal", "trek", "sea"];

export async function GET() {
  const forts = await getForts();
  return NextResponse.json({ forts });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "Only the keeper may add forts to the diary." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "A fort needs a name." }, { status: 400 });

  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json(
      { error: "Enter a valid latitude and longitude so the fort appears on the map." },
      { status: 400 }
    );
  }

  const category = CATEGORIES.includes(body.category as FortCategory)
    ? (body.category as FortCategory)
    : "hill";
  const theme = THEMES.includes(body.theme as FortTheme) ? (body.theme as FortTheme) : "royal";

  try {
    const fort = await createFort({
      name,
      marathiName: String(body.marathiName ?? ""),
      district: String(body.district ?? ""),
      region: String(body.region ?? "Maharashtra"),
      category,
      theme,
      lat,
      lng,
      elevation: Number(body.elevation) || 0,
      visited: Boolean(body.visited),
      visitDate: String(body.visitDate ?? ""),
      wishlisted: Boolean(body.wishlisted),
      tagline: String(body.tagline ?? ""),
      intro: String(body.intro ?? ""),
      history: String(body.history ?? ""),
      specialty: String(body.specialty ?? ""),
      builtBy: String(body.builtBy ?? ""),
      era: String(body.era ?? ""),
      heroImage: String(body.heroImage ?? ""),
      status: body.status === "draft" ? "draft" : "published",
    });
    return NextResponse.json({ fort }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "The fort could not be saved." }, { status: 500 });
  }
}
