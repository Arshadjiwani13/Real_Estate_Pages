import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Daily ping (vercel.json cron) so a free-tier Supabase project is not paused for inactivity. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (isDemoMode) return NextResponse.json({ ok: true, demo: true });
  const supabase = await createClient();
  const { error } = await supabase.from("site_settings").select("id").limit(1);
  return NextResponse.json({ ok: !error });
}
