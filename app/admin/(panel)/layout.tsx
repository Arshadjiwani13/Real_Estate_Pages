import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, LayoutDashboard, LogOut, Megaphone, MessageSquare, Plus, Radar, Store, Building, Settings, TrendingUp } from "lucide-react";
import { LogoMark } from "@/components/site/Logo";
import { requireAdmin } from "@/lib/admin/auth";
import { getSettings } from "@/lib/data";
import { isDemoMode } from "@/lib/env";
import { logout } from "../actions";
import { AdminNavLink } from "@/components/admin/AdminNavLink";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, s] = await Promise.all([requireAdmin(), getSettings()]);
  const nav = [
    { href: "/admin", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: "/admin/properties", label: "Properties", icon: <Building className="h-4 w-4" /> },
    { href: "/admin/enquiries", label: "Enquiries", icon: <MessageSquare className="h-4 w-4" /> },
    { href: "/admin/posts", label: "Post kit", icon: <Megaphone className="h-4 w-4" /> },
    { href: "/admin/leads", label: "Leads", icon: <Radar className="h-4 w-4" /> },
    { href: "/admin/commercial", label: "Commercial search", icon: <Store className="h-4 w-4" /> },
    { href: "/admin/rates", label: "Market rates", icon: <TrendingUp className="h-4 w-4" /> },
    { href: "/admin/settings", label: "Site settings", icon: <Settings className="h-4 w-4" /> },
  ];
  return (
    <div className="min-h-screen bg-mist/50 lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-line bg-ink text-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0">
        <div className="flex h-full flex-col gap-6 p-5">
          <Link href="/admin" className="font-display flex items-center gap-2 text-xl">
            <LogoMark className="h-8 w-8" />
            {s.brand_name.split(" ")[0]} <span className="text-accent">Admin</span>
          </Link>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {nav.map((n) => <AdminNavLink key={n.href} {...n} />)}
          </nav>
          <Link href="/admin/properties/new" className="btn-accent">
            <Plus className="h-4 w-4" /> Add property
          </Link>
          <div className="mt-auto hidden space-y-2 text-xs text-white/50 lg:block">
            <Link href="/" target="_blank" className="flex items-center gap-1.5 hover:text-white">
              <ExternalLink className="h-3.5 w-3.5" /> View public site
            </Link>
            <p className="truncate">{user.email}</p>
            <form action={logout}>
              <button className="flex items-center gap-1.5 hover:text-white"><LogOut className="h-3.5 w-3.5" /> Sign out</button>
            </form>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        {isDemoMode && (
          <div className="bg-accent-soft px-6 py-2 text-xs font-medium">Demo mode — read-only preview with sample data. Follow SETUP.md to connect Supabase.</div>
        )}
        <div className="mx-auto max-w-6xl p-5 sm:p-8">{children}</div>
        <form action={logout} className="p-5 lg:hidden">
          <button className="btn-outline w-full"><LogOut className="h-4 w-4" /> Sign out</button>
        </form>
      </div>
    </div>
  );
}
