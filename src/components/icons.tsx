/* Hand drawn SVG icon set (24x24, stroke based) shared between React and the
   canvas PNG renderer. Keeping them as raw markup lets the canvas renderer
   rasterise the very same shapes. */

export const ICON_SVG: Record<string, string> = {
  hammer:
    '<path d="M3.5 20.5 12 12"/><path d="m10.5 8.5 3-3 6 6-3 3z"/><path d="m13.5 11.5 4 4"/>',
  wrench:
    '<path d="M20.5 6.2A4.6 4.6 0 0 1 14 10.5L6 18.6a2.1 2.1 0 1 1-3-3l8.1-8.1A4.6 4.6 0 0 1 5.8 2.4l1.1 3.5 2.9 1z"/>',
  drop: '<path d="M12 3.5s5.5 6 5.5 9.6A5.5 5.5 0 0 1 12 18.5a5.5 5.5 0 0 1-5.5-5.4C6.5 9.5 12 3.5 12 3.5z"/>',
  plug: '<path d="M9 3v5M15 3v5"/><path d="M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0z"/><path d="M12 17v4"/>',
  snowflake:
    '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="m12 6 2-2m-2 2-2-2M12 18l2 2m-2-2-2 2M6.6 9.2 4 8.2m2.6 1-.4-2.7M17.4 14.8 20 15.8m-2.6-1 .4 2.7"/>',
  roller:
    '<rect x="4" y="4" width="11" height="5" rx="1.5"/><path d="M15 6.5h4.5A1.5 1.5 0 0 1 21 8v6a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 14v-4"/><path d="M6.5 14v3a3 3 0 0 0 3 3H12"/>',
  scissors:
    '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5 20 17M8 16.5 20 7"/>',
  anvil: '<path d="M3 8h8a4 4 0 0 0 4-4h3v5a5 5 0 0 1-5 5h-4l-4 6H3l3-6H3z"/>',
  tile: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
  sparkles:
    '<path d="m12 3 1.7 4.6L18 9.3l-4.3 1.7L12 15.5l-1.7-4.5L6 9.3l4.3-1.7z"/><path d="m18.5 15 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  tools:
    '<path d="M14 4.5 19.5 10 17 12.5 11.5 7z"/><path d="M12.5 8.5 4 17a2 2 0 1 0 2.8 2.8l8.5-8.5"/><path d="m15.5 5.5 3 3"/>',
  leaf: '<path d="M20 4c0 9-5.5 14-12 14-1.5 0-3-.4-4-1.2C4 9 9 4 20 4z"/><path d="M4 20c2-5 6-8 11-9"/>',
  shield: '<path d="M12 3 5 6v5.5c0 4.3 2.9 8.2 7 9.5 4.1-1.3 7-5.2 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  crown: '<path d="M4 18h16l1-9-5 3-4-6-4 6-5-3z"/><path d="M4 21h16"/>',
  medal:
    '<circle cx="12" cy="15" r="5"/><path d="m8.6 10.4-2.1-6.4h11l-2.1 6.4"/><path d="m12 12.6 1.1 2.3 2.5.3-1.8 1.7.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.7 2.5-.3z"/>',
  zap: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>',
  star: '<path d="m12 3.5 2.6 5.6 6 .7-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.8l6-.7z"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.2A4 4 0 0 1 12 7.5a4 4 0 0 1 7 3.3C19 15.6 12 20 12 20z"/>',
  phone:
    '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5z"/>',
  whatsapp:
    '<path d="M4 20.5 5.2 16.7A7.6 7.6 0 1 1 8.4 19.9z"/><path d="M9.4 9.1c.3-.7.7-.7 1.1-.7h.5c.2 0 .5 0 .7.6l.7 1.8c.1.3 0 .5-.2.7l-.5.6c-.2.2-.2.4-.1.6a6.8 6.8 0 0 0 3.2 2.9c.3.1.5 0 .6-.1l.6-.7c.2-.2.4-.3.7-.2l1.8.9c.3.1.5.3.5.6 0 1.3-1 1.9-2 1.9A9.3 9.3 0 0 1 7.6 10.7c0-1 .7-1.6 1.3-1.6z"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>',
  download: '<path d="M12 3v12"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4 20h16"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.3 10.8 7.4-3.9M8.3 13.2l7.4 3.9"/>',
  users:
    '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8S14 16 14.6 19"/><path d="M16 5.6a3 3 0 0 1 0 5.6"/><path d="M17 14.7c2 .6 3.3 2.2 3.6 4.3"/>',
  chart: '<path d="M4 20h16"/><rect x="5.5" y="11" width="3.5" height="6"/><rect x="11.5" y="7" width="3.5" height="10"/><rect x="17" y="13" width="2.5" height="4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18"/>',
  palette:
    '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.4 0 2-1 2-1.8 0-1.6-1.6-1.7-1.6-3 0-.9.7-1.7 1.8-1.7H16a4.5 4.5 0 0 0 4.5-4.5C20.5 6 16.7 3.5 12 3.5z"/><circle cx="8" cy="9.5" r="1.1"/><circle cx="12" cy="7.5" r="1.1"/><circle cx="16" cy="9.5" r="1.1"/>',
  idcard:
    '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2.2"/><path d="M5 16c.6-1.7 1.9-2.5 3.5-2.5S11.4 14.3 12 16"/><path d="M14.5 10h4M14.5 13.5h4"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  filter: '<path d="M3.5 5.5h17l-6.5 7.5V20l-4-2v-5z"/>',
  camera:
    '<path d="M3.5 8.5h3.2L8.3 6h7.4l1.6 2.5h3.2a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-16a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.4"/>',
  quote:
    '<path d="M9 6.5C6 8 4.5 10.2 4.5 13v4.5h6V12H8c0-1.6.7-2.8 2.2-3.8zM19 6.5c-3 1.5-4.5 3.7-4.5 6.5v4.5h6V12h-2.5c0-1.6.7-2.8 2.2-3.8z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  image:
    '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
  video:
    '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10 5-3v10l-5-3z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  calendar:
    '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3.5V6.5M16 3.5V6.5M3.5 9.5h17"/>',
  briefcase:
    '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7"/><path d="M3 12.5h18"/>',
  building:
    '<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16"/><path d="M15 9h3a2 2 0 0 1 2 2v10"/><path d="M2 21h20"/><path d="M8 7h3M8 11h3M8 15h3"/>',
  chat: '<path d="M4 5.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/>',
  lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  pencil: '<path d="M4 20h4L20 8a2.5 2.5 0 0 0-3.5-3.5L4 16.5z"/><path d="m14.5 6.5 3.5 3.5"/>',
  trash:
    '<path d="M4.5 7h15"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M6.5 7l1 12.5A1.5 1.5 0 0 0 9 21h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7"/>',
  send: '<path d="M21 3 10.5 13.5"/><path d="M21 3 14.5 21l-4-7.5L3 9.5z"/>',
  bell: '<path d="M6 8.5a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5"/><path d="M10 18.5a2 2 0 0 0 4 0"/>',
  flag: '<path d="M5 21V4.5"/><path d="M5 5h12l-2.2 4L17 13H5"/>',
  scale: '<path d="M12 3v18M5 21h14M4 8l4-3h8l4 3"/><path d="M4 8c0 3 2 4.5 4 4.5S12 11 12 8"/><path d="M12 8c0 3 2 4.5 4 4.5S20 11 20 8"/>',
  tag: '<path d="M12 3H5a2 2 0 0 0-2 2v7l8.5 8.5a2 2 0 0 0 2.8 0l5.2-5.2a2 2 0 0 0 0-2.8z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
  megaphone:
    '<path d="M3 11v2a2 2 0 0 0 2 2h2l5 4v-5l7-3V6l-7-3v4H5a2 2 0 0 0-2 2z"/>',
  facebook:
    '<path d="M13.8 21v-8.2h2.8l.4-3.3h-3.2V7.6c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.5H7.7v3.3h2.8V21z"/>',
  tiktok:
    '<path d="M16.6 3c.3 2.4 1.6 3.9 3.9 4.1v2.6c-1.5 0-2.9-.5-4-1.3v6.4c0 3.6-2.6 6.2-6.1 6.2A5.9 5.9 0 0 1 4.4 15c0-3.3 2.7-6 6.2-6 .3 0 .7 0 1 .1v2.7a3.4 3.4 0 0 0-1-.1 3.4 3.4 0 0 0 0 6.8c1.9 0 3.4-1.5 3.4-3.4V3z"/>',
  instagram:
    '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.8"/><path d="M16.8 7.2h.01"/>',
};

export type IconName = keyof typeof ICON_SVG;

export function Icon({
  name,
  className,
  strokeWidth = 1.7,
  filled = false,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
  filled?: boolean;
}) {
  const markup = ICON_SVG[name] ?? ICON_SVG.tools;
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

/** Single professional PNG containing the mark + the wordmark (RTL). */
export function Logo({
  className,
  label = "حِرفتي",
  variant = "light",
}: {
  className?: string;
  label?: string;
  variant?: "light" | "dark";
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={variant === "dark" ? "/brand/logo-light.png" : "/brand/logo.png"}
      alt={label}
      width={465}
      height={164}
      className={`h-10 w-auto select-none ${className ?? ""}`}
      draggable={false}
    />
  );
}
