"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Crosshair } from "lucide-react";
import { api } from "@/lib/api";
import type { PartnerShop } from "@/lib/types";
import { Alert } from "../Alert";
import { useApiData } from "../useApiData";

type Form = { name: string; city: string; lat: string; lng: string; address: string; phone: string; openHours: string; description: string };
const empty: Form = { name: "", city: "Bengaluru", lat: "", lng: "", address: "", phone: "", openHours: "", description: "" };

export function ShopEditor({ id }: { id?: string }) {
  const router = useRouter();
  const existing = useApiData<PartnerShop>(id ? `/rental-partner/shops/${id}` : null);
  const [form, setForm] = useState<Form>(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const s = existing.data;
    if (s) setForm({ name: s.name, city: s.city, lat: String(s.lat), lng: String(s.lng), address: s.address, phone: s.phone, openHours: s.openHours ?? "", description: s.description ?? "" });
  }, [existing.data]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    // pasting "12.97, 77.59" (as copied from a map) into either coordinate fills both
    const m = (k === "lat" || k === "lng") && v.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
    setForm(m ? { ...form, lat: m[1], lng: m[2] } : { ...form, [k]: v });
  };

  function here() {
    if (!navigator.geolocation) return setError("This browser can't share its location.");
    navigator.geolocation.getCurrentPosition(
      (p) => setForm((f) => ({ ...f, lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5) })),
      () => setError("Couldn't get your location. Paste the coordinates from a map instead."),
      { enableHighAccuracy: true, timeout: 10000 });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const body = { ...form, lat: Number(form.lat), lng: Number(form.lng), openHours: form.openHours || null, description: form.description || null };
    try {
      const r = await api<{ id: number }>(id ? `/rental-partner/shops/${id}` : "/rental-partner/shops", { method: id ? "PUT" : "POST", body });
      router.push(id ? "/rental-partner" : `/rental-partner/shops/${r.id}/vehicles/new?first=1`);
    } catch (err) { setError((err as Error).message); setBusy(false); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }

  if (id && existing.error) return <Alert>{existing.error.status === 404 ? "Shop not found." : existing.error.message}</Alert>;
  const text = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    <label className="field">{label}<input className="input" value={form[k]} onChange={set(k)} {...props} /></label>;

  return (
    <form onSubmit={save} className="card grid gap-5 p-6 sm:p-8">
      <Alert>{error}</Alert>
      {text("name", "Shop name", { required: true, maxLength: 160, placeholder: "e.g. Namma Wheels – Jayanagar" })}
      <div className="grid gap-4 sm:grid-cols-2">
        {text("city", "City", { required: true, maxLength: 80 })}
        {text("phone", "Shop phone (shown to travellers)", { required: true, type: "tel", maxLength: 20 })}
      </div>
      {text("address", "Address", { required: true, maxLength: 255, placeholder: "Street, area, landmark" })}
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-semibold">Exact location (so travellers find you on the map)</legend>
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          {text("lat", "Latitude", { required: true, inputMode: "decimal", placeholder: "12.9716" })}
          {text("lng", "Longitude", { required: true, inputMode: "decimal", placeholder: "77.5946" })}
          <button type="button" onClick={here} className="btn-ghost py-3"><Crosshair size={16} /> I&rsquo;m at the shop</button>
        </div>
        <p className="text-xs text-ink-muted">Tip: in Google Maps, long-press your shop and copy the numbers, then paste them into Latitude.</p>
      </fieldset>
      {text("openHours", "Opening hours", { maxLength: 160, placeholder: "8 am – 8 pm, every day" })}
      <label className="field">About the shop <span className="font-normal text-ink-muted">(optional)</span>
        <textarea className="input" rows={3} maxLength={1000} value={form.description} onChange={set("description")} placeholder="What you rent, what's included, languages spoken..." /></label>
      {id && existing.data?.verified && <p className="text-sm text-ink-muted">Changing the name or location means Travvy checks your shop again before the Verified badge comes back.</p>}
      <div className="flex flex-wrap gap-3">
        <button disabled={busy} className="btn-primary">{busy ? "Saving..." : id ? "Save shop" : "Create shop and add vehicles"}</button>
        <button type="button" onClick={() => router.push("/rental-partner")} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
