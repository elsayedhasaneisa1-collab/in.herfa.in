import path from "node:path";
import { registerFont } from "canvas";

let fontsReady = false;
export function registerBrandFonts() {
  if (fontsReady) return;
  const dir = path.join(process.cwd(), "public", "fonts");
  registerFont(path.join(dir, "ReemKufi.ttf"), { family: "ReemKufi" });
  registerFont(path.join(dir, "Tajawal-Bold.ttf"), { family: "TajawalBold" });
  fontsReady = true;
}
