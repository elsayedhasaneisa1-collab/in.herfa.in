---
name: حِرفتي
description: Warm, workshop-inspired Arabic marketplace for Egyptian craftsmen — sand surfaces, ink text, terracotta action.
colors:
  ink: "#17140f"
  ink-2: "#2a241c"
  ink-3: "#57503f"
  sand: "#f7f2e8"
  sand-2: "#efe7d8"
  sand-3: "#e2d6c0"
  surface-card: "#fffdf8"
  clay: "#b84a32"
  clay-deep: "#9f3e29"
  clay-2: "#e0714c"
  olive: "#4f6b52"
  teal: "#1f6f6b"
  gold: "#d99b3f"
  on-clay: "#fff7f0"
  placeholder: "#756e62"
  white: "#ffffff"
# Derived tints of the palette above (never new hues): highlights, rings and scrims.
tints:
  card-highlight: "rgba(255, 255, 255, 0.5)"
  button-highlight: "rgba(255, 255, 255, 0.16)"
  button-highlight-soft: "rgba(255, 255, 255, 0.08)"
  focus-ring: "rgba(184, 74, 50, 0.14)"
  orb-clay: "rgba(184, 74, 50, 0.3)"
  orb-gold: "rgba(240, 179, 75, 0.4)"
typography:
  display:
    fontFamily: "Reem Kufi, IBM Plex Sans Arabic, serif"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "normal"
  headline:
    fontFamily: "IBM Plex Sans Arabic, Tajawal, system-ui, sans-serif"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "normal"
  body:
    fontFamily: "IBM Plex Sans Arabic, Tajawal, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.9
  label:
    fontFamily: "IBM Plex Sans Arabic, system-ui, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 600
  # chips, badges, table metadata, timestamps — the smallest step in use across the product
  micro:
    fontFamily: "IBM Plex Sans Arabic, system-ui, sans-serif"
    fontSize: "0.6875rem"   # 11px
    fontWeight: 600
    lineHeight: 1.6
    numeric: "tabular-nums"
  # component roles — buttons, inputs and stickers keep their own step
  control:
    fontSize: "0.95rem"     # .btn
    fontWeight: 600
    lineHeight: 1.5
  field:
    fontSize: "1rem"        # .input — 16px so iOS Safari never zooms on focus
    lineHeight: 1.7
  sticker:
    fontSize: "0.9rem"
    fontWeight: 600
  drawer-nav:
    fontSize: "0.9375rem"   # 15px, side-drawer items
    fontWeight: 600
  # the logo wordmark (Reem Kufi) keeps its own deliberate size, one step down on phones
  brand-wordmark:
    fontFamily: "Reem Kufi, serif"
    fontSize: "1.6rem"      # text-xl (1.25rem) below sm, 1.6rem from sm up
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "normal"
  display-hero-xl:
    fontSize: "4.5rem"      # hero headline at lg (text-7xl); 3rem (text-5xl) on phones
    fontWeight: 700
    lineHeight: 1.14
    letterSpacing: "normal"
  display-hero:
    fontSize: "clamp(2.6rem, 6vw, 4.1rem)"
    lineHeight: 1.15
rounded:
  input: "0.7rem"
  button: "0.8rem"
  card: "1.15rem"
  pill: "999px"
  hairline: "2px"       # hamburger lines and rules
  focus-ring: "6px"     # :focus-visible outline radius
spacing:
  shell-max: "78rem"
  shell-gutter: "clamp(1.1rem, 4vw, 2.25rem)"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sand}"
    rounded: "{rounded.button}"
    padding: "0.68rem 1.3rem"
  button-primary-hover:
    backgroundColor: "{colors.clay}"
    textColor: "{colors.on-clay}"
  button-clay:
    backgroundColor: "{colors.clay}"
    textColor: "{colors.on-clay}"
    rounded: "{rounded.button}"
    padding: "0.68rem 1.3rem"
  button-clay-hover:
    backgroundColor: "{colors.clay-deep}"
  card:
    backgroundColor: "{colors.surface-card}"
    rounded: "{rounded.card}"
  input:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.input}"
---

## Overview
A warm, tactile workshop world: sand paper-like surfaces, near-black ink, one terracotta action colour, and real photographs of craft work. Arabic RTL, Egyptian colloquial voice. Public pages persuade (find and contact a craftsman fast); the dashboard operates (dense, consistent, scannable). Tokens live in `src/app/globals.css` (`@theme` and `:root`, dark theme under `html[data-theme="dark"]`).

## Colors
- **Ink** (`ink`, `ink-2`, `ink-3`) carries text; `ink-3` is the lowest text tier (7:1 on sand).
- **Sand** (`sand`, `sand-2`, `sand-3`) is the page and band background; `surface-card` lifts cards and inputs.
- **Clay** is the single action/brand accent: primary CTA fills, active states, links. `#b84a32` keeps light text at 4.9:1 and clay text on sand at 4.6:1; hover deepens to `#9f3e29`. `clay-2` is decorative only (never behind text).
- **Olive / teal / gold** are semantic tints (verified/success, nearby/info, rating/plan) used as flat `/10–/15` tints with their own text colour — never gradients.
- Text over arbitrary accents (plan badges) goes through `contrastText()` in `src/lib/security.ts`, which picks the higher-contrast ink.
- Dark theme mirrors every role (`clay` → `#e56b4e`).

## Typography
- **Display — Reem Kufi**: page titles (`h1`) and the wordmark only. It is the brand voice; never on section headings, card titles, labels or numbers.
- **Headline/Body/Label — IBM Plex Sans Arabic**: `h2–h4`, card titles, UI, body. Tajawal is a selectable card/site option, not a page default.
- Body 17px / 1.9 leading; headings 1.4; no letter-spacing on Arabic (connected script) — Latin fragments marked `dir="ltr"` may keep tracking.
- `text-wrap: balance` on headings, `pretty` on paragraphs; tabular lining numerals for prices, counts, dates and chips.

## Layout
- `.shell`: max 78rem with fluid gutters; content must never overflow at 320px (`.grid > *` may shrink; html/body clip as a last resort).
- Mobile-first: header shows logo, search, account/CTA and the side-drawer menu; the full site map lives in the drawer on all sizes.
- Dashboard: sidebar on desktop, horizontally scrollable section nav on phones.

## Elevation & Depth
Two-layer shadows only (`--shadow-soft`, `--shadow-pop`): a 1–2px contact line plus a soft, offset cast. No zero-offset coloured glows, no hard offset block shadows.

## Shapes
Rounded but not bubbly: inputs 0.7rem, buttons 0.8rem, cards 1.15rem, chips/pills fully round. One border weight (1px subtle) on cards and inputs.

## Components
- Buttons: `.btn-primary` (ink → clay on hover), `.btn-clay` (clay → clay-deep), `.btn-outline`, `.btn-ghost`; visible `:focus-visible` ring.
- `.card`: surface-card + subtle border + soft shadow. Cards are never nested; inner groups use a flat sand tint.
- `.chip`: pill labels with tabular numerals. `IconBadge` tones are flat tints with a matching stroke icon from `src/components/icons.tsx`.
- Business card (`BusinessCard`, `card-download.tsx`): craftsman-customisable palette/pattern/font; the QR is always dark-on-white and encodes `<domain>/c/<slug>`.

## Do's and Don'ts
- **Do** let headings speak alone — no eyebrow/kicker labels above them.
- **Do** use the drawn icon set; **don't** use emoji as icons in UI chrome (message text shared to WhatsApp may keep emoji).
- **Do** keep one authored motion moment per view; **don't** add perpetual float/bounce on decorative chips.
- **Don't** use gradient text, gradient icon tiles, decorative glass blur, tilted stickers or one-sided accent borders.
- **Don't** put light text on mid-tone accents without `contrastText()`; placeholders use `#756e62` (4.9:1).
- **Don't** fabricate testimonials, counts or claims — UI numbers come from the database.
