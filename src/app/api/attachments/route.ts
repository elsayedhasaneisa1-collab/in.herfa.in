import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { craftsmen, leads, serviceRequests } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logSecurityEvent } from "@/lib/audit";
import { getAccess } from "@/lib/guard";
import { rateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders, isSameOrigin } from "@/lib/security";
import { buildZip, safeFileName, type ZipEntry } from "@/lib/zip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILES = 12;
const MAX_FILE_BYTES = 8_000_000;
const FETCH_TIMEOUT_MS = 8_000;

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
};

/** Hosts we are allowed to fetch an attachment from (our own storage only — no SSRF). */
function allowedRemoteHosts(): string[] {
  const hosts: string[] = [];
  for (const value of [process.env.R2_PUBLIC_URL, process.env.SUPABASE_URL, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (!value) continue;
    try {
      hosts.push(new URL(value).hostname.toLowerCase());
    } catch {
      /* ignore a malformed env value */
    }
  }
  return hosts;
}

async function loadAttachment(url: string): Promise<{ data: Uint8Array; type: string } | null> {
  const value = String(url ?? "").trim();
  if (!value) return null;
  // Uploaded problem photos are stored inline as data URLs (100 KB – several MB of base64), so
  // the short length cap applies to links only; inline images are capped by MAX_FILE_BYTES below.
  if (!value.startsWith("data:") && value.length > 1000) return null;
  if (value.length > MAX_FILE_BYTES * 1.4) return null;

  // inline fallback stored in the database
  const inline = /^data:image\/(jpeg|png|webp|avif|gif);base64,([A-Za-z0-9+/=]+)$/i.exec(value);
  if (inline) {
    const data = Buffer.from(inline[2], "base64");
    if (!data.length || data.length > MAX_FILE_BYTES) return null;
    return { data, type: `image/${inline[1].toLowerCase()}` };
  }

  // same-origin static file (served from /public)
  if (value.startsWith("/")) {
    if (value.startsWith("//")) return null;
    const clean = value.split("?")[0].split("#")[0];
    if (!/^\/[\w\-./\u0600-\u06ff]+$/i.test(clean)) return null;
    const absolute = join(process.cwd(), "public", clean);
    const root = join(process.cwd(), "public");
    if (!absolute.startsWith(root)) return null; // path traversal
    try {
      const data = await readFile(absolute);
      if (!data.length || data.length > MAX_FILE_BYTES) return null;
      const ext = `.${clean.split(".").pop() ?? ""}`.toLowerCase();
      return { data, type: MIME_BY_EXT[ext] ?? "application/octet-stream" };
    } catch {
      return null;
    }
  }

  // our own object storage only
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (!allowedRemoteHosts().some((h) => host === h || host.endsWith(`.${h}`))) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(parsed, { signal: controller.signal, redirect: "error" });
      if (!res.ok) return null;
      const buffer = Buffer.from(await res.arrayBuffer());
      if (!buffer.length || buffer.length > MAX_FILE_BYTES) return null;
      const type = res.headers.get("content-type")?.split(";")[0] ?? "application/octet-stream";
      return { data: buffer, type };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

function extensionFor(type: string, index: number) {
  const map: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/avif": ".avif",
    "image/gif": ".gif",
  };
  return map[type] ?? `-${index}.bin`;
}

/** Can this user touch these attachments? Ownership first, platform permission second. */
async function canReadLead(leadId: number) {
  const access = await getAccess();
  if (!access) return null;
  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
  if (!lead) return null;

  if (access.scope === "workspace") {
    const [own] = await db
      .select({ id: craftsmen.id })
      .from(craftsmen)
      .where(and(eq(craftsmen.userId, access.workspaceUserId), eq(craftsmen.id, lead.craftsmanId)))
      .limit(1);
    return own ? lead : null;
  }
  return access.permissions.has("leads.view") || access.permissions.has("users.manage")
    ? lead
    : null;
}

async function canReadRequest(requestId: number) {
  const access = await getAccess();
  if (!access) return null;
  const [request] = await db.select().from(serviceRequests).where(eq(serviceRequests.id, requestId)).limit(1);
  if (!request) return null;
  // the market shows open requests to every signed-in craftsman; the poster and the team see all
  if (access.permissions.has("requests.manage")) return request;
  if (request.customerUserId && request.customerUserId === access.user.id) return request;
  return access.scope === "workspace" && request.status === "open" ? request : null;
}

/**
 * Download problem photos — one file or the whole set as a ZIP.
 *   /api/attachments?lead=12&zip=1        → ZIP of that lead's photos
 *   /api/attachments?lead=12&index=0      → the first photo as a download
 *   /api/attachments?request=8&zip=1      → same for a market request
 */
export async function GET(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!rateLimit(`attach:${user.id}`, 30, 60_000) || !rateLimit(`attach-ip:${ip}`, 60, 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const url = new URL(request.url);
  const leadId = Number(url.searchParams.get("lead") ?? 0);
  const requestId = Number(url.searchParams.get("request") ?? 0);
  const wantZip = url.searchParams.get("zip") === "1";
  const index = Number(url.searchParams.get("index") ?? -1);

  let urls: string[] = [];
  let baseName = "hirfati";
  if (Number.isInteger(leadId) && leadId > 0) {
    const lead = await canReadLead(leadId);
    if (!lead) {
      await logSecurityEvent({
        type: "request.denied",
        severity: "warning",
        userId: user.id,
        path: `/api/attachments?lead=${leadId}`,
        message: "attachment download denied",
        ip,
      });
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    urls = Array.isArray(lead.attachments) ? lead.attachments : [];
    baseName = safeFileName(lead.trackingCode || `lead-${lead.id}`, `lead-${lead.id}`);
  } else if (Number.isInteger(requestId) && requestId > 0) {
    const row = await canReadRequest(requestId);
    if (!row) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    urls = Array.isArray(row.attachments) ? row.attachments : [];
    baseName = safeFileName(row.trackingCode || `request-${row.id}`, `request-${row.id}`);
  } else {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  urls = urls.filter((u) => typeof u === "string" && u.length > 0).slice(0, MAX_FILES);
  if (!urls.length) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (!wantZip) {
    const at = Number.isInteger(index) && index >= 0 && index < urls.length ? index : 0;
    const file = await loadAttachment(urls[at]);
    if (!file) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const name = safeFileName(`${baseName}-${at + 1}`, `photo-${at + 1}`, extensionFor(file.type, at));
    return new NextResponse(new Uint8Array(file.data), {
      headers: {
        "Content-Type": file.type,
        "Content-Length": String(file.data.byteLength),
        "Content-Disposition": `attachment; filename="${name.replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const entries: ZipEntry[] = [];
  for (let i = 0; i < urls.length; i += 1) {
    const file = await loadAttachment(urls[i]);
    if (!file) continue;
    entries.push({
      name: safeFileName(`${baseName}-${i + 1}`, `photo-${i + 1}`, extensionFor(file.type, i)),
      data: file.data,
    });
  }
  if (!entries.length) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const zip = buildZip(entries);
  const zipName = safeFileName(`${baseName}-photos`, baseName, ".zip");
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Length": String(zip.byteLength),
      "Content-Disposition": `attachment; filename="${zipName.replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(zipName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
