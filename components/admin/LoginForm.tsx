"use client";
import { useActionState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { login } from "@/app/admin/actions";
import { isDemoMode } from "@/lib/env";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState(login, initialError ? { error: initialError } : undefined);
  return (
    <form action={action} className="space-y-4">
      {isDemoMode && (
        <p className="rounded-lg bg-accent-soft p-3 text-xs">Demo mode: Supabase is not configured, so any input opens a read-only preview of the admin panel.</p>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required={!isDemoMode} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required={!isDemoMode} className="input" />
      </div>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full py-3">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />} Sign in
      </button>
    </form>
  );
}
