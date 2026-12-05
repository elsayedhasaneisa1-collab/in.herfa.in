/* Precision-crafted Duotone SVG icon system (24x24) shared between React UI
   and the canvas PNG renderer. Each icon combines a soft duotone fill layer
   (fill="currentColor" fill-opacity="0.18" stroke="none") with crisp geometric
   strokes for depth and clarity at every size. */

export const ICON_SVG: Record<string, string> = {
  /* ------------------------------ CRAFTS & TOOLS ------------------------------ */
  hammer:
    '<path d="M13.5 4.5 19.5 10.5 16.2 13.8 10.2 7.8Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M11.2 12.8 4.3 19.7a1.8 1.8 0 0 1-2.5-2.5l6.9-6.9"/>' +
    '<path d="m10.2 7.8 3.3-3.3a2.2 2.2 0 0 1 3.1 0l2.9 2.9a2.2 2.2 0 0 1 0 3.1l-3.3 3.3Z"/>' +
    '<path d="M14.5 6.5c1.8-1.8 4.2-2 6-.5-1.5 1.8-1.3 4.2.5 6"/>' +
    '<path d="m8.5 10.5 5 5"/>',

  wrench:
    '<circle cx="16.5" cy="7.5" r="4.5" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M14.7 11.3 6.4 19.6a2.1 2.1 0 0 1-3-3l8.3-8.3a5.5 5.5 0 0 1 7.6-6.1l-3 3 2.4 2.4 3-3a5.5 5.5 0 0 1-6.1 7.6Z"/>' +
    '<circle cx="5.2" cy="18.8" r="0.8" fill="currentColor" stroke="none"/>',

  drop:
    '<path d="M12 3.2c3.8 4.5 6.5 8 6.5 11.3a6.5 6.5 0 1 1-13 0C5.5 11.2 8.2 7.7 12 3.2Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M12 3.2c3.8 4.5 6.5 8 6.5 11.3a6.5 6.5 0 1 1-13 0C5.5 11.2 8.2 7.7 12 3.2Z"/>' +
    '<path d="M9.2 14.8a3.2 3.2 0 0 0 2.8 2.7"/>',

  plug:
    '<path d="M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0v-3Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M9 3v5.5M15 3v5.5"/>' +
    '<path d="M5.5 8.5h13"/>' +
    '<path d="M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0v-3Z"/>' +
    '<path d="M12 17v4"/>' +
    '<path d="m11.2 11.2 1.8 1.3-1.4 1.8"/>',

  snowflake:
    '<circle cx="12" cy="12" r="5" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M12 2.5v19M2.5 12h19"/>' +
    '<path d="m5.3 5.3 13.4 13.4M18.7 5.3 5.3 18.7"/>' +
    '<path d="m9.5 4.5 2.5 2.5 2.5-2.5M9.5 19.5 12 17l2.5 2.5M4.5 9.5 7 12l-2.5 2.5M19.5 9.5 17 12l2.5 2.5"/>',

  roller:
    '<rect x="3.5" y="3.5" width="13" height="6" rx="2" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<rect x="3.5" y="3.5" width="13" height="6" rx="2"/>' +
    '<path d="M16.5 6.5h2A1.5 1.5 0 0 1 20 8v3.2a1.8 1.8 0 0 1-1.8 1.8H11a1.8 1.8 0 0 0-1.8 1.8V16"/>' +
    '<rect x="7.5" y="16" width="3.5" height="5" rx="1.2" fill="currentColor" fill-opacity="0.18"/>',

  scissors:
    '<circle cx="6.2" cy="6.5" r="2.8" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<circle cx="6.2" cy="17.5" r="2.8" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<circle cx="6.2" cy="6.5" r="2.8"/><circle cx="6.2" cy="17.5" r="2.8"/>' +
    '<path d="M8.6 8.1 20 18M8.6 15.9 20 6"/>' +
    '<circle cx="12.5" cy="12" r="1" fill="currentColor" stroke="none"/>',

  anvil:
    '<path d="M4 8.5h10.5a3.5 3.5 0 0 0 3.5-3.5h3v4.5a5 5 0 0 1-5 5h-2.5l2 5H6.5l2-5H6a3 3 0 0 1-3-3v-3Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M3 8.5h11.5A3.5 3.5 0 0 0 18 5h3v4.2a4.8 4.8 0 0 1-4.8 4.8H7a4 4 0 0 1-4-4V8.5Z"/>' +
    '<path d="m9.5 14-2 5.5M14.5 14l2 5.5M5 19.5h14"/>',

  tile:
    '<rect x="3.5" y="3.5" width="7.2" height="7.2" rx="1.8" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<rect x="13.3" y="13.3" width="7.2" height="7.2" rx="1.8" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<rect x="3.5" y="3.5" width="7.2" height="7.2" rx="1.8"/>' +
    '<rect x="13.3" y="3.5" width="7.2" height="7.2" rx="1.8"/>' +
    '<rect x="3.5" y="13.3" width="7.2" height="7.2" rx="1.8"/>' +
    '<rect x="13.3" y="13.3" width="7.2" height="7.2" rx="1.8"/>',

  sparkles:
    '<path d="m11.5 2.8 1.9 4.9 4.9 1.9-4.9 1.9-1.9 4.9-1.9-4.9-4.9-1.9 4.9-1.9Z" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<path d="m11.5 2.8 1.9 4.9 4.9 1.9-4.9 1.9-1.9 4.9-1.9-4.9-4.9-1.9 4.9-1.9Z"/>' +
    '<path d="m18.5 14.5.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9Z"/>' +
    '<path d="M5 17.5v3M3.5 19h3"/>',

  tools:
    '<circle cx="12" cy="12" r="7.5" fill="currentColor" fill-opacity="0.14" stroke="none"/>' +
    '<path d="m14.5 5 4.5 4.5-2.3 2.3-4.5-4.5Z" fill="currentColor" fill-opacity="0.25"/>' +
    '<path d="M13.2 8.3 5.2 16.3a2.1 2.1 0 0 0 3 3l8-8"/>' +
    '<path d="m6.5 6.5 3-3 3.5 3.5-2 2-3.5-3.5"/>' +
    '<path d="m14.8 14.8 3.7 3.7a1.8 1.8 0 0 0 2.5-2.5l-3.7-3.7"/>',

  leaf:
    '<path d="M19.5 4.5c0 8.5-5 13.5-11.5 13.5-1.6 0-3-.4-4-1.2C4 8.8 9 4.5 19.5 4.5Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M19.5 4.5c0 8.5-5 13.5-11.5 13.5-1.6 0-3-.4-4-1.2C4 8.8 9 4.5 19.5 4.5Z"/>' +
    '<path d="M4.2 19.8c2.2-4.8 6-7.8 11.3-9.3"/>',

  /* ------------------------------ TRUST & BADGES ------------------------------ */
  shield:
    '<path d="M12 2.8 4.8 5.8v5.6c0 4.6 3.1 8.6 7.2 9.9 4.1-1.3 7.2-5.3 7.2-9.9V5.8Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12 2.8 4.8 5.8v5.6c0 4.6 3.1 8.6 7.2 9.9 4.1-1.3 7.2-5.3 7.2-9.9V5.8Z"/>' +
    '<path d="m8.8 12.2 2.2 2.3 4.4-4.5"/>',

  crown:
    '<path d="M3.8 17.5h16.4l1.2-9.2-5.2 3.4L12 5.2 7.8 11.7 2.6 8.3Z" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<path d="M3.8 17.5h16.4l1.2-9.2-5.2 3.4L12 5.2 7.8 11.7 2.6 8.3Z"/>' +
    '<path d="M4 20.5h16"/>' +
    '<circle cx="12" cy="5" r="1" fill="currentColor" stroke="none"/>',

  medal:
    '<circle cx="12" cy="14.5" r="5.5" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M8.5 9.8 6.2 3.5h11.6l-2.3 6.3"/>' +
    '<circle cx="12" cy="14.5" r="5.5"/>' +
    '<path d="m12 11.8 1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3Z"/>',

  zap:
    '<path d="M13.2 2.5 4.8 13.2h6.4L10.2 21.5 19.2 10.8h-6.4Z" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<path d="M13.2 2.5 4.8 13.2h6.4L10.2 21.5 19.2 10.8h-6.4Z"/>',

  star:
    '<path d="m12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" fill="currentColor" fill-opacity="0.24" stroke="none"/>' +
    '<path d="m12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>',

  heart:
    '<path d="M12 20.2s-7.5-4.6-7.5-9.8a4.3 4.3 0 0 1 7.5-2.8 4.3 4.3 0 0 1 7.5 2.8c0 5.2-7.5 9.8-7.5 9.8Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M12 20.2s-7.5-4.6-7.5-9.8a4.3 4.3 0 0 1 7.5-2.8 4.3 4.3 0 0 1 7.5 2.8c0 5.2-7.5 9.8-7.5 9.8Z"/>',

  /* ------------------------------ CONTACT & LOCATION ------------------------------ */
  phone:
    '<path d="M6.2 3.5h3.2l1.4 4.1-2.1 1.6a11.5 11.5 0 0 0 5.5 5.5l1.6-2.1 4.1 1.4v3.2a2.2 2.2 0 0 1-2.4 2.2A16.8 16.8 0 0 1 4 5.9 2.2 2.2 0 0 1 6.2 3.5Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M6.2 3.5h3.2l1.4 4.1-2.1 1.6a11.5 11.5 0 0 0 5.5 5.5l1.6-2.1 4.1 1.4v3.2a2.2 2.2 0 0 1-2.4 2.2A16.8 16.8 0 0 1 4 5.9 2.2 2.2 0 0 1 6.2 3.5Z"/>',

  whatsapp:
    '<path d="M3.8 20.4 5.1 16.5a8.2 8.2 0 1 1 3.4 3.3Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M3.8 20.4 5.1 16.5a8.2 8.2 0 1 1 3.4 3.3Z"/>' +
    '<path d="M9.3 8.8c.3-.6.6-.6 1-.6h.5c.3 0 .5.1.7.6l.7 1.7c.1.3 0 .6-.2.8l-.5.5c-.2.2-.2.4 0 .7a6.6 6.6 0 0 0 3.1 2.7c.3.1.5 0 .7-.2l.5-.6c.2-.2.5-.3.8-.2l1.7.8c.3.2.5.4.5.7 0 1.2-.9 1.9-1.9 1.9-3.5 0-8.1-4.1-8.1-7.4 0-.9.5-1.4 1-1.4Z"/>',

  pin:
    '<path d="M12 21.2s7-5.8 7-11.2a7 7 0 1 0-14 0c0 5.4 7 11.2 7 11.2Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12 21.2s7-5.8 7-11.2a7 7 0 1 0-14 0c0 5.4 7 11.2 7 11.2Z"/>' +
    '<circle cx="12" cy="10" r="2.7"/>',

  compass:
    '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14" stroke="none"/>' +
    '<circle cx="12" cy="12" r="9"/>' +
    '<polygon points="16.4 7.6 14.2 14.2 7.6 16.4 9.8 9.8 16.4 7.6" fill="currentColor" fill-opacity="0.24"/>' +
    '<circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',

  /* ------------------------------ UI & NAVIGATION ------------------------------ */
  download:
    '<rect x="4" y="16.5" width="16" height="4" rx="1.5" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12 3.5v11.5"/><path d="m7.5 10.8 4.5 4.5 4.5-4.5"/>' +
    '<path d="M4 17.5v1.5A1.5 1.5 0 0 0 5.5 20.5h13a1.5 1.5 0 0 0 1.5-1.5v-1.5"/>',

  share:
    '<circle cx="18" cy="5.5" r="2.8" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<circle cx="6" cy="12" r="2.8" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<circle cx="18" cy="18.5" r="2.8" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/>' +
    '<path d="m8.4 10.7 7.2-3.9M8.4 13.3l7.2 3.9"/>',

  users:
    '<circle cx="9" cy="8" r="3.3" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<circle cx="9" cy="8" r="3.3"/>' +
    '<path d="M3.2 19.2c.7-3.2 2.9-5 5.8-5s5.1 1.8 5.8 5"/>' +
    '<path d="M15.8 5.3a3.1 3.1 0 0 1 0 5.8"/><path d="M17.2 14.5c2 .6 3.3 2.2 3.6 4.7"/>',

  chart:
    '<rect x="5" y="11" width="3.8" height="8.5" rx="1" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<rect x="10.2" y="6" width="3.8" height="13.5" rx="1" fill="currentColor" fill-opacity="0.28" stroke="none"/>' +
    '<rect x="15.4" y="9.5" width="3.8" height="10" rx="1" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M3.5 19.5h17"/>' +
    '<rect x="5" y="11" width="3.8" height="8.5" rx="1"/>' +
    '<rect x="10.2" y="6" width="3.8" height="13.5" rx="1"/>' +
    '<rect x="15.4" y="9.5" width="3.8" height="10" rx="1"/>',

  gear:
    '<circle cx="12" cy="12" r="6.5" fill="currentColor" fill-opacity="0.14" stroke="none"/>' +
    '<circle cx="12" cy="12" r="3.2"/>' +
    '<path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',

  palette:
    '<path d="M12 3.2a8.8 8.8 0 0 0 0 17.6c1.5 0 2.2-.9 2.2-1.8 0-1.4-1.4-1.7-1.4-2.9 0-1 .8-1.8 1.9-1.8h1.7a4.4 4.4 0 0 0 4.4-4.4C20.8 5.9 16.9 3.2 12 3.2Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12 3.2a8.8 8.8 0 0 0 0 17.6c1.5 0 2.2-.9 2.2-1.8 0-1.4-1.4-1.7-1.4-2.9 0-1 .8-1.8 1.9-1.8h1.7a4.4 4.4 0 0 0 4.4-4.4C20.8 5.9 16.9 3.2 12 3.2Z"/>' +
    '<circle cx="7.8" cy="10" r="1.2" fill="currentColor"/><circle cx="11.5" cy="7.5" r="1.2" fill="currentColor"/><circle cx="15.8" cy="9.5" r="1.2" fill="currentColor"/>',

  idcard:
    '<rect x="2.5" y="4.8" width="19" height="14.4" rx="2.8" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<rect x="2.5" y="4.8" width="19" height="14.4" rx="2.8"/>' +
    '<circle cx="8.5" cy="10.8" r="2.2"/>' +
    '<path d="M5.2 16.2c.6-1.7 1.8-2.6 3.3-2.6s2.7.9 3.3 2.6"/>' +
    '<path d="M14.2 9.8h4.3M14.2 13.2h3.2"/>',

  search:
    '<circle cx="11" cy="11" r="6.8" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<circle cx="11" cy="11" r="6.8"/>' +
    '<path d="m16 16 4.8 4.8"/>',

  eye:
    '<path d="M2.2 12S5.8 5.5 12 5.5 21.8 12 21.8 12 18.2 18.5 12 18.5 2.2 12 2.2 12Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M2.2 12S5.8 5.5 12 5.5 21.8 12 21.8 12 18.2 18.5 12 18.5 2.2 12 2.2 12Z"/>' +
    '<circle cx="12" cy="12" r="3"/>',

  filter:
    '<path d="M3.5 5h17l-6.6 7.6v6.2l-3.8-1.9v-4.3Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M3.5 5h17l-6.6 7.6v6.2l-3.8-1.9v-4.3Z"/>',

  camera:
    '<path d="M3.5 8.2h3.2L8.4 5.5h7.2l1.7 2.7h3.2a1.5 1.5 0 0 1 1.5 1.5v8.8a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5V9.7a1.5 1.5 0 0 1 1.5-1.5Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M3.5 8.2h3.2L8.4 5.5h7.2l1.7 2.7h3.2a1.5 1.5 0 0 1 1.5 1.5v8.8a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5V9.7a1.5 1.5 0 0 1 1.5-1.5Z"/>' +
    '<circle cx="12" cy="13.5" r="3.4"/>',

  quote:
    '<path d="M9.5 6.5C6.2 8 4.5 10.2 4.5 13.2v4.3h5.8v-5.3H7.8c0-1.7.8-3 2.4-4ZM19.2 6.5c-3.3 1.5-5 3.7-5 6.7v4.3H20v-5.3h-2.5c0-1.7.8-3 2.4-4Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M9.5 6.5C6.2 8 4.5 10.2 4.5 13.2v4.3h5.8v-5.3H7.8c0-1.7.8-3 2.4-4ZM19.2 6.5c-3.3 1.5-5 3.7-5 6.7v4.3H20v-5.3h-2.5c0-1.7.8-3 2.4-4Z"/>',

  menu: '<path d="M4 7h16M4 12h16M4 17h11"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  check: '<path d="m4.5 12.5 4.8 4.8L19.5 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',

  image:
    '<rect x="3" y="4.5" width="18" height="15" rx="2.8" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<rect x="3" y="4.5" width="18" height="15" rx="2.8"/>' +
    '<circle cx="8.5" cy="9.8" r="1.7"/>' +
    '<path d="m4 17.2 5.2-4.8 4 3.6 3-2.6 3.8 3.6"/>',

  video:
    '<rect x="2.8" y="6" width="13.2" height="12" rx="2.6" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<rect x="2.8" y="6" width="13.2" height="12" rx="2.6"/>' +
    '<path d="m16 10.2 5.2-3v9.6l-5.2-3Z" fill="currentColor" fill-opacity="0.22"/>',

  clock:
    '<circle cx="12" cy="12" r="8.8" fill="currentColor" fill-opacity="0.15" stroke="none"/>' +
    '<circle cx="12" cy="12" r="8.8"/>' +
    '<path d="M12 7.2V12l3.4 2.2"/>',

  calendar:
    '<rect x="3.5" y="5" width="17" height="15.5" rx="2.8" fill="currentColor" fill-opacity="0.15" stroke="none"/>' +
    '<rect x="3.5" y="5" width="17" height="15.5" rx="2.8"/>' +
    '<path d="M8 3.2v3.4M16 3.2v3.4M3.5 9.5h17"/>' +
    '<circle cx="8.5" cy="13.5" r="1" fill="currentColor" stroke="none"/>' +
    '<circle cx="12" cy="13.5" r="1" fill="currentColor" stroke="none"/>' +
    '<circle cx="15.5" cy="13.5" r="1" fill="currentColor" stroke="none"/>',

  briefcase:
    '<rect x="3" y="7" width="18" height="13" rx="2.6" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<rect x="3" y="7" width="18" height="13" rx="2.6"/>' +
    '<path d="M8.5 7V5.4A1.4 1.4 0 0 1 9.9 4h4.2a1.4 1.4 0 0 1 1.4 1.4V7"/>' +
    '<path d="M3 12.5h18"/>',

  building:
    '<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16"/>' +
    '<path d="M15 9h3a2 2 0 0 1 2 2v10"/><path d="M2 21h20"/>' +
    '<path d="M7.5 7h4M7.5 11h4M7.5 15h4"/>',

  chat:
    '<path d="M4.2 5h15.6A1.7 1.7 0 0 1 21.5 6.7v8.6a1.7 1.7 0 0 1-1.7 1.7h-8.3l-4.8 3.8V17H4.2a1.7 1.7 0 0 1-1.7-1.7V6.7A1.7 1.7 0 0 1 4.2 5Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M4.2 5h15.6A1.7 1.7 0 0 1 21.5 6.7v8.6a1.7 1.7 0 0 1-1.7 1.7h-8.3l-4.8 3.8V17H4.2a1.7 1.7 0 0 1-1.7-1.7V6.7A1.7 1.7 0 0 1 4.2 5Z"/>' +
    '<path d="M7.5 9.8h9M7.5 13h5.5"/>',

  lock:
    '<rect x="4.5" y="10" width="15" height="10.5" rx="2.6" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<rect x="4.5" y="10" width="15" height="10.5" rx="2.6"/>' +
    '<path d="M8 10V7.2a4 4 0 0 1 8 0V10"/><circle cx="12" cy="15.2" r="1.2" fill="currentColor" stroke="none"/>',

  ban:
    '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.14" stroke="none"/>' +
    '<circle cx="12" cy="12" r="9"/><path d="m5.7 5.7 12.6 12.6"/>',

  pencil:
    '<path d="M4 20h4.2L19.8 8.4a2.4 2.4 0 0 0-3.4-3.4L4.8 16.6Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M4 20h4.2L19.8 8.4a2.4 2.4 0 0 0-3.4-3.4L4.8 16.6Z"/>' +
    '<path d="m14.2 6.8 3.4 3.4"/>',

  trash:
    '<path d="M6.5 7l1 12.5A1.5 1.5 0 0 0 9 21h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M4.2 7h15.6"/><path d="M9 7V5.2A1.2 1.2 0 0 1 10.2 4h3.6A1.2 1.2 0 0 1 15 5.2V7"/>' +
    '<path d="M6.5 7l1 12.5A1.5 1.5 0 0 0 9 21h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7"/>' +
    '<path d="M10 11v5.5M14 11v5.5"/>',

  send:
    '<path d="M21 3 14.5 21l-4-7.5L3 9.5Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M21 3 10.5 13.5"/><path d="M21 3 14.5 21l-4-7.5L3 9.5Z"/>',

  bell:
    '<path d="M6 9a6 6 0 1 1 12 0c0 4.8 2 6.5 2 6.5H4S6 13.8 6 9Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M6 9a6 6 0 1 1 12 0c0 4.8 2 6.5 2 6.5H4S6 13.8 6 9Z"/>' +
    '<path d="M10 18.8a2.2 2.2 0 0 0 4 0"/>',

  flag:
    '<path d="M5 5h12.5l-2.4 4.2 2.4 4.2H5Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M5 21V4.5"/><path d="M5 5h12.5l-2.4 4.2 2.4 4.2H5"/>',

  scale:
    '<path d="M3.5 11.5h7a3.5 3.5 0 0 1-7 0ZM13.5 11.5h7a3.5 3.5 0 0 1-7 0Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M12 3v17.5M6 20.5h12M4.5 7h15"/>' +
    '<path d="m7 7-3.5 4.5h7ZM17 7l-3.5 4.5h7Z"/>' +
    '<path d="M3.5 11.5a3.5 3.5 0 0 0 7 0M13.5 11.5a3.5 3.5 0 0 0 7 0"/>',

  tag:
    '<path d="M12.2 3H5a2 2 0 0 0-2 2v7.2l8.4 8.4a2.2 2.2 0 0 0 3.1 0l5.1-5.1a2.2 2.2 0 0 0 0-3.1Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12.2 3H5a2 2 0 0 0-2 2v7.2l8.4 8.4a2.2 2.2 0 0 0 3.1 0l5.1-5.1a2.2 2.2 0 0 0 0-3.1Z"/>' +
    '<circle cx="7.5" cy="7.5" r="1.3" fill="currentColor" stroke="none"/>',

  megaphone:
    '<path d="M3 10.5v2.5A2 2 0 0 0 5 15h2.2l4.8 4v-5l7-3V5.5l-7-3v6H5a2 2 0 0 0-2 2Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M3 10.5v2.5A2 2 0 0 0 5 15h2.2l4.8 4v-5l7-3V5.5l-7-3v6H5a2 2 0 0 0-2 2Z"/>' +
    '<path d="M21 8.5a3.5 3.5 0 0 1 0 4.5"/>',

  /* ------------------------------ SOCIAL ------------------------------ */
  facebook:
    '<path d="M13.8 21v-8.2h2.8l.4-3.3h-3.2V7.6c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.5H7.7v3.3h2.8V21z"/>',
  tiktok:
    '<path d="M16.6 3c.3 2.4 1.6 3.9 3.9 4.1v2.6c-1.5 0-2.9-.5-4-1.3v6.4c0 3.6-2.6 6.2-6.1 6.2A5.9 5.9 0 0 1 4.4 15c0-3.3 2.7-6 6.2-6 .3 0 .7 0 1 .1v2.7a3.4 3.4 0 0 0-1-.1 3.4 3.4 0 0 0 0 6.8c1.9 0 3.4-1.5 3.4-3.4V3z"/>',
  instagram:
    '<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="currentColor" fill-opacity="0.15"/><circle cx="12" cy="12" r="3.8"/><circle cx="17" cy="7" r="1" fill="currentColor" stroke="none"/>',
};

export type IconName = keyof typeof ICON_SVG;

/** Distinct color themes per craft or icon key for rich visual medallions */
export const CRAFT_ICON_THEMES: Record<
  string,
  { bg: string; text: string; ring: string; glow: string }
> = {
  hammer: {
    bg: "bg-[#c8553d]/14",
    text: "text-[#c8553d]",
    ring: "border-[#c8553d]/30",
    glow: "from-[#c8553d]/25 to-transparent",
  },
  drop: {
    bg: "bg-[#1f6f6b]/14",
    text: "text-[#1f6f6b]",
    ring: "border-[#1f6f6b]/30",
    glow: "from-[#1f6f6b]/25 to-transparent",
  },
  plug: {
    bg: "bg-[#d99b3f]/18",
    text: "text-[#b8791e]",
    ring: "border-[#d99b3f]/35",
    glow: "from-[#d99b3f]/25 to-transparent",
  },
  snowflake: {
    bg: "bg-[#2274a5]/14",
    text: "text-[#2274a5]",
    ring: "border-[#2274a5]/30",
    glow: "from-[#2274a5]/25 to-transparent",
  },
  roller: {
    bg: "bg-[#d1495b]/14",
    text: "text-[#c0394b]",
    ring: "border-[#d1495b]/30",
    glow: "from-[#d1495b]/25 to-transparent",
  },
  scissors: {
    bg: "bg-[#8e44ad]/14",
    text: "text-[#7d3c98]",
    ring: "border-[#8e44ad]/30",
    glow: "from-[#8e44ad]/25 to-transparent",
  },
  anvil: {
    bg: "bg-[#4a4238]/14",
    text: "text-[#3a3228]",
    ring: "border-[#4a4238]/30",
    glow: "from-[#4a4238]/25 to-transparent",
  },
  wrench: {
    bg: "bg-[#2c5e4f]/14",
    text: "text-[#2c5e4f]",
    ring: "border-[#2c5e4f]/30",
    glow: "from-[#2c5e4f]/25 to-transparent",
  },
  tile: {
    bg: "bg-[#b5651d]/14",
    text: "text-[#9c5313]",
    ring: "border-[#b5651d]/30",
    glow: "from-[#b5651d]/25 to-transparent",
  },
  sparkles: {
    bg: "bg-[#4f6b52]/16",
    text: "text-[#3e5841]",
    ring: "border-[#4f6b52]/30",
    glow: "from-[#4f6b52]/25 to-transparent",
  },
};

export function Icon({
  name,
  className,
  strokeWidth = 1.85,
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

/** Elevated emblem badge for crafts & key UI features */
export function IconBadge({
  name,
  tone = "clay",
  size = "md",
  className = "",
}: {
  name: string;
  tone?: "clay" | "ink" | "teal" | "gold" | "olive" | "sand" | "auto";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClasses =
    size === "sm"
      ? "size-8 rounded-lg"
      : size === "lg"
        ? "size-13 rounded-2xl"
        : "size-10 rounded-xl";
  const iconSize = size === "sm" ? "size-4" : size === "lg" ? "size-6" : "size-5";

  if (tone === "auto" && CRAFT_ICON_THEMES[name]) {
    const theme = CRAFT_ICON_THEMES[name];
    return (
      <span
        className={`relative inline-grid shrink-0 place-items-center border ${sizeClasses} ${theme.bg} ${theme.text} ${theme.ring} shadow-2xs ${className}`}
      >
        <Icon name={name} className={iconSize} />
      </span>
    );
  }

  const toneClasses: Record<string, string> = {
    clay: "border-clay/25 bg-gradient-to-br from-clay/20 to-clay/5 text-clay",
    ink: "border-ink/15 bg-ink text-sand shadow-soft",
    teal: "border-teal/25 bg-gradient-to-br from-teal/20 to-teal/5 text-teal",
    gold: "border-gold/30 bg-gradient-to-br from-gold/25 to-gold/5 text-[#9a6715]",
    olive: "border-olive/25 bg-gradient-to-br from-olive/20 to-olive/5 text-olive",
    sand: "border-sand/25 bg-sand/12 text-sand backdrop-blur-sm",
  };

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center border ${sizeClasses} ${toneClasses[tone] ?? toneClasses.clay} ${className}`}
    >
      <Icon name={name} className={iconSize} />
    </span>
  );
}

/** Crisp vector + wordmark Logo component with modern geometric craft emblem */
export function Logo({
  className,
  label = "حِرفتي",
  variant = "light",
}: {
  className?: string;
  label?: string;
  variant?: "light" | "dark";
}) {
  const isDark = variant === "dark";
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className ?? ""}`}>
      <span
        className={`relative grid size-10 shrink-0 place-items-center rounded-2xl border shadow-soft transition-transform duration-300 hover:scale-105 ${
          isDark
            ? "border-sand/20 bg-gradient-to-br from-[#2a231b] to-[#17140f] text-sand"
            : "border-ink/15 bg-gradient-to-br from-[#262018] to-[#17140f] text-sand"
        }`}
      >
        <svg
          viewBox="0 0 28 28"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Duotone inner shield/octagon glow */}
          <path
            d="M14 3.5 22.5 7v7c0 5.4-3.6 9.6-8.5 11-4.9-1.4-8.5-5.6-8.5-11V7Z"
            fill="#e0714c"
            fillOpacity="0.22"
            stroke="none"
          />
          {/* Crossed master craftsman hammer & wrench */}
          <path d="M16.2 7.2 20.8 11.8 18.2 14.4 13.6 9.8Z" fill="#e0714c" stroke="#f7f2e8" />
          <path d="M14.5 13.5 7.8 20.2" stroke="#f7f2e8" strokeWidth="2.2" />
          <path d="M11.5 9.2a3.2 3.2 0 0 0-4.2 4.2l2.1-2.1 1.6 1.6-2.1 2.1a3.2 3.2 0 0 0 4.2-4.2" stroke="#d99b3f" />
          <circle cx="20.5" cy="7.5" r="1.6" fill="#d99b3f" stroke="none" />
        </svg>
        <span className="absolute -bottom-0.5 -left-0.5 size-2.5 rounded-full border-2 border-ink bg-clay" />
      </span>
      <span
        className={`font-display text-[1.6rem] font-bold tracking-tight leading-none ${
          isDark ? "text-sand" : "text-ink"
        }`}
      >
        {label}
      </span>
    </span>
  );
}
