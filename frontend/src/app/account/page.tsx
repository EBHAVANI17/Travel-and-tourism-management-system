"use client";
import Link from "next/link";
import { useState } from "react";
import { AtSign, BadgeCheck, ChevronRight, Download, Heart, LogOut, Luggage, Mail, Pencil, Phone, ShieldCheck, Store, Trash2, UserRound, Wallet, type LucideIcon } from "lucide-react";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { useApiData } from "@/components/useApiData";
import { PageHeader } from "@/components/PageHeader";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";

const ROLE: Record<User["role"], string> = { TRAVELER: "Traveller", AGENCY: "Travel agency", RENTAL: "Rental business", HOTEL: "Hotel or homestay", ADMIN: "Admin" };

const CONSOLE: Partial<Record<User["role"], string>> = { AGENCY: "/partner", RENTAL: "/rental-partner", HOTEL: "/hotel-partner", ADMIN: "/admin" };

export default function AccountPage() {
  const { data: me, setData } = useApiData<User>("/auth/me");
  const { setUser } = useAuth();
  const [deleted, setDeleted] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, setBusy] = useState<"" | "export" | "signout" | "delete" | "save">("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState(false);

  const [edit, setEdit] = useState<{ fullName: string; phone: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy("save"); setMsg({});
    try {
      const u = await api<User>("/account/profile", { method: "PUT", body: edit });
      setData(u); setUser(u); setEdit(null); setMsg({ ok: "Your details are saved." });
    } catch (err) { setMsg({ err: (err as Error).message }); }
    setBusy("");
  }

  async function download() {
    // the Android app saves the file itself; pages can't save files there
    if (window.TravvyAndroid) { window.location.assign("/api/account/export"); return; }
    setBusy("export"); setMsg({});
    try {
      const res = await fetch("/api/account/export", { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) throw new Error("Couldn't prepare your data. Please try again.");
      const name = `travvy-my-data-${new Date().toISOString().slice(0, 10)}.json`, blob = await res.blob();
      if (document.documentElement.dataset.app && navigator.canShare) { // the iPhone app: save or send it from the share sheet
        const files = [new File([blob], name, { type: "application/json" })];
        if (navigator.canShare({ files })) {
          await navigator.share({ files }).catch((e: Error) => { if (e.name !== "AbortError") throw e; });
          setBusy(""); return;
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = name;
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
      <PageHeader eyebrow="Your account" title={<>Hello, <em>{me.fullName.split(" ")[0]}</em></>} text="Your details, your data and your sessions." />
      <section className="container mt-8 grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="card overflow-hidden lg:sticky lg:top-24">
          <div className="h-24 bg-gradient-to-br from-navy-light/60 via-peach to-orange/60" />
          <div className="px-6 pb-5">
            <span aria-hidden className="-mt-10 grid h-20 w-20 place-items-center rounded-full border-4 border-paper bg-navy font-display text-3xl text-paper">{me.fullName[0]?.toUpperCase()}</span>
            <p className="mt-3 break-words font-display text-2xl leading-tight">{me.companyName ?? me.fullName}</p>
          </div>
          <nav aria-label="Your pages" className="border-t border-line p-2">
            {([["/trips", "My trips", Luggage], ["/saved", "Saved trips and stays", Heart], ...(CONSOLE[me.role] ? [[CONSOLE[me.role], me.role === "ADMIN" ? "Admin console" : "Business console", Store]] : []),
              ...(!traveller && me.role !== "ADMIN" ? [["/payouts", "Payouts", Wallet]] : [])] as [string, string, LucideIcon][]).map(([href, label, Icon]) => (
              <Link key={href} href={href} className="group flex min-h-12 items-center gap-3 rounded-2xl px-4 font-medium transition hover:bg-mist"><Icon size={18} strokeWidth={1.7} /> {label} <ChevronRight size={16} className="ml-auto text-ink-muted transition group-hover:translate-x-0.5" /></Link>
            ))}
          </nav>
        </aside>
        <div className="grid min-w-0 gap-5">
        <Alert kind="success">{msg.ok}</Alert>
        <Alert>{msg.err}</Alert>

        <div className="card p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold">Your details</h2>
            {!edit && <button onClick={() => { setEdit({ fullName: me.fullName, phone: me.phone ?? "" }); setMsg({}); }} className="btn-ghost px-4 py-2"><Pencil size={14} /> Edit</button>}
          </div>
          {edit ? (
            <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="field">Full name<input className="input" required minLength={2} maxLength={120} autoComplete="name" value={edit.fullName} onChange={(e) => setEdit({ ...edit, fullName: e.target.value })} /></label>
              <label className="field">Phone<input className="input" type="tel" maxLength={20} autoComplete="tel" placeholder="+91 98765 43210" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></label>
              <p className="text-sm text-ink-muted sm:col-span-2">Bookings you&rsquo;ve already made keep the phone number you gave then.</p>
              <div className="flex gap-2.5 sm:col-span-2"><button disabled={!!busy} className="btn-primary">{busy === "save" ? "Saving..." : "Save details"}</button><button type="button" onClick={() => setEdit(null)} className="btn-ghost">Cancel</button></div>
            </form>
          ) : (
            <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {([[UserRound, "Name", me.fullName], [AtSign, "Username", me.username], [Mail, "Email", me.email], [Phone, "Phone", me.phone || "Not added"], [BadgeCheck, "Account type", ROLE[me.role]], ...(me.companyName ? [[Store, "Business", me.companyName]] : [])] as [LucideIcon, string, string][]).map(([Icon, k, v]) => (
                <div key={k} className="flex items-center gap-3.5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-peach-wash"><Icon size={18} aria-hidden /></span><div className="min-w-0"><dt className="text-sm text-ink-muted">{k}</dt><dd className="break-words font-semibold">{v}</dd></div></div>
              ))}
            </dl>
          )}
        </div>

        <div className="card flex flex-wrap items-center gap-4 p-6">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-peach-wash text-navy"><Download size={20} /></span>
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="font-semibold">Download your data</h2>
            <p className="text-sm text-ink-muted">Your profile, bookings, payments, reviews and the messages we&rsquo;ve sent you, in one file.</p>
          </div>
          <button onClick={download} disabled={!!busy} className="btn-ghost">{busy === "export" ? "Preparing..." : "Download"}</button>
        </div>

        <div className="card flex flex-wrap items-center gap-4 p-6">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-peach-wash text-navy"><LogOut size={20} /></span>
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
                  Business and admin accounts have listings and bookings attached, so our team closes them. <Link href="/contact" className="font-semibold text-navy">Write to us</Link> and we&rsquo;ll take care of it.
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

        <p className="flex items-center gap-2 text-sm text-ink-muted"><ShieldCheck size={16} className="text-navy" /> How we use your data: <Link href="/privacy" className="font-semibold text-navy">Privacy policy</Link></p>
        </div>
      </section>
    </>
  );
}
