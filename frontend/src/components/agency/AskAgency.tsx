"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Send } from "lucide-react";
import { api } from "@/lib/api";
import { Alert } from "../Alert";
import { useAuth } from "../AuthProvider";

/** Writes to an agency and opens the conversation. */
export function AskAgency({ agencyId, name, trips = [], tripId }: { agencyId: number; name: string; trips?: { id: number; name: string }[]; tripId?: number }) {
  const { user, loading } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [about, setAbout] = useState(tripId ? String(tripId) : "");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (loading) return <div className="h-40" aria-hidden />;
  if (user?.id === agencyId) return <p className="text-sm text-ink-muted">This is how travellers see your page.</p>;
  if (!user) return <Link href={`/login?next=${encodeURIComponent(path)}`} className="btn-primary w-full"><Send size={16} aria-hidden /> Sign in to message</Link>;

  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r = await api<{ chatId: number }>(`/agencies/${agencyId}/messages`, { body: { message: text, packageId: about ? Number(about) : null } });
      router.push(`/messages/${r.chatId}`);
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <form onSubmit={send} className="grid gap-3">
      <Alert>{error}</Alert>
      {trips.length > 0 && <label className="field">About
        <select className="input" value={about} onChange={(e) => setAbout(e.target.value)}><option value="">Something else</option>{trips.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
      <label className="field">Your message<textarea className="input" rows={4} required maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Dates, number of people, what you'd like" /></label>
      <button disabled={busy} className="btn-primary"><Send size={16} aria-hidden /> {busy ? "Sending..." : `Message ${name.length > 24 ? "the agency" : name}`}</button>
    </form>
  );
}
