import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Admin login", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, s] = await Promise.all([searchParams, getSettings()]);
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden bg-ink lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(176,141,87,0.25),transparent_60%)]" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <p className="eyebrow">Admin</p>
          <h1 className="font-display mt-3 text-5xl">{s.brand_name}</h1>
          <p className="mt-3 max-w-sm text-white/60">Manage listings, choose what the public sees, and respond to enquiries.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <h2 className="font-display text-3xl">Sign in</h2>
          <p className="mb-8 mt-1 text-sm text-slate">Owner access only.</p>
          <LoginForm initialError={error === "not_admin" ? "This account is not an administrator." : undefined} />
        </div>
      </div>
    </div>
  );
}
