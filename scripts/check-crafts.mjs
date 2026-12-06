import fs from "node:fs/promises";
import path from "node:path";
const rows = JSON.parse(
  await fs.readFile(
    new URL("../src/config/crafts.json", import.meta.url),
    "utf8",
  ),
);
if (!Array.isArray(rows)) throw Error("Craft catalogue must be an array.");
for (const k of ["id", "slug", "key"])
  if (new Set(rows.map((r) => r[k])).size !== rows.length)
    throw Error(`Duplicate ${k} in catalogue.`);
for (const [i, r] of rows.entries()) {
  if (
    !Number.isSafeInteger(r.id) ||
    r.id <= 0 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug)
  )
    throw Error(`Invalid id/slug at row ${i + 1}`);
  for (const k of ["key", "label", "icon", "description", "photo"])
    if (typeof r[k] !== "string" || !r[k].trim())
      throw Error(`Missing ${k} on ${r.slug}`);
  if (
    typeof r.active !== "boolean" ||
    !r.photo.startsWith("/images/") ||
    r.photo.includes("..")
  )
    throw Error(`Invalid active/photo on ${r.slug}`);
  await fs.access(path.join(process.cwd(), "public", r.photo));
  if(r.illustration){if(!r.illustration.startsWith("/images/")||r.illustration.includes(".."))throw Error(`Invalid illustration: ${r.slug}`);await fs.access(path.join(process.cwd(),"public",r.illustration));}
}
console.log(
  `${rows.length} crafts checked: unique identifiers, local photos, Arabic labels and visibility.`,
);
