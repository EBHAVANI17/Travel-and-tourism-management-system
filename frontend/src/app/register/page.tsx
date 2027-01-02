"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { safeNext } from "@/lib/format";
import type { Role, User } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { AuthShell } from "@/components/AuthShell";
import { Alert } from "@/components/Alert";

function RegisterForm() {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { setUser } = useAuth();
  const [type, setType] = useState<Role>(params.get("type") === "agency" ? "AGENCY" : params.get("type") === "rental" ? "RENTAL" : params.get("type") === "hotel" ? "HOTEL" : "TRAVELER");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (f.password !== f.confirm) { setError("Passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      const u = await api<User>("/auth/register", { body: {
        fullName: f.fullName, username: f.username, email: f.email, phone: f.phone || "", password: f.password,
        accountType: type, companyName: type !== "TRAVELER" ? f.companyName : null,
      } });
      setUser(u);
      window.location.replace(next ?? (type === "AGENCY" ? "/partner" : type === "RENTAL" ? "/rental-partner" : type === "HOTEL" ? "/hotel-partner" : "/packages"));
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="grid w-full max-w-md gap-4">
      <h1 className="text-3xl font-semibold">Create your account</h1>
      <div className="grid grid-cols-2 gap-1 rounded-3xl bg-mist p-1 sm:grid-cols-4 sm:rounded-full" role="radiogroup" aria-label="Account type">
        {([["TRAVELER", "I'm travelling"], ["AGENCY", "I run an agency"], ["RENTAL", "I rent vehicles"], ["HOTEL", "I run a stay"]] as const).map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={type === v} onClick={() => setType(v)}
            className={clsx("rounded-full px-1 py-2.5 text-xs font-semibold leading-tight transition sm:text-sm", type === v ? "bg-paper shadow-soft" : "text-ink-muted")}>{l}</button>
        ))}
      </div>
      <Alert>{error}</Alert>
      <label className="field">Full name<input className="input" name="fullName" required maxLength={120} autoComplete="name" /></label>
      {type !== "TRAVELER" && <label className="field">{type === "AGENCY" ? "Agency name" : type === "HOTEL" ? "Property or business name" : "Rental business name"}<input key={type} className="input" name="companyName" required maxLength={160} autoComplete="organization" /></label>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">Username<input className="input" name="username" required pattern="[A-Za-z0-9_.]{3,30}" title="3-30 letters, numbers, dots or underscores" autoComplete="username" /></label>
        <label className="field">Phone <span className="font-normal text-ink-muted">(optional)</span><input className="input" name="phone" type="tel" autoComplete="tel" /></label>
      </div>
      <label className="field">Email<input className="input" name="email" type="email" required autoComplete="email" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">Password<input className="input" name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></label>
        <label className="field">Confirm<input className="input" name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></label>
      </div>
      <p className="-mt-2 text-xs text-ink-muted">At least 8 characters with a letter and a number.</p>
      <button disabled={busy} className="btn-primary py-3.5">{busy ? "Creating account..." : "Create account"}</button>
      <p className="text-center text-sm text-ink-muted">Already have an account? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-navy">Sign in</Link></p>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <AuthShell image="https://images.unsplash.com/photo-1599661046289-e31897846e41" quote="Join travellers and local partners planning better trips around the world." by="Free for travellers">
      <Suspense><RegisterForm /></Suspense>
    </AuthShell>
  );
}
