import Link from "next/link";
import type { ReactNode } from "react";
import brand from "@/config/brand.json";

/**
 * Shared, identity-consistent layout for 404 / offline / error screens:
 * illustration + Kufi headline + clear next steps. Works in server & client trees.
 */
export function StatePage({
  image,
  imageAlt,
  badge,
  title,
  description,
  actions,
  children,
  footnote,
}: {
  image: string;
  imageAlt: string;
  badge: string;
  title: ReactNode;
  description: ReactNode;
  actions: ReactNode;
  children?: ReactNode;
  footnote?: ReactNode;
}) {
  return (
    <main className="grain relative isolate flex min-h-[100svh] flex-col overflow-x-hidden bg-sand">
      <div className="pointer-events-none absolute -top-40 right-[-12%] -z-10 size-[34rem] rounded-full bg-clay/14 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-18%] left-[-10%] -z-10 size-[28rem] rounded-full bg-teal/10 blur-[120px]" />

      <header className="shell flex items-center justify-between py-5">
        <Link href="/" className="inline-flex items-center gap-2" aria-label="حِرفتي — الرئيسية">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={brand.appIcon} alt="" width={36} height={36} className="size-9 rounded-xl shadow-soft" />
          <span className="font-display text-2xl leading-none" style={{ fontFamily: '"Reem Kufi", serif' }}>
            حِرفتي
          </span>
        </Link>
        <Link href="/craftsmen" className="btn btn-outline rounded-full px-4 py-2 text-xs">
          دليل الحرفيين
        </Link>
      </header>

      <div className="shell grid flex-1 items-center gap-8 pb-14 pt-2 [&>*]:min-w-0 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="relative order-1 mx-auto w-full max-w-xl lg:order-2">
          <div className="absolute inset-x-6 bottom-2 -z-10 h-10 rounded-full bg-ink/10 blur-2xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={imageAlt}
            width={1000}
            height={667}
            className="state-illustration h-auto w-full select-none rounded-[2rem] border border-ink/10 bg-[#f7f2e8] shadow-pop"
            draggable={false}
          />
        </div>

        <div className="order-2 text-center lg:order-1 lg:text-right">
          <span className="inline-flex items-center gap-2 rounded-full border border-clay/25 bg-clay/10 px-3.5 py-1.5 text-xs font-bold text-clay">
            <span className="size-1.5 rounded-full bg-clay" />
            {badge}
          </span>
          <h1 className="mt-4 text-4xl leading-[1.2] sm:text-5xl lg:text-[3.4rem]">{title}</h1>
          <p className="mx-auto mt-4 max-w-xl text-[17px] leading-9 text-ink-2 lg:mx-0">{description}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">{actions}</div>
          {children ? <div className="mt-8">{children}</div> : null}
          {footnote ? <div className="mt-8 text-xs text-ink-3">{footnote}</div> : null}
        </div>
      </div>
    </main>
  );
}
