import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Opens a land record with a link valid for two minutes. The database decides who may: the admin always,
 * visitors only for documents marked shown on a listing that is on a private link.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (isDemoMode || !/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const supabase = await createClient();
  const { data: doc } = await supabase.from("property_documents").select("storage_path").eq("id", id).maybeSingle();
  if (!doc) return new NextResponse("Not found", { status: 404 });
  const { data, error } = await supabase.storage.from("property-docs").createSignedUrl(doc.storage_path, 120);
  if (error || !data?.signedUrl) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(data.signedUrl, { headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
