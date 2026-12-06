# Product
<!-- impeccable:product-schema 1 -->

## Platform
web

## Users
- **Customers (العملاء)** in Egypt looking for a trustworthy craftsman (carpenter, plumber, electrician, painter, AC technician, tiler, metalworker, tailor, appliance repair, cleaning) near them — often on a phone, often with an urgent household problem.
- **Craftsmen and maintenance companies (الحرفيون وشركات الصيانة)** who want customers in their governorate/city, a public profile, a shareable business card, and a way to answer service requests with quotes.
- **Workspace team members** invited by a craftsman/company with granular permissions.
- **Platform owners and staff (المالك والمدراء والمشرفون)** who activate accounts, verify identities, moderate reviews/reports, manage plans, payments, ads, taxonomy and site settings.

## Product Purpose
حِرفتي is a directory and marketplace for Egyptian craftsmen: customers search by craft, governorate and city, compare craftsmen (rating, experience, price-from, distance), contact them directly or post a service request and receive competing quotes. Success means a customer finds and books a suitable craftsman quickly, and a craftsman receives real work through the platform.

## Positioning
Every profile is tied to a reviewed account (account activation is separate from identity verification), reviews come from signed-in customers, and requests produce comparable quotes — a curated, verifiable local marketplace rather than an open classifieds board.

## Operating Context
- Mobile-first usage in Egyptian Arabic, RTL, often on shared/carrier-NAT connections; installable PWA with Web Push notifications.
- Location model: all 27 governorates → city → optional free-text place details.
- Craftsmen download a business card (PNG) with a real QR code linking to `<domain>/c/<slug>`.
- Payments are manual transfers reviewed by the owner (receipt upload), subscriptions unlock plan features.

## Capabilities and Constraints
- Next.js App Router + PostgreSQL (Supabase in production) via Drizzle; owners are created only through Supabase SQL scripts (`supabase/create-owner.sql`, `add-owner.sql`, `remove-owner.sql`).
- One active session per account; subscription tier (free/paid/plan name) is visible only to the account owner.
- Strong public caching with tag invalidation; public pages must stay usable when the database is slow.
- Craft catalogue is file-based (`src/config/crafts.json`); governorates/cities in `src/config/egypt.json`.

## Brand Commitments
- Name and wordmark: **حِرفتي**; brand identity assets in `public/brand/identity-*`.
- Voice: friendly Egyptian colloquial Arabic (e.g. «لاقي حرفي شاطر؟ لقيناهولك»), direct and practical.
- Developer credit `<Developed by ="EL-sayed Hasan™" andPowerd=true/>` is fixed in code on the public footer and dashboard pages.

## Evidence on Hand
- Real craft photography in `public/images/crafts`, gallery samples in `public/images/gallery`, state illustrations in `public/images/states`.
- No real testimonials, customer logos, press or published statistics are bundled: platform numbers shown in the UI come from the live database only. Do not fabricate reviews, counts or claims.

## Product Principles
1. Trust before reach: verified, reviewed accounts over volume.
2. Phone-first and fast: every core task works one-handed on a small screen and a weak connection.
3. Local and concrete: governorate, city, real prices and real work photos beat generic copy.
4. Private by default: plan tiers, exact coordinates and contact data are shown only to whom they belong.

## Accessibility & Inclusion
Arabic RTL throughout; WCAG AA contrast for text; usable at 320px width; keyboard focus visible; no reliance on hover.
