import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isDemoMode, SITE_URL, SUPABASE_URL } from "@/lib/env";
import { defaultQueries, findLeads, saveFinds } from "@/lib/leads/search";
import type { Property } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Daily lead monitor (vercel.json cron). Searches the public web for posts asking for a property like
 * the listed ones and saves the links for the admin to review. It never posts or collects contact details.
 * Needs CRON_SECRET, BRAVE_SEARCH_API_KEY and SUPABASE_SERVICE_ROLE_KEY in Vercel.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (isDemoMode) return NextResponse.json({ ok: true, demo: true });
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return NextResponse.json({ ok: false, error: "SUPABASE_SERVICE_ROLE_KEY is not set" }, { status: 500 });

  const db = createClient(SUPABASE_URL, serviceKey, { auth: { persistSession: false } });
  const { data: settings } = await db.from("site_settings").select("*").eq("id", 1).maybeSingle();
  let queries: string[] = (settings?.lead_queries as string[] | null)?.filter(Boolean) ?? [];
  if (!queries.length) {
    const { data: props } = await db.from("properties").select("*").eq("is_published", true);
    queries = defaultQueries((props ?? []) as Property[]);
  }
  if (!queries.length) return NextResponse.json({ ok: true, added: 0, note: "no search terms" });

  const { finds, errors } = await findLeads(queries, new URL(SITE_URL).hostname);
  const { added, error } = await saveFinds(db, finds);
  return NextResponse.json({ ok: !error, searched: queries.length, matched: finds.length, added, errors, error });
}
