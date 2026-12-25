import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

// Load .env so the CLI can read DATABASE_URL when run locally.
dotenv.config();

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Add it to .env before running drizzle-kit.",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
});
