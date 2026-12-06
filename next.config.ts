import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(self), microphone=(self)" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "media-src 'self' https: blob:",
      "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // `canvas` ships a native binary; keep it external to the server bundle.
  serverExternalPackages: ["canvas"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // no admin UI or private endpoint should ever be indexed
        source: "/dashboard/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
  outputFileTracingIncludes: {
    "/api/resources/**": ["./supabase/schema.sql","./supabase/remove-demo.sql","./supabase/create-owner.sql"],
    "/*": ["./supabase/remove-demo.sql"],
    "/api/og/**": ["./public/fonts/**", "./public/brand/**", "./public/images/**"],
    "/api/upload": ["./public/fonts/**"],
  },
};

export default nextConfig;
