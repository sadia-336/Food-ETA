import { db, DB_UNAVAILABLE } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (DB_UNAVAILABLE || !db) {
    return Response.json({ ok: true, db: "unconfigured" });
  }
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, db: "connected" });
  } catch {
    return Response.json({ ok: true, db: "unreachable" }, { status: 200 });
  }
}
