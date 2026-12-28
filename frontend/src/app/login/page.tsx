"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { AuthShell } from "@/components/AuthShell";
import { Alert } from "@/components/Alert";
import { safeNext } from "@/lib/format";

function LoginForm() {
  const next = safeNext(useSearchParams().get("next"));
  const { setUser } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try {
      const u = await api<User>("/auth/login", { body: { login: f.get("login"), password: f.get("password") } });
      setUser(u);
      // full load: drops any router cache filled while signed out
      window.location.assign(next ?? (u.role === "TRAVELER" ? "/trips" : u.role === "RENTAL" ? "/rental-partner" : u.role === "HOTEL" ? "/hotel-partner" : "/partner"));
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="grid w-full max-w-md gap-4">
      <h1 className="text-3xl font-semibold">Welcome back</h1>
      <p className="-mt-2 text-ink-muted">Sign in to book trips and manage your bookings.</p>
      <Alert>{error}</Alert>
      <label className="field">Username or email<input className="input" name="login" required autoComplete="username" autoFocus /></label>
      <label className="field">Password
        <span className="relative"><input className="input pr-16" name="password" type={show ? "text" : "password"} required autoComplete="current-password" />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-navy">{show ? "Hide" : "Show"}</button></span>
      </label>
      <button disabled={busy} className="btn-primary py-3.5">{busy ? "Signing in..." : "Sign in"}</button>
      <p className="text-center text-sm text-ink-muted">New to Travvy? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-navy">Create an account</Link></p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthShell image="https://images.unsplash.com/photo-1593693397690-362cb9666fc2" quote="Your trips, stays and rides, all in one place." by="Backwaters near Alleppey, Kerala">
      <Suspense><LoginForm /></Suspense>
    </AuthShell>
  );
}
