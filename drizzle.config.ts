import "dotenv/config";
import { defineConfig } from "drizzle-kit";
const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
if (!url)
  throw new Error("Set DATABASE_URL on the server before applying the schema.");
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: { url },
  strict: true,
});
