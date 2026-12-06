import brand from "@/config/brand.json";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource/reem-kufi/400.css";
import "@fontsource/reem-kufi/600.css";
import "@fontsource/reem-kufi/700.css";
import "@fontsource/tajawal/400.css";
import "@fontsource/tajawal/500.css";
import "@fontsource/tajawal/700.css";
import "./globals.css";
import "./editorial.css";

import { JsonLd } from "@/components/json-ld";
import { ServiceWorkerRegister } from "@/components/pwa";
import { ensureSeeded } from "@/lib/seed";
import { cachedSettings } from "@/lib/cache";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, siteUrl] = await Promise.all([cachedSettings(), getSiteUrl()]);
  const verification = settings.googleVerification || process.env.GOOGLE_SITE_VERIFICATION || "";
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${settings.siteName} | سوق ودليل أصحاب الحرف في مصر`,
      template: `%s | ${settings.siteName}`,
    },
    description:
      "ابحث عن أمهر الحرفيين وشركات الصيانة بالقرب منك، قارن الأسعار والتقييمات، اطلب خدمة وأرفق الصور واستقبل عروض أسعار من حرفيين موثّقين.",
    keywords: ["حرفتي", "حرفيين", "حرفيين بالقرب منك", "نجار", "سباك", "كهربائي", "صيانة", "عروض أسعار", "مصر"],
    applicationName: settings.siteName,
    manifest: `/manifest.webmanifest?v=${brand.version}`,
    alternates: { canonical: "/" },
    icons: {
      icon: [
        { url: `${brand.base}/favicon-16.png`, sizes: "16x16", type: "image/png" },
        { url: `${brand.base}/favicon-32.png`, sizes: "32x32", type: "image/png" },
        { url: `${brand.base}/favicon-48.png`, sizes: "48x48", type: "image/png" },
        { url: brand.appIcon, sizes: "192x192", type: "image/png" },
      ],
      shortcut: `/favicon.ico?v=${brand.version}`,
      apple: [{ url: `${brand.base}/apple-touch-icon.png`, sizes: "180x180", type: "image/png" }],
    },
    appleWebApp: {
      capable: true,
      title: settings.siteName,
      statusBarStyle: "default",
    },
    openGraph: {
      title: `${settings.siteName} | سوق ودليل أصحاب الحرف في مصر`,
      description:
        "لكل شغلانة، حرفيّها الصح. اكتشف الحرفيين في منطقتك وقارن بين أعمالهم وتواصل معاهم مباشرة.",
      type: "website",
      url: siteUrl,
      locale: "ar_EG",
      siteName: settings.siteName,
      images: [{ url: new URL(brand.share,siteUrl).href, type: "image/png", width: 1200, height: 630, alt: `${settings.siteName} — دليل الحرفيين في مصر` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${settings.siteName} | سوق ودليل أصحاب الحرف في مصر`,
      description: "اطلب خدمة واستقبل عروض أسعار خلال دقائق من حرفيين موثّقين.",
      images: [{url:new URL(brand.share,siteUrl).href,alt:`${settings.siteName} — دليل أصحاب الحرف`}],
    },
    verification: verification ? { google: verification } : undefined,
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: "#d52531",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  try {
    await ensureSeeded();
  } catch (error) {
    console.error("[layout] seed skipped", error);
  }
  const [settings, SITE_URL] = await Promise.all([cachedSettings(), getSiteUrl()]);

  const themeBootScript = `try{var t=localStorage.getItem("hirfa_theme");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-theme",t);document.documentElement.style.colorScheme=t;}}catch(e){}`;

  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      style={
        {
          "--brand": settings.primary,
          "--brand-2": settings.secondary,
          "--ink": settings.ink,
          "--sand": settings.sand,
        } as React.CSSProperties
      }
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-screen bg-sand text-ink antialiased">
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              name: settings.siteName,
              url: SITE_URL,
              logo: `${SITE_URL}${brand.base}/icon-512.png`,
              image: `${SITE_URL}${brand.share}`,
              contactPoint: {
                "@type": "ContactPoint",
                telephone: settings.phone,
                contactType: "customer service",
                areaServed: "EG",
                availableLanguage: "Arabic",
              },
            },
            {
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: settings.siteName,
              url: SITE_URL,
              inLanguage: "ar",
              potentialAction: {
                "@type": "SearchAction",
                target: `${SITE_URL}/craftsmen?q={search_term_string}`,
                "query-input": "required name=search_term_string",
              },
            },
          ]}
        />
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
