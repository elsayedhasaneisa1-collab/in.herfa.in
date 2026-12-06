// Read only media from the public bucket configured by the server operator.
// Never send storage credentials or follow redirects to other origins.
/** Media served from our Cloudflare R2 public domain (R2_PUBLIC_URL). */
function ownR2Media(src: string): URL | null {
  const base = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (!base || !src.startsWith(base + "/") || src.length > 1500) return null;
  try {
    const b = new URL(base), url = new URL(src);
    if (b.protocol !== "https:" || url.origin !== b.origin || url.username || url.password || url.search || url.hash) return null;
    const key = url.pathname.slice(b.pathname.replace(/\/$/, "").length + 1);
    return /^(?:uploads|thumbs)\/[A-Za-z0-9/_-]+\.(?:png|webp|jpe?g)$/i.test(key) ? url : null;
  } catch {
    return null;
  }
}

export function ownPublicPortrait(
  src: string,
  configured = process.env.SUPABASE_URL,
): URL | null {
  const r2 = ownR2Media(src);
  if (r2) return r2;
  if (!configured || !src.startsWith("https://") || src.length > 1500)
    return null;
  try {
    const base = new URL(configured),
      url = new URL(src);
    if (
      base.protocol !== "https:" ||
      url.origin !== base.origin ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return null;
    const key = url.pathname.slice(
      "/storage/v1/object/public/hirfa-media/".length,
    );
    if (
      !url.pathname.startsWith("/storage/v1/object/public/hirfa-media/") ||
      !/^[A-Za-z0-9/_-]+\.(?:png|webp|jpe?g)$/i.test(key)
    )
      return null;
    return url;
  } catch {
    return null;
  }
}
export async function readPublicPortrait(
  src: string,
): Promise<Buffer | undefined> {
  const url = ownPublicPortrait(src);
  if (!url) return;
  const max = 3_000_000;
  const response = await fetch(url, {
    method: "GET",
    redirect: "error",
    credentials: "omit",
    cache: "no-store",
    signal: AbortSignal.timeout(3500),
    headers: { Accept: "image/png,image/jpeg,image/webp" },
  });
  if (
    !response.ok ||
    !response.body ||
    !/^image\/(?:png|jpeg|webp)(?:;|$)/i.test(
      response.headers.get("content-type") || "",
    ) ||
    Number(response.headers.get("content-length")) > max
  ) {
    await response.body?.cancel();
    return;
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) {
        await reader.cancel();
        return;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, size);
  } finally {
    reader.releaseLock();
  }
}
