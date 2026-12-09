import { NextResponse } from "next/server";
import { startSession, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  let password = "";
  try {
    const body = (await request.json()) as { password?: string };
    password = body.password ?? "";
  } catch {
    return NextResponse.json({ error: "A password is required." }, { status: 400 });
  }

  if (!password || !verifyPassword(password)) {
    return NextResponse.json(
      { error: "That is not the keeper's password." },
      { status: 401 }
    );
  }

  await startSession();
  return NextResponse.json({ ok: true });
}
