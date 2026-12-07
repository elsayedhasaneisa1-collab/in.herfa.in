import type { NextConfig } from "next";
import { existsSync } from "node:fs";

// Guard: the real homepage is src/app/(site)/page.tsx. A stray starter-template
// src/app/page.tsx would silently replace it in production — fail the build instead.
if (existsSync("src/app/page.tsx") || existsSync("src/app/page.jsx")) {
  throw new Error(
    "src/app/page.tsx must not exist: it overrides the real homepage in src/app/(site)/page.tsx. Delete it.",
  );
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  // isolates the browsing context group (cross-window attacks) while allowing popups we open ourselves
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(self), microphone=(self)" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://maps.googleapis.com https://maps.gstatic.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https: https://*.googleapis.com https://*.gstatic.com https://*.ggpht.com",
      "font-src 'self' data:",
      "media-src 'self' https: blob:",
      "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
      "connect-src 'self' https://maps.googleapis.com https://maps.gstatic.com https://*.google.com https://*.ggpht.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
      // production is HTTPS-only (Vercel); never applied to a local http preview
      ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  experimental: {
    serverActions: {
      allowedOrigins: ["herfatyspace.vercel.app"],
      bodySizeLimit: "4mb",
    },
  },
  // `canvas` ships a native binary; keep it external to the server bundle.
  serverExternalPackages: ["canvas"],
  async redirects() {
    // the price calculator was retired — keep old links useful
    return [
      { source: "/estimate", destination: "/craftsmen", permanent: true },
      // short profile link encoded in business-card QR codes: <domain>/c/<slug>
      { source: "/c/:slug", destination: "/craftsmen/:slug", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/brand/identity-:version/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Brand assets are versioned by content, and the service worker precaches the
        // unversioned ones — both must be cacheable or every SW install re-downloads them.
        source: "/brand/((?!identity-).*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/manifest.webmanifest",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
      {
        // no admin UI or private endpoint should ever be indexed
        source: "/dashboard/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // private by default — except share images, which set their own CDN cache headers
        source: "/api/((?!og/|product-image/).*)",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
  outputFileTracingIncludes: {
    "/api/resources/**": ["./supabase/full-setup.sql","./supabase/reset-owner-password.sql","./supabase/schema.sql","./supabase/remove-demo.sql","./supabase/create-owner.sql","./supabase/add-owner.sql","./supabase/remove-owner.sql"],
    "/api/og/**": ["./public/fonts/**", "./public/brand/**", "./public/images/**"],
    "/api/upload": ["./public/fonts/**"],
  },
};

export default nextConfig;
