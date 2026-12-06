import qrcode from "qrcode-generator";
import { SITE_URL } from "@/lib/site-url";

/** Short profile link encoded in card QR codes (redirects to /craftsmen/<slug>). */
export function cardQrUrl(slug: string) {
  return `${SITE_URL}/c/${encodeURIComponent(slug || "")}`;
}

const memo = new Map<string, boolean[][]>();

/**
 * Real, scannable QR code (ISO/IEC 18004, error-correction M, byte mode).
 * Returns a square boolean matrix including a `quiet` module border.
 */
export function buildQrMatrix(text: string, quiet = 1): boolean[][] {
  const key = `${quiet}|${text}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const qr = qrcode(0, "M");
  // byte mode on an ASCII-only payload (non-ASCII is percent-encoded) → identical in every build
  qr.addData(/^[\x20-\x7e]*$/.test(text) ? text : encodeURI(text), "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const size = n + quiet * 2;
  const grid: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) grid[r + quiet][c + quiet] = qr.isDark(r, c);
  if (memo.size > 200) memo.clear();
  memo.set(key, grid);
  return grid;
}
