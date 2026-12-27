"use client";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { Alert } from "../Alert";

export function ContactCard() {
  const [state, setState] = useState<{ ok?: string; err?: string; busy?: boolean }>({});
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState({ busy: true });
    try {
      const r = await api<{ message: string }>("/inquiries", { body: { name: f.get("name"), email: f.get("email"), message: f.get("message") } });
      setState({ ok: r.message });
      (e.target as HTMLFormElement).reset();
    } catch (err) { setState({ err: (err as Error).message }); }
  }
  return (
    <div id="contact" className="rounded-3xl bg-lime p-6">
      <h3 className="text-xl font-semibold">Need help planning?</h3>
      <p className="mt-1 text-sm text-ink-soft">Honeymoon, family trip or group tour: a travel expert replies within 24 hours.</p>
      <form onSubmit={submit} className="mt-4 grid gap-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <input name="name" required maxLength={120} placeholder="Your name" aria-label="Your name" className="rounded-full bg-paper px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-moss" />
          <input name="email" type="email" required maxLength={160} placeholder="Email" aria-label="Email" className="rounded-full bg-paper px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-moss" />
        </div>
        <textarea name="message" required minLength={10} maxLength={2000} rows={2} placeholder="e.g. 6 days in Kerala for 4 people in March" aria-label="Your plan" className="rounded-2xl bg-paper px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-moss" />
        <button disabled={state.busy} className="btn-primary justify-self-start py-2.5">{state.busy ? "Sending..." : "Send"} <ArrowRight size={15} /></button>
        <Alert kind="success">{state.ok}</Alert>
        <Alert>{state.err}</Alert>
      </form>
    </div>
  );
}
