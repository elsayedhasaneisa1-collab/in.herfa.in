import type { MetadataRoute } from "next";
import { getSpecialties } from "@/lib/data";
import { cachedDirectory } from "@/lib/cache";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [base, craftsmen, specialties] = await Promise.all([
    getSiteUrl(),
    // shared Data Cache (tag "directory") instead of a fresh 500-row query per crawler hit
    cachedDirectory({ limit: 500 }),
    getSpecialties(true),
  ]);
  const now = new Date();

  const statics: MetadataRoute.Sitemap = [
    "",
    "/craftsmen",
    "/nearby",
    "/requests",
    "/shop",
    "/jobs",
    "/complaints",
    "/compare",
    "/emergency",
    "/challenge",
    "/materials",
    "/help",
    "/pricing",
    "/join",
    "/terms",
    "/privacy",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/craftsmen" ? "daily" : "weekly",
    priority: path === "" ? 1 : path === "/craftsmen" || path === "/requests" ? 0.9 : 0.6,
  }));

  const profiles: MetadataRoute.Sitemap = craftsmen.map((c) => ({
    url: `${base}/craftsmen/${c.slug}`,
    lastModified: c.createdAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const specialtyPages: MetadataRoute.Sitemap = specialties.map((s) => ({
    url: `${base}/craftsmen?craft=${encodeURIComponent(s.name)}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  return [...statics, ...profiles, ...specialtyPages];
}
