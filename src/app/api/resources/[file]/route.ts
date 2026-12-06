import { readFile } from "node:fs/promises";
import path from "node:path";

// Public release templates ONLY; no arbitrary names, no SQL execution and no credentials.
const files = new Set(["full-setup.sql", "reset-owner-password.sql", "schema.sql", "remove-demo.sql", "create-owner.sql", "add-owner.sql", "remove-owner.sql"]);
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  if (!files.has(file)) return new Response(null, { status: 404 });
  const text = await readFile(
    path.join(process.cwd(), "supabase", file),
    "utf8",
  );
  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
