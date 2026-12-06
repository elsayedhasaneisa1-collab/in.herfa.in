import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Object storage for uploaded media.
 *  1) Cloudflare R2 (S3 API) when R2_* env vars are set — recommended.
 *  2) Supabase Storage (bucket "hirfa-media") when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set.
 * Credentials are server-only and never sent to the browser.
 */
export type StorageDriver = "r2" | "supabase" | "none";

function r2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, "");
  const endpoint = process.env.R2_ENDPOINT?.trim() || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "");
  if (!accessKeyId || !secretAccessKey || !bucket || !publicUrl || !endpoint) return null;
  if (!/^https:\/\//.test(publicUrl)) return null;
  return { accessKeyId, secretAccessKey, bucket, publicUrl, endpoint };
}

export function storageDriver(): StorageDriver {
  if (r2Config()) return "r2";
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return "supabase";
  return "none";
}

/** Public origin of R2 media (used to allow-list images for OG cards). */
export function r2PublicBase(): string | null {
  return r2Config()?.publicUrl ?? null;
}

let client: S3Client | null = null;
function r2Client(cfg: NonNullable<ReturnType<typeof r2Config>>) {
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: cfg.endpoint,
      credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
      maxAttempts: 3,
      forcePathStyle: true,
    });
  }
  return client;
}

/** Uploads bytes and returns the public URL. Throws on failure. */
export async function putObject(key: string, body: Buffer, contentType: string): Promise<{ url: string; driver: StorageDriver }> {
  const cfg = r2Config();
  if (cfg) {
    await r2Client(cfg).send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        // random, immutable names → cache forever at Cloudflare's edge
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return { url: `${cfg.publicUrl}/${key}`, driver: "r2" };
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseUrl && serviceKey) {
    const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
    await fetch(`${supabaseUrl}/storage/v1/bucket`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ id: "hirfa-media", name: "hirfa-media", public: true }),
      signal: AbortSignal.timeout(8000),
    }).catch(() => undefined);
    const res = await fetch(`${supabaseUrl}/storage/v1/object/hirfa-media/${key}`, {
      method: "POST",
      headers: { ...headers, "Content-Type": contentType, "x-upsert": "false", "cache-control": "31536000" },
      body: new Uint8Array(body),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`supabase storage ${res.status}`);
    return { url: `${supabaseUrl}/storage/v1/object/public/hirfa-media/${key}`, driver: "supabase" };
  }

  throw new Error("no storage configured");
}
