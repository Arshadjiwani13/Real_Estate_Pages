import "server-only";
import { redirect } from "next/navigation";
import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Ensures the caller is the signed-in admin; otherwise redirects to the login page. */
export async function requireAdmin() {
  if (isDemoMode) return { email: "demo@admin", demo: true as const };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/admin/login");
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=not_admin");
  }
  return { email: data.user.email ?? "", demo: false as const };
}
