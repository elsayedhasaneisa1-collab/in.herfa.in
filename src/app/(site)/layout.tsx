import type { ReactNode } from "react";
import { CompareFloatingBar } from "@/components/compare-bar";
import { LivePulse } from "@/components/live-pulse";
import { LocationConsent } from "@/components/location-consent";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <CompareFloatingBar />
      <LivePulse />
      <LocationConsent />
      <SiteFooter />
    </div>
  );
}
