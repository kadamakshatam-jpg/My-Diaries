import { del, get, put } from "@vercel/blob";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Hosted storage for the diary.
 *
 * A read-only host (Vercel) cannot keep uploaded photographs or edited chapters
 * on its own disk, so the diary document and every uploaded print live in
 * hosted object storage instead:
 *
 *   1. Vercel Blob — the store belongs to the same Vercel project that serves
 *      the site, so `BLOB_READ_WRITE_TOKEN` is the only setup needed.
 *   2. Supabase storage — for hosts without a Blob store.
 *   3. The local `.data/` folder, which is what runs on the keeper's laptop.
 */

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN ?? "";
const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_KEY ?? process.env.SUPABASE_ANON_KEY ?? "";

export const BLOB_ENABLED = Boolean(BLOB_TOKEN);
export const SUPABASE_ENABLED = !BLOB_ENABLED && Boolean(SUPABASE_URL && SUPABASE_KEY);
export const REMOTE_ENABLED = BLOB_ENABLED || SUPABASE_ENABLED;

/** Blob uploads are addressed by their own absolute URL, not the `/api/files` route. */
export const ABSOLUTE_MEDIA_URLS = BLOB_ENABLED;

const DOC_BUCKET = "diary-doc";
const MEDIA_BUCKET = "diary-media";
const DOC_PATH = "museum.json";
const BLOB_DOC_PATH = "diary/museum.json";
const BLOB_MEDIA_PREFIX = "uploads/";

let client: SupabaseClient | null = null;
let bucketsReady: Promise<void> | null = null;

function db() {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

/** Creates the two buckets the first time they are needed; harmless if they exist. */
async function ensureBuckets() {
  if (!bucketsReady) {
    bucketsReady = (async () => {
      for (const bucket of [DOC_BUCKET, MEDIA_BUCKET]) {
        try {
          const { data } = await db().storage.getBucket(bucket);
          if (data) continue;
        } catch {
          // treated as missing and created below
        }
        try {
          await db().storage.createBucket(bucket, {
            public: true,
            fileSizeLimit: 40 * 1024 * 1024,
          });
        } catch {
          // a concurrent request may have created it; reads below will reveal any real problem
        }
      }
    })();
  }
  return bucketsReady;
}

export async function readRemoteDoc<T>(): Promise<T | null> {
  if (!REMOTE_ENABLED) return null;

  if (BLOB_ENABLED) {
    try {
      const blob = await get(BLOB_DOC_PATH, { access: "public", token: BLOB_TOKEN, useCache: false });
      if (!blob) return null;
      return JSON.parse(await new Response(blob.stream).text()) as T;
    } catch {
      return null;
    }
  }

  try {
    await ensureBuckets();
    const { data, error } = await db().storage.from(DOC_BUCKET).download(DOC_PATH);
    if (error || !data) return null;
    return JSON.parse(await data.text()) as T;
  } catch {
    return null;
  }
}

export async function writeRemoteDoc(doc: unknown): Promise<void> {
  if (!REMOTE_ENABLED) throw new Error("Hosted storage is not configured.");

  if (BLOB_ENABLED) {
    await put(BLOB_DOC_PATH, JSON.stringify(doc), {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      token: BLOB_TOKEN,
    });
    return;
  }

  await ensureBuckets();
  const body = new Blob([JSON.stringify(doc)], { type: "application/json" });
  const { error } = await db()
    .storage.from(DOC_BUCKET)
    .upload(DOC_PATH, body, { contentType: "application/json", upsert: true });
  if (error) throw new Error(`Could not save the diary: ${error.message}`);
}

export async function putRemoteFile(name: string, bytes: Uint8Array, contentType: string): Promise<string> {
  if (!REMOTE_ENABLED) throw new Error("Hosted storage is not configured.");

  if (BLOB_ENABLED) {
    const blob = await put(`${BLOB_MEDIA_PREFIX}${name}`, Buffer.from(bytes), {
      access: "public",
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 31536000,
      token: BLOB_TOKEN,
    });
    return blob.url;
  }

  await ensureBuckets();
  const body = new Blob(
    [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
    { type: contentType }
  );
  const { error } = await db()
    .storage.from(MEDIA_BUCKET)
    .upload(name, body, {
      contentType,
      upsert: true,
      cacheControl: "31536000",
    });
  if (error) throw new Error(`Could not store the upload: ${error.message}`);
  return `/api/files/${name}`;
}

export async function getRemoteFile(
  name: string
): Promise<{ data: Uint8Array; contentType?: string } | null> {
  if (!REMOTE_ENABLED) return null;

  if (BLOB_ENABLED) {
    try {
      const blob = await get(`${BLOB_MEDIA_PREFIX}${name}`, { access: "public", token: BLOB_TOKEN });
      if (!blob) return null;
      return {
        data: new Uint8Array(await new Response(blob.stream).arrayBuffer()),
        contentType: blob.blob.contentType || undefined,
      };
    } catch {
      return null;
    }
  }

  try {
    await ensureBuckets();
    const { data, error } = await db().storage.from(MEDIA_BUCKET).download(name);
    if (error || !data) return null;
    return {
      data: new Uint8Array(await data.arrayBuffer()),
      contentType: data.type || undefined,
    };
  } catch {
    return null;
  }
}

export async function deleteRemoteFile(name: string): Promise<void> {
  if (!REMOTE_ENABLED) return;
  try {
    if (BLOB_ENABLED) {
      await del(`${BLOB_MEDIA_PREFIX}${name}`, { token: BLOB_TOKEN });
      return;
    }
    await db().storage.from(MEDIA_BUCKET).remove([name]);
  } catch {
    // a print that cannot be removed is better left in place than failing the edit
  }
}
