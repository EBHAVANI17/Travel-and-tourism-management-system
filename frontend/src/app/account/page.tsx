"use client";
import Link from "next/link";
import { useState } from "react";
import { Download, LogOut, ShieldCheck, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { useApiData } from "@/components/useApiData";
import { PageHeader } from "@/components/PageHeader";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";

const ROLE: Record<User["role"], string> = { TRAVELER: "Traveller", AGENCY: "Travel agency", RENTAL: "Rental business", HOTEL: "Hotel or homestay", ADMIN: "Admin" };

export default function AccountPage() {
  const { data: me } = useApiData<User>("/auth/me");
  const { setUser } = useAuth();
  const [deleted, setDeleted] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, setBusy] = useState<"" | "export" | "signout" | "delete">("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState(false);

  async function download() {
    setBusy("export"); setMsg({});
    try {
      const res = await fetch("/api/account/export", { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) throw new Error("Couldn't prepare your data. Please try again.");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url; a.download = `travvy-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMsg({ ok: "Your data is downloading as a JSON file." });
    } catch (e) { setMsg({ err: (e as Error).message }); }
    setBusy("");
  }

  async function signOutEverywhere() {
    setBusy("signout"); setMsg({});
    try { await api("/account/sign-out-everywhere", { method: "POST" }); setMsg({ ok: "Done. You're signed out on every other device; this one stays signed in." }); }
    catch (e) { setMsg({ err: (e as Error).message }); }
    setBusy("");
  }

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    setBusy("delete"); setMsg({});
    try {
      await api("/account/delete", { body: { password } });
      setUser(null);
      setDeleted(true);
    } catch (err) { setMsg({ err: (err as Error).message }); setBusy(""); }
  }

  if (deleted) return (
    <div className="card mx-auto mt-28 max-w-xl p-10 text-center" role="status">
      <h1 className="text-2xl font-semibold">Your account is deleted</h1>
      <p className="mt-2 text-ink-muted">We&rsquo;ve removed your personal details and signed you out. Thank you for travelling with us.</p>
      <Link href="/" className="btn-primary mt-6">Back to Travvy</Link>
    </div>
  );
  if (!me) return <Loading />;
  const traveller = me.role === "TRAVELER";
  return (
    <>
      <PageHeader eyebrow="Your account" title={<>Hello, <span className="text-moss">{me.fullName.split(" ")[0]}</span></>} text="Your details, your data and your sessions." />
      <section className="container mt-8 grid max-w-3xl gap-5">
        <Alert kind="success">{msg.ok}</Alert>
        <Alert>{msg.err}</Alert>

        <div className="card p-6">
          <h2 className="text-lg font-semibold">Your details</h2>
          <dl className="mt-3 grid gap-x-6 text-sm sm:grid-cols-2">
            {([["Name", me.fullName], ["Username", me.username], ["Email", me.email], ["Phone", me.phone || "Not added"], ["Account type", ROLE[me.role]], ...(me.companyName ? [["Business", me.companyName]] : [])] as [string, string][]).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line py-3 sm:block"><dt className="text-ink-muted">{k}</dt><dd className="break-all font-semibold sm:mt-0.5">{v}</dd></div>
            ))}
          </dl>
        </div>

        <div className="card flex flex-wrap items-center gap-4 p-6">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-wash text-moss"><Download size={20} /></span>
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="font-semibold">Download your data</h2>
            <p className="text-sm text-ink-muted">Your profile, bookings, payments, reviews and the messages we&rsquo;ve sent you, in one file.</p>
          </div>
          <button onClick={download} disabled={!!busy} className="btn-ghost">{busy === "export" ? "Preparing..." : "Download"}</button>
        </div>

        <div className="card flex flex-wrap items-center gap-4 p-6">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-wash text-moss"><LogOut size={20} /></span>
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="font-semibold">Sign out on all other devices</h2>
            <p className="text-sm text-ink-muted">Use this if you signed in on a shared or lost device.</p>
          </div>
          <button onClick={signOutEverywhere} disabled={!!busy} className="btn-ghost">{busy === "signout" ? "Signing out..." : "Sign out others"}</button>
        </div>

        <div className="card border border-danger/30 p-6">
          <div className="flex items-start gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-danger/10 text-danger"><Trash2 size={20} /></span>
            <div className="min-w-0">
              <h2 className="font-semibold">Delete your account</h2>
              {traveller ? (
                <p className="mt-1 text-sm text-ink-muted">
                  We remove your name, email, phone and notes. Records of past bookings and payments stay, without your details, because tax law requires it.
                  You need to cancel upcoming bookings first, and any refund must have gone through. This can&rsquo;t be undone.
                </p>
              ) : (
                <p className="mt-1 text-sm text-ink-muted">
                  Business and admin accounts have listings and bookings attached, so our team closes them. <Link href="/contact" className="font-semibold text-moss">Write to us</Link> and we&rsquo;ll take care of it.
                </p>
              )}
            </div>
          </div>
          {traveller && (!confirm
            ? <button onClick={() => setConfirm(true)} className="btn-danger mt-4">Delete my account</button>
            : (
              <form onSubmit={remove} className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <label className="field">Enter your password to confirm
                  <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                </label>
                <button disabled={!!busy || !password} className="btn-danger">{busy === "delete" ? "Deleting..." : "Delete for good"}</button>
              </form>
            ))}
        </div>

        <p className="flex items-center gap-2 text-sm text-ink-muted"><ShieldCheck size={16} className="text-moss" /> How we use your data: <Link href="/privacy" className="font-semibold text-moss">Privacy policy</Link></p>
      </section>
    </>
  );
}
