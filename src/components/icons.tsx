/* حِرفتي icon system — the UI renders one consistent modern line-icon set
   (Lucide, 24×24 grid, rounded strokes) through the <Icon /> component.
   The legacy ICON_SVG path strings below are kept only so the same shapes
   can still be rasterised on <canvas> for the downloadable business cards
   and for the few brand glyphs (social networks) Lucide does not ship. */

import Image from "next/image";
import brand from "@/config/brand.json";
import {
  Anvil,
  ArrowLeft,
  ArrowRight,
  Ban,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  ChartColumn,
  Check,
  Clock,
  Command,
  Compass,
  Crown,
  Download,
  Droplets,
  ExternalLink,
  Eye,
  Flag,
  Hammer,
  HardHat,
  Heart,
  House,
  IdCard,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutGrid,
  Leaf,
  Lock,
  LogOut,
  Map,
  MapPin,
  Medal,
  Megaphone,
  Menu,
  MessageCircle,
  Mic,
  Moon,
  PaintRoller,
  Palette,
  Pencil,
  Phone,
  Plug,
  Plus,
  Quote,
  Radar,
  RefreshCw,
  Rocket,
  Scale,
  Scissors,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Tag,
  Toolbox,
  Trash2,
  TriangleAlert,
  Users,
  Video,
  Wallet,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

/** name → Lucide glyph. Anything missing falls back to the legacy paths. */
const LUCIDE_ICONS: Record<string, LucideIcon> = {
  alert: TriangleAlert,
  anvil: Anvil,
  arrowLeft: ArrowLeft,
  arrowRight: ArrowRight,
  ban: Ban,
  bell: Bell,
  briefcase: Briefcase,
  building: Building2,
  calendar: Calendar,
  camera: Camera,
  chart: ChartColumn,
  chat: MessageCircle,
  check: Check,
  clock: Clock,
  close: X,
  command: Command,
  compass: Compass,
  crown: Crown,
  download: Download,
  drop: Droplets,
  external: ExternalLink,
  eye: Eye,
  filter: SlidersHorizontal,
  flag: Flag,
  gear: Settings,
  grid: LayoutDashboard,
  hammer: Hammer,
  hardhat: HardHat,
  heart: Heart,
  home: House,
  idcard: IdCard,
  image: ImageIcon,
  leaf: Leaf,
  lock: Lock,
  logout: LogOut,
  map: Map,
  medal: Medal,
  megaphone: Megaphone,
  menu: Menu,
  mic: Mic,
  moon: Moon,
  palette: Palette,
  pencil: Pencil,
  phone: Phone,
  pin: MapPin,
  plug: Plug,
  plus: Plus,
  quote: Quote,
  radar: Radar,
  refresh: RefreshCw,
  rocket: Rocket,
  roller: PaintRoller,
  scale: Scale,
  scissors: Scissors,
  search: Search,
  send: Send,
  share: Share2,
  shield: ShieldCheck,
  snowflake: Snowflake,
  sparkles: Sparkles,
  star: Star,
  sun: Sun,
  tag: Tag,
  tile: LayoutGrid,
  tools: Toolbox,
  trash: Trash2,
  users: Users,
  video: Video,
  wallet: Wallet,
  wrench: Wrench,
  zap: Zap,
};

export const ICON_SVG: Record<string, string> = {
  plumbing: '<path d="M3 5h7v3h5a6 6 0 0 1 6 6v2h-5v-2a1 1 0 0 0-1-1H9v2H3z"/><path d="M10 8V4m-3 0h6m3 14h6M3 4v12"/>',
  /* ---- crafts & tools ---- */
  hammer:
    '<path d="M13.9 4.2 19.8 10.1a1.5 1.5 0 0 1 0 2.1l-1.7 1.7-8-8 1.7-1.7a1.5 1.5 0 0 1 2.1 0Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M13.9 4.2 19.8 10.1a1.5 1.5 0 0 1 0 2.1l-1.7 1.7-8-8 1.7-1.7a1.5 1.5 0 0 1 2.1 0Z"/><path d="m12.7 9.3-7.5 7.5a2.1 2.1 0 0 0 3 3l7.5-7.5"/>',
  wrench:
    '<circle cx="16.2" cy="7.8" r="4.4" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M15.7 3.7a4.6 4.6 0 0 0-4.2 6.3l-7.2 7.2a2.2 2.2 0 0 0 3.1 3.1l7.2-7.2a4.6 4.6 0 1 0 1.1-9.4Z"/>',
  drop:
    '<path d="M12 3.1c3.1 3.4 5.7 6.4 5.7 9.3a5.7 5.7 0 0 1-11.4 0c0-2.9 2.6-5.9 5.7-9.3Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M12 3.1c3.1 3.4 5.7 6.4 5.7 9.3a5.7 5.7 0 0 1-11.4 0c0-2.9 2.6-5.9 5.7-9.3Z"/><path d="M9.5 14.2a2.8 2.8 0 0 0 2.5 2.4"/>',
  plug:
    '<path d="M6.6 7.4h10.8v3.2a5.4 5.4 0 0 1-10.8 0Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M9 3.2v4.2M15 3.2v4.2"/><path d="M6.6 7.4h10.8v3.2a5.4 5.4 0 0 1-10.8 0Z"/><path d="M12 16v4.6"/>',
  snowflake:
    '<circle cx="12" cy="12" r="4.8" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M12 2.8v18.4M4.1 7.4l15.8 9.2M19.9 7.4 4.1 16.6"/><path d="m9.4 5.1 2.6 2.6 2.6-2.6M9.4 18.9l2.6-2.6 2.6 2.6"/>',
  roller:
    '<rect x="3.4" y="3.8" width="11.6" height="5.6" rx="1.6" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<rect x="3.4" y="3.8" width="11.6" height="5.6" rx="1.6"/><path d="M15 6.6h4.1a1.5 1.5 0 0 1 1.5 1.5v5.1a1.5 1.5 0 0 1-1.5 1.5H10a1.5 1.5 0 0 1-1.5-1.5V12"/><path d="M8.5 14.7v2.6a2.6 2.6 0 0 0 2.6 2.6h1.4"/>',
  scissors:
    '<circle cx="6.3" cy="6.3" r="2.6" fill="currentColor" fill-opacity="0.2" stroke="none"/><circle cx="6.3" cy="17.7" r="2.6" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<circle cx="6.3" cy="6.3" r="2.6"/><circle cx="6.3" cy="17.7" r="2.6"/><path d="M8.5 7.9 20 18.1M8.5 16.1 20 5.9"/>',
  anvil:
    '<path d="M7.6 5.2a1.2 1.2 0 0 1 1.2-1.1h11.5a1.1 1.1 0 0 1 1.1 1.2 6.8 6.8 0 0 1-6.8 6.4H8.8a1.2 1.2 0 0 1-1.2-1.2Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M7.6 5.2a1.2 1.2 0 0 1 1.2-1.1h11.5a1.1 1.1 0 0 1 1.1 1.2 6.8 6.8 0 0 1-6.8 6.4H8.8a1.2 1.2 0 0 1-1.2-1.2Z"/><path d="M7.6 8.9H5.4A2.6 2.6 0 0 1 2.8 6.3V5.6"/><path d="M9.8 11.7v4.4M14.2 11.7v4.4"/><path d="M5 20.4a3.4 3.4 0 0 1 3.4-3.4h7.2a3.4 3.4 0 0 1 3.4 3.4Z"/>',
  tile:
    '<rect x="3.6" y="3.6" width="7" height="7" rx="1.6" fill="currentColor" fill-opacity="0.22" stroke="none"/><rect x="13.4" y="13.4" width="7" height="7" rx="1.6" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<rect x="3.6" y="3.6" width="7" height="7" rx="1.6"/><rect x="13.4" y="3.6" width="7" height="7" rx="1.6"/><rect x="3.6" y="13.4" width="7" height="7" rx="1.6"/><rect x="13.4" y="13.4" width="7" height="7" rx="1.6"/>',
  sparkles:
    '<path d="M11.4 3.4 13.2 8.6 18.4 10.4 13.2 12.2 11.4 17.4 9.6 12.2 4.4 10.4 9.6 8.6Z" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<path d="M11.4 3.4 13.2 8.6 18.4 10.4 13.2 12.2 11.4 17.4 9.6 12.2 4.4 10.4 9.6 8.6Z"/><path d="m18.4 14.6.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z"/>',
  tools:
    '<rect x="2.8" y="8.4" width="18.4" height="11.4" rx="2.6" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<rect x="2.8" y="8.4" width="18.4" height="11.4" rx="2.6"/><path d="M8.6 8.4V6.8A1.8 1.8 0 0 1 10.4 5h3.2a1.8 1.8 0 0 1 1.8 1.8v1.6"/><path d="M2.8 13.2h18.4"/><path d="M10.4 13.2v2.6h3.2v-2.6"/>',
  leaf:
    '<path d="M20.2 3.8C10.9 3.8 5 8.6 5 15.5c0 2.6 1.3 4.7 3.5 4.7 6.3 0 11.7-6.2 11.7-16.4Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M20.2 3.8C10.9 3.8 5 8.6 5 15.5c0 2.6 1.3 4.7 3.5 4.7 6.3 0 11.7-6.2 11.7-16.4Z"/><path d="M4 20c1.8-4.6 4.8-7.7 9-9.5"/>',
  hardhat:
    '<path d="M2.8 16.2a9.2 9.2 0 0 1 18.4 0" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M2.8 16.2a9.2 9.2 0 0 1 18.4 0"/><path d="M9.4 9.8V6.4a1.8 1.8 0 0 1 1.8-1.8h1.6a1.8 1.8 0 0 1 1.8 1.8v3.4"/><path d="M2 19.4h20"/>',

  /* ---- trust & achievement ---- */
  shield:
    '<path d="M12 3 5.5 5.8v5.6c0 4.2 2.7 8 6.5 9.6 3.8-1.6 6.5-5.4 6.5-9.6V5.8Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12 3 5.5 5.8v5.6c0 4.2 2.7 8 6.5 9.6 3.8-1.6 6.5-5.4 6.5-9.6V5.8Z"/><path d="m9.2 11.8 2.1 2.1 3.9-3.9"/>',
  crown:
    '<path d="M4 17.6 2.8 7.9l4.7 3.2L12 5.4l4.5 5.7 4.7-3.2L20 17.6Z" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<path d="M4 17.6 2.8 7.9l4.7 3.2L12 5.4l4.5 5.7 4.7-3.2L20 17.6Z"/><path d="M4 17.6h16"/>',
  medal:
    '<circle cx="12" cy="14.9" r="5.2" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="m8.3 10.3-1.9-6.5h3.8L12 8.4l1.8-4.6h3.8l-1.9 6.5"/><circle cx="12" cy="14.9" r="5.2"/><path d="m12 12.5.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3Z"/>',
  zap:
    '<path d="M13.2 2.8 4.8 13.6h6.1l-.9 7.6 8.4-10.8h-6.1Z" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<path d="M13.2 2.8 4.8 13.6h6.1l-.9 7.6 8.4-10.8h-6.1Z"/>',
  star:
    '<path d="m12 3.3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.7l6.1-.9Z" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<path d="m12 3.3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.7l6.1-.9Z"/>',
  heart:
    '<path d="M12 20.3s-7.4-4.6-7.4-9.6A4.2 4.2 0 0 1 12 7.1a4.2 4.2 0 0 1 7.4 3.6c0 5-7.4 9.6-7.4 9.6Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M12 20.3s-7.4-4.6-7.4-9.6A4.2 4.2 0 0 1 12 7.1a4.2 4.2 0 0 1 7.4 3.6c0 5-7.4 9.6-7.4 9.6Z"/>',
  scale:
    '<path d="M6.8 7.6 4 13.2h5.6ZM17.2 7.6 14.4 13.2H20Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M12 3.6v16.8M7.4 20.4h9.2M3.8 7.6h16.4"/><path d="M6.8 7.6 4 13.2h5.6Z"/><path d="M17.2 7.6 14.4 13.2H20Z"/>',
  flag:
    '<path d="M5 4.6h11.6l-2 4 2 4H5Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M5 21V4"/><path d="M5 4.6h11.6l-2 4 2 4H5"/>',
  idcard:
    '<rect x="2.6" y="4.8" width="18.8" height="14.4" rx="2.6" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<rect x="2.6" y="4.8" width="18.8" height="14.4" rx="2.6"/><circle cx="8.4" cy="10.6" r="2.3"/><path d="M5 16.2c.6-1.8 1.9-2.7 3.4-2.7s2.8.9 3.4 2.7"/><path d="M14.6 9.6h4.2M14.6 13.2h4.2"/>',

  /* ---- contact & location ---- */
  phone:
    '<path d="M6.6 3.4h2.9l1.5 3.8-2 1.4a11.3 11.3 0 0 0 6.4 6.4l1.4-2 3.8 1.5v2.9a2.1 2.1 0 0 1-2.3 2.1A16.9 16.9 0 0 1 4.5 5.7a2.1 2.1 0 0 1 2.1-2.3Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M6.6 3.4h2.9l1.5 3.8-2 1.4a11.3 11.3 0 0 0 6.4 6.4l1.4-2 3.8 1.5v2.9a2.1 2.1 0 0 1-2.3 2.1A16.9 16.9 0 0 1 4.5 5.7a2.1 2.1 0 0 1 2.1-2.3Z"/>',
  whatsapp:
    '<path d="M3.6 20.4 4.9 16.5A7.7 7.7 0 1 1 8.2 19.8Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M3.6 20.4 4.9 16.5A7.7 7.7 0 1 1 8.2 19.8Z"/><path d="M9.1 8.6c.4-.5.8-.4 1.1-.4h.4c.2 0 .4.1.6.5l.6 1.5c.1.3 0 .5-.1.6l-.5.6c-.2.2-.2.3-.1.5a6.6 6.6 0 0 0 3 2.8c.3.1.4.1.6-.1l.5-.6c.2-.2.4-.3.6-.2l1.6.8c.3.1.4.3.4.5 0 1.2-.9 1.8-1.8 1.8a8.9 8.9 0 0 1-8.8-8.8c0-.9.6-1.5 1.4-1.5Z"/>',
  pin:
    '<path d="M12 21.2c4.2-4.5 6.6-7.6 6.6-10.4a6.6 6.6 0 1 0-13.2 0c0 2.8 2.4 5.9 6.6 10.4Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12 21.2c4.2-4.5 6.6-7.6 6.6-10.4a6.6 6.6 0 1 0-13.2 0c0 2.8 2.4 5.9 6.6 10.4Z"/><circle cx="12" cy="10.4" r="2.5"/>',
  compass:
    '<circle cx="12" cy="12" r="8.6" fill="currentColor" fill-opacity="0.14" stroke="none"/>' +
    '<circle cx="12" cy="12" r="8.6"/><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2Z" fill="currentColor" fill-opacity="0.22"/>',
  map:
    '<path d="m3.4 6.6 5.6-2.4 6 2.4 5.6-2.4v13.2l-5.6 2.4-6-2.4-5.6 2.4Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="m3.4 6.6 5.6-2.4 6 2.4 5.6-2.4v13.2l-5.6 2.4-6-2.4-5.6 2.4Z"/><path d="M9 4.2v13.2M15 6.6v13.2"/>',
  home:
    '<path d="M5.6 9v11.2h12.8V9L12 3.8Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M3.4 10.4 12 3.2l8.6 7.2"/><path d="M5.6 9v11.2h12.8V9"/><path d="M10 20.2v-5.6h4v5.6"/>',

  /* ---- actions ---- */
  search:
    '<circle cx="10.8" cy="10.8" r="6.6" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<circle cx="10.8" cy="10.8" r="6.6"/><path d="m15.6 15.6 4.6 4.6"/>',
  filter:
    '<path d="M3.6 5.6h16.8l-6.6 7.5v6.5l-3.6-1.8v-4.7Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M3.6 5.6h16.8l-6.6 7.5v6.5l-3.6-1.8v-4.7Z"/>',
  download: '<path d="M12 3.4v11.2"/><path d="m7.7 10.4 4.3 4.3 4.3-4.3"/><path d="M4.4 20.2h15.2"/>',
  share:
    '<circle cx="17.8" cy="5.6" r="2.5" fill="currentColor" fill-opacity="0.2" stroke="none"/><circle cx="6.2" cy="12" r="2.5" fill="currentColor" fill-opacity="0.2" stroke="none"/><circle cx="17.8" cy="18.4" r="2.5" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<circle cx="17.8" cy="5.6" r="2.5"/><circle cx="6.2" cy="12" r="2.5"/><circle cx="17.8" cy="18.4" r="2.5"/><path d="m8.4 10.8 7.2-3.9M8.4 13.2l7.2 3.9"/>',
  send:
    '<path d="M21 3 14.4 21l-4-7.4L3 9.6Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M21 3 10.4 13.6"/><path d="M21 3 14.4 21l-4-7.4L3 9.6Z"/>',
  check: '<path d="m5 12.6 4.6 4.6L19 7.4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6.2 6.2 11.6 11.6M17.8 6.2 6.2 17.8"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  external:
    '<path d="M13.6 3.6H20.4V10.4"/><path d="M20.4 3.6 11.6 12.4"/><path d="M18 14.2v4.6a2.2 2.2 0 0 1-2.2 2.2H5.4a2.2 2.2 0 0 1-2.2-2.2V8.4A2.2 2.2 0 0 1 5.4 6.2h4.4"/>',
  refresh: '<path d="M20.4 12a8.4 8.4 0 1 1-2.6-6.1"/><path d="M20.8 3.8v4.8H16"/>',
  logout:
    '<path d="M9.6 3.6H6a2.4 2.4 0 0 0-2.4 2.4v12a2.4 2.4 0 0 0 2.4 2.4h3.6"/><path d="M15.4 8.4 19 12l-3.6 3.6"/><path d="M19 12H9.2"/>',
  pencil:
    '<path d="M4 20.2h4.2L20.4 8a2.7 2.7 0 0 0-3.8-3.8L4.2 16.6Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M4 20.2h4.2L20.4 8a2.7 2.7 0 0 0-3.8-3.8L4.2 16.6Z"/><path d="m14.9 5.8 3.3 3.3"/>',
  trash:
    '<path d="m6.4 7 .9 12.5a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5L17.6 7Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M4.4 7h15.2"/><path d="M9.2 7V5.6A1.6 1.6 0 0 1 10.8 4h2.4a1.6 1.6 0 0 1 1.6 1.6V7"/><path d="m6.4 7 .9 12.5a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5L17.6 7"/><path d="M10.4 11v6M13.6 11v6"/>',
  lock:
    '<rect x="4.6" y="10" width="14.8" height="10.4" rx="2.6" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<rect x="4.6" y="10" width="14.8" height="10.4" rx="2.6"/><path d="M8.2 10V7.6a3.8 3.8 0 0 1 7.6 0V10"/>',
  ban: '<circle cx="12" cy="12" r="8.6"/><path d="m5.9 5.9 12.2 12.2"/>',
  eye:
    '<path d="M2.6 12S6.2 5.8 12 5.8 21.4 12 21.4 12 17.8 18.2 12 18.2 2.6 12 2.6 12Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M2.6 12S6.2 5.8 12 5.8 21.4 12 21.4 12 17.8 18.2 12 18.2 2.6 12 2.6 12Z"/><circle cx="12" cy="12" r="3.1"/>',
  alert:
    '<path d="M12 3.6 21.2 20H2.8Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12 3.6 21.2 20H2.8Z"/><path d="M12 9.4v4.6M12 17.2h.01"/>',

  /* ---- media & content ---- */
  camera:
    '<path d="M3.4 8.6h3.3L8.3 6h7.4l1.6 2.6h3.3a1.2 1.2 0 0 1 1.2 1.2v8.6a1.2 1.2 0 0 1-1.2 1.2H3.4a1.2 1.2 0 0 1-1.2-1.2V9.8a1.2 1.2 0 0 1 1.2-1.2Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M3.4 8.6h3.3L8.3 6h7.4l1.6 2.6h3.3a1.2 1.2 0 0 1 1.2 1.2v8.6a1.2 1.2 0 0 1-1.2 1.2H3.4a1.2 1.2 0 0 1-1.2-1.2V9.8a1.2 1.2 0 0 1 1.2-1.2Z"/><circle cx="12" cy="13.4" r="3.4"/>',
  image:
    '<rect x="3" y="4.4" width="18" height="15.2" rx="2.6" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<rect x="3" y="4.4" width="18" height="15.2" rx="2.6"/><circle cx="8.6" cy="10" r="1.7"/><path d="m3.8 17 5-4.4 3.9 3.3 3-2.6 5.5 4.7"/>',
  video:
    '<rect x="3" y="5.8" width="12.8" height="12.4" rx="2.6" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<rect x="3" y="5.8" width="12.8" height="12.4" rx="2.6"/><path d="m16.4 10.4 4.6-2.8v8.8l-4.6-2.8Z"/>',
  quote:
    '<path d="M9.2 6.4C6.4 8 4.8 10.2 4.8 13v4.4h5.8V12H7.8c0-1.5.7-2.7 2.1-3.6ZM19 6.4c-2.8 1.6-4.4 3.8-4.4 6.6v4.4h5.8V12h-2.8c0-1.5.7-2.7 2.1-3.6Z" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M9.2 6.4C6.4 8 4.8 10.2 4.8 13v4.4h5.8V12H7.8c0-1.5.7-2.7 2.1-3.6ZM19 6.4c-2.8 1.6-4.4 3.8-4.4 6.6v4.4h5.8V12h-2.8c0-1.5.7-2.7 2.1-3.6Z"/>',
  megaphone:
    '<path d="M3.4 10.4v3.2a2.2 2.2 0 0 0 2.2 2.2h2.1l5.9 4.1V4.3L7.7 8.4H5.6a2.2 2.2 0 0 0-2.2 2Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M3.4 10.4v3.2a2.2 2.2 0 0 0 2.2 2.2h2.1l5.9 4.1V4.3L7.7 8.4H5.6a2.2 2.2 0 0 0-2.2 2Z"/><path d="m18 9 2.2-1.4M18 12h2.6M18 15l2.2 1.4"/>',

  /* ---- business & data ---- */
  users:
    '<circle cx="9.2" cy="8" r="3.4" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<circle cx="9.2" cy="8" r="3.4"/><path d="M3.4 19.4c.5-3.1 2.8-5 5.8-5s5.3 1.9 5.8 5"/><path d="M16.2 5.2a3.3 3.3 0 0 1 0 5.9"/><path d="M17.2 14.6c2.1.5 3.4 2.2 3.7 4.3"/>',
  chart:
    '<rect x="5.4" y="11.2" width="3.6" height="6.2" rx="1.2" fill="currentColor" fill-opacity="0.2" stroke="none"/><rect x="10.6" y="6.6" width="3.6" height="10.8" rx="1.2" fill="currentColor" fill-opacity="0.26" stroke="none"/><rect x="15.8" y="13.4" width="3.6" height="4" rx="1.2" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<path d="M3.6 20.4h16.8"/><rect x="5.4" y="11.2" width="3.6" height="6.2" rx="1.2"/><rect x="10.6" y="6.6" width="3.6" height="10.8" rx="1.2"/><rect x="15.8" y="13.4" width="3.6" height="4" rx="1.2"/>',
  gear:
    '<circle cx="12" cy="12" r="6.2" fill="currentColor" fill-opacity="0.15" stroke="none"/>' +
    '<path d="M12.2 2.2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.8l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.8v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7v-.2a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/>',
  palette:
    '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.4 0 2-1 2-1.8 0-1.6-1.6-1.7-1.6-3 0-.9.7-1.7 1.8-1.7H16a4.5 4.5 0 0 0 4.5-4.5C20.5 6 16.7 3.5 12 3.5z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.4 0 2-1 2-1.8 0-1.6-1.6-1.7-1.6-3 0-.9.7-1.7 1.8-1.7H16a4.5 4.5 0 0 0 4.5-4.5C20.5 6 16.7 3.5 12 3.5z"/><circle cx="8" cy="9.5" r="1.1"/><circle cx="12" cy="7.5" r="1.1"/><circle cx="16" cy="9.5" r="1.1"/>',
  briefcase:
    '<rect x="3" y="6.8" width="18" height="13.4" rx="2.6" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<rect x="3" y="6.8" width="18" height="13.4" rx="2.6"/><path d="M8.4 6.8V5.4A1.6 1.6 0 0 1 10 3.8h4a1.6 1.6 0 0 1 1.6 1.6v1.4"/><path d="M3 12.6h18"/>',
  building:
    '<path d="M4 20.4V5.6A2 2 0 0 1 6 3.6h6.4a2 2 0 0 1 2 2v14.8" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M4 20.4V5.6A2 2 0 0 1 6 3.6h6.4a2 2 0 0 1 2 2v14.8"/><path d="M14.4 10h3.6a2 2 0 0 1 2 2v8.4"/><path d="M2.6 20.4h18.8"/><path d="M7.2 7.6h4M7.2 11.2h4M7.2 14.8h4"/>',
  wallet:
    '<rect x="3" y="6" width="18" height="13" rx="3" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.4h18"/><circle cx="17" cy="15" r="1.4"/>',
  chat:
    '<path d="M4.4 5.4h15.2a1.6 1.6 0 0 1 1.6 1.6v8.4a1.6 1.6 0 0 1-1.6 1.6h-7.8l-4.8 3.6v-3.6H4.4a1.6 1.6 0 0 1-1.6-1.6V7a1.6 1.6 0 0 1 1.6-1.6Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M4.4 5.4h15.2a1.6 1.6 0 0 1 1.6 1.6v8.4a1.6 1.6 0 0 1-1.6 1.6h-7.8l-4.8 3.6v-3.6H4.4a1.6 1.6 0 0 1-1.6-1.6V7a1.6 1.6 0 0 1 1.6-1.6Z"/>',
  tag:
    '<path d="M11.8 3.2H5.4A2.2 2.2 0 0 0 3.2 5.4v6.4l8.9 8.9a2.2 2.2 0 0 0 3.1 0l6.2-6.2a2.2 2.2 0 0 0 0-3.1Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M11.8 3.2H5.4A2.2 2.2 0 0 0 3.2 5.4v6.4l8.9 8.9a2.2 2.2 0 0 0 3.1 0l6.2-6.2a2.2 2.2 0 0 0 0-3.1Z"/><circle cx="7.6" cy="7.6" r="1.4"/>',
  clock:
    '<circle cx="12" cy="12" r="8.6" fill="currentColor" fill-opacity="0.15" stroke="none"/>' +
    '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.2 2"/>',
  calendar:
    '<rect x="3.4" y="5" width="17.2" height="15.4" rx="2.6" fill="currentColor" fill-opacity="0.15" stroke="none"/>' +
    '<rect x="3.4" y="5" width="17.2" height="15.4" rx="2.6"/><path d="M8 3.2v3.4M16 3.2v3.4M3.4 9.6h17.2"/>',
  bell:
    '<path d="M6 8.8a6 6 0 1 1 12 0c0 4.8 1.8 6.2 1.8 6.2H4.2S6 13.6 6 8.8Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M6 8.8a6 6 0 1 1 12 0c0 4.8 1.8 6.2 1.8 6.2H4.2S6 13.6 6 8.8Z"/><path d="M10 18.6a2 2 0 0 0 4 0"/>',
  grid:
    '<rect x="3.4" y="3.4" width="7.2" height="7.2" rx="2" fill="currentColor" fill-opacity="0.2" stroke="none"/><rect x="13.4" y="13.4" width="7.2" height="7.2" rx="2" fill="currentColor" fill-opacity="0.2" stroke="none"/>' +
    '<rect x="3.4" y="3.4" width="7.2" height="7.2" rx="2"/><rect x="13.4" y="3.4" width="7.2" height="7.2" rx="2"/><rect x="3.4" y="13.4" width="7.2" height="7.2" rx="2"/><rect x="13.4" y="13.4" width="7.2" height="7.2" rx="2"/>',
  rocket:
    '<path d="M12 2.6c2.9 1.9 4.8 5.2 4.8 9.1 0 2.3-.7 4.4-2 6.1H9.2a10.6 10.6 0 0 1-2-6.1c0-3.9 1.9-7.2 4.8-9.1Z" fill="currentColor" fill-opacity="0.18" stroke="none"/>' +
    '<path d="M12 2.6c2.9 1.9 4.8 5.2 4.8 9.1 0 2.3-.7 4.4-2 6.1H9.2a10.6 10.6 0 0 1-2-6.1c0-3.9 1.9-7.2 4.8-9.1Z"/><circle cx="12" cy="9.6" r="1.9"/><path d="M9.2 15.4 7.4 20.2l2.8-1.7M14.8 15.4l1.8 4.8-2.8-1.7"/>',

  /* ---- theme, voice & command ---- */
  sun:
    '<circle cx="12" cy="12" r="4.6" fill="currentColor" fill-opacity="0.25" stroke="none"/>' +
    '<circle cx="12" cy="12" r="4.4"/><path d="M12 2.4v2.4M12 19.2v2.4M2.4 12h2.4M19.2 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7"/>',
  moon:
    '<path d="M20.4 14.6A8.4 8.4 0 0 1 9.4 3.6a8.4 8.4 0 1 0 11 11Z" fill="currentColor" fill-opacity="0.24" stroke="none"/>' +
    '<path d="M20.4 14.6A8.4 8.4 0 0 1 9.4 3.6a8.4 8.4 0 1 0 11 11Z"/><path d="m17.5 4.5.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6Z"/>',
  mic:
    '<rect x="8.8" y="3.2" width="6.4" height="11" rx="3.2" fill="currentColor" fill-opacity="0.22" stroke="none"/>' +
    '<rect x="8.8" y="3.2" width="6.4" height="11" rx="3.2"/><path d="M5.4 11a6.6 6.6 0 0 0 13.2 0"/><path d="M12 17.6v3.2M8.8 20.8h6.4"/>',
  command:
    '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M9 9V6.5a2.5 2.5 0 1 0-2.5 2.5H9Zm0 0h6m-6 0v6m6-6V6.5a2.5 2.5 0 1 1 2.5 2.5H15Zm0 0v6m0 0h2.5a2.5 2.5 0 1 1-2.5 2.5V15Zm0 0H9m0 0v2.5A2.5 2.5 0 1 1 6.5 15H9Z"/>',
  radar:
    '<circle cx="12" cy="12" r="8.6" fill="currentColor" fill-opacity="0.14" stroke="none"/>' +
    '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><path d="m12 12 6-6"/>',

  /* ---- social ---- */
  facebook:
    '<g fill="currentColor" stroke="none"><path d="M13.8 21v-8.2h2.8l.4-3.3h-3.2V7.6c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.5H7.7v3.3h2.8V21z"/></g>',
  tiktok:
    '<g fill="currentColor" stroke="none"><path d="M16.6 3c.3 2.4 1.6 3.9 3.9 4.1v2.6c-1.5 0-2.9-.5-4-1.3v6.4c0 3.6-2.6 6.2-6.1 6.2A5.9 5.9 0 0 1 4.4 15c0-3.3 2.7-6 6.2-6 .3 0 .7 0 1 .1v2.7a3.4 3.4 0 0 0-1-.1 3.4 3.4 0 0 0 0 6.8c1.9 0 3.4-1.5 3.4-3.4V3z"/></g>',
  instagram:
    '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.8"/><path d="M16.8 7.2h.01"/>',
};

export type IconName = keyof typeof ICON_SVG;

export const CRAFT_ICON_THEMES: Record<
  string,
  { bg: string; text: string; ring: string }
> = {
  hammer: { bg: "bg-[#c8553d]/14", text: "text-[#c8553d]", ring: "border-[#c8553d]/30" },
  drop: { bg: "bg-[#1f6f6b]/14", text: "text-[#1f6f6b]", ring: "border-[#1f6f6b]/30" },
  plug: { bg: "bg-[#d99b3f]/18", text: "text-[#b8791e]", ring: "border-[#d99b3f]/35" },
  snowflake: { bg: "bg-[#2274a5]/14", text: "text-[#2274a5]", ring: "border-[#2274a5]/30" },
  roller: { bg: "bg-[#d1495b]/14", text: "text-[#c0394b]", ring: "border-[#d1495b]/30" },
  scissors: { bg: "bg-[#8e44ad]/14", text: "text-[#7d3c98]", ring: "border-[#8e44ad]/30" },
  anvil: { bg: "bg-[#4a4238]/14", text: "text-[#3a3228]", ring: "border-[#4a4238]/30" },
  wrench: { bg: "bg-[#2c5e4f]/14", text: "text-[#2c5e4f]", ring: "border-[#2c5e4f]/30" },
  tile: { bg: "bg-[#b5651d]/14", text: "text-[#9c5313]", ring: "border-[#b5651d]/30" },
  sparkles: { bg: "bg-[#4f6b52]/16", text: "text-[#3e5841]", ring: "border-[#4f6b52]/30" },
};

export function Icon({
  name,
  className,
  strokeWidth = 1.75,
  filled = false,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
  filled?: boolean;
}) {
  const LucideGlyph = LUCIDE_ICONS[name];
  if (LucideGlyph) {
    return (
      <LucideGlyph
        className={className}
        strokeWidth={strokeWidth}
        fill={filled ? "currentColor" : "none"}
        aria-hidden="true"
      />
    );
  }

  // Brand glyphs & canvas-era shapes keep the legacy path rendering.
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

/** Inline app mark (the same geometry as the PNG brand assets). */
export function Mark({ className = "", size = 40 }: { className?: string; size?: number }) {
  return <Image unoptimized src={brand.appIcon} width={size} height={size} className={`brand-app-mark ${className}`} alt="" draggable={false} />;
}

/** Brand lockup: our app icon + the "حِرفتي" Kufi wordmark (classic header style). */
export function Logo({ className = "", label = "حِرفتي", variant = "light" }: { className?: string; label?: string; variant?: "light" | "dark" }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Image
        unoptimized
        src={brand.appIcon}
        width={40}
        height={40}
        alt=""
        draggable={false}
        className="size-9 shrink-0 select-none rounded-xl shadow-soft sm:size-10"
      />
      <span
        className={`font-display text-[1.45rem] font-bold leading-none sm:text-[1.6rem] ${variant === "dark" ? "text-sand" : "text-ink"}`}
        style={{ fontFamily: '"Reem Kufi", serif' }}
      >
        {label}
      </span>
    </span>
  );
}
