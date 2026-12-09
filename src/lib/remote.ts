import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Hosted storage for the diary.
 *
 * A read-only host (Vercel) cannot keep uploaded photographs or edited chapters
 * on its own disk, so when a Supabase project is configured the diary document
 * and every uploaded print live in object storage instead. Without those
 * variables the app keeps using the local `.data/` folder, which is what runs
 * on the keeper's laptop.
 */

const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_KEY ?? process.env.SUPABASE_ANON_KEY ?? "";

export const REMOTE_ENABLED = Boolean(SUPABASE_URL && SUPABASE_KEY);

const DOC_BUCKET = "diary-doc";
const MEDIA_BUCKET = "diary-media";
const DOC_PATH = "museum.json";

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
  await ensureBuckets();
  const body = new Blob([JSON.stringify(doc)], { type: "application/json" });
  const { error } = await db()
    .storage.from(DOC_BUCKET)
    .upload(DOC_PATH, body, { contentType: "application/json", upsert: true });
  if (error) throw new Error(`Could not save the diary: ${error.message}`);
}

export async function putRemoteFile(name: string, bytes: Uint8Array, contentType: string): Promise<void> {
  if (!REMOTE_ENABLED) throw new Error("Hosted storage is not configured.");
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
}

export async function getRemoteFile(
  name: string
): Promise<{ data: Uint8Array; contentType?: string } | null> {
  if (!REMOTE_ENABLED) return null;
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
    await db().storage.from(MEDIA_BUCKET).remove([name]);
  } catch {
    // a print that cannot be removed is better left in place than failing the edit
  }
}
