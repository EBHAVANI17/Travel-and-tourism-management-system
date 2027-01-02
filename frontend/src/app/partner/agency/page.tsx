"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Crosshair, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";
import type { AgencyForm } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { Alert } from "@/components/Alert";
import { Loading } from "@/components/Loading";
import { useApiData } from "@/components/useApiData";

const KEYS = ["about", "address", "city", "country", "phone", "whatsapp", "website", "languages", "sinceYear", "lat", "lng"] as const;
type Key = (typeof KEYS)[number];
type Form = Record<Key, string>;
const from = (f?: AgencyForm | null) => Object.fromEntries(KEYS.map((k) => [k, f?.[k] == null ? "" : String(f[k])])) as Form;

/** What travellers see about the agency: where it is and how to reach it. */
export default function AgencyEditorPage() {
  const { user } = useAuth();
  const { data, error } = useApiData<AgencyForm | undefined>("/partner/agency");
  const [form, setForm] = useState<Form | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data !== null && user) setForm((f) => f ?? (data ? from(data) : { ...from(), phone: user.phone ?? "" })); }, [data, user]);

  if (error?.status === 403 || user?.role === "ADMIN") return <PageHeader eyebrow="Agency page" title="Agencies only" text="This page belongs to a travel agency account." />;

  const set = (k: Key) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.target.value; // "12.97, 77.59" pasted from a map fills both
    const m = (k === "lat" || k === "lng") && v.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
    setForm((f) => f && (m ? { ...f, lat: m[1], lng: m[2] } : { ...f, [k]: v }));
  };
  const here = () => navigator.geolocation?.getCurrentPosition(
    (p) => setForm((f) => f && { ...f, lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5) }),
    () => setMsg({ err: "Couldn't get your location. Paste the numbers from a map instead." }), { enableHighAccuracy: true, timeout: 10000 });
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg({});
    const num = (v: string) => (v.trim() === "" ? null : Number(v));
    try {
      await api("/partner/agency", { method: "PUT", body: { ...form, sinceYear: num(form!.sinceYear), lat: num(form!.lat), lng: num(form!.lng) } });
      setMsg({ ok: "Saved. Travellers can find you now." });
    } catch (err) { setMsg({ err: (err as Error).message }); }
    setBusy(false); window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const text = (k: Key, label: React.ReactNode, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label className="field">{label}<input className="input" value={form![k]} onChange={set(k)} {...props} /></label>;
  const opt = <span className="font-normal text-ink-muted">(optional)</span>;

  return (
    <>
      <PageHeader eyebrow={user?.companyName ?? "Agency"} title={<>Agency <em>page</em></>}>
        {user && <Link href={`/agencies/${user.id}`} className="btn-ghost"><ExternalLink size={16} aria-hidden /> See it as a traveller</Link>}
      </PageHeader>
      <section className="container mt-6">
        <div className="grid max-w-3xl gap-4">
          <Alert kind="success">{msg.ok}</Alert><Alert>{msg.err ?? error?.message}</Alert>
          {!form ? !error && <Loading /> : (
            <form onSubmit={save} className="card grid gap-5 p-6 sm:p-8">
              {text("address", "Office address", { required: true, maxLength: 255, autoComplete: "street-address" })}
              <div className="grid gap-4 sm:grid-cols-2">{text("city", "City", { required: true, maxLength: 80 })}{text("country", "Country", { required: true, maxLength: 80, autoComplete: "country-name" })}</div>
              <div className="grid gap-4 sm:grid-cols-2">{text("phone", "Phone", { required: true, type: "tel", maxLength: 20 })}{text("whatsapp", <span>WhatsApp, with country code {opt}</span>, { type: "tel", maxLength: 20, placeholder: "+44..." })}</div>
              <label className="field"><span>About your agency {opt}</span><textarea className="input" rows={4} maxLength={1000} value={form.about} onChange={set("about")} /></label>
              <div className="grid gap-4 sm:grid-cols-2">{text("website", <span>Website {opt}</span>, { type: "url", maxLength: 300, placeholder: "https://" })}{text("languages", <span>Languages {opt}</span>, { maxLength: 200, placeholder: "English, Spanish" })}</div>
              <div className="grid gap-4 sm:grid-cols-4 sm:items-end">
                {text("sinceYear", <span>Since {opt}</span>, { type: "number", min: 1800, max: new Date().getFullYear() })}
                {text("lat", <span>Latitude {opt}</span>, { inputMode: "decimal" })}{text("lng", <span>Longitude {opt}</span>, { inputMode: "decimal" })}
                <button type="button" onClick={here} className="btn-ghost px-3"><Crosshair size={16} aria-hidden /> I&rsquo;m here</button>
              </div>
              <p className="-mt-2 text-xs text-ink-muted">With a map position, travellers get directions to your office. Everything on this page is public. A new address is checked again before the Verified badge returns.</p>
              <button disabled={busy} className="btn-primary justify-self-start">{busy ? "Saving..." : "Save"}</button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
