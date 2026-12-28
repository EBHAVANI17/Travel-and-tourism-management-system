"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { Crosshair } from "lucide-react";
import { api } from "@/lib/api";
import type { HotelKind, PartnerHotel } from "@/lib/types";
import { KIND, KINDS } from "@/lib/stays";
import { Alert } from "../Alert";
import { useApiData } from "../useApiData";

type Form = { kind: HotelKind; name: string; city: string; stars: string; lat: string; lng: string; address: string; phone: string;
  checkIn: string; checkOut: string; amenities: string; houseRules: string; description: string; imageUrl: string };
const empty: Form = { kind: "HOTEL", name: "", city: "Bengaluru", stars: "", lat: "", lng: "", address: "", phone: "", checkIn: "12:00", checkOut: "11:00",
  amenities: "Wi-Fi, Hot water, Power backup", houseRules: "", description: "", imageUrl: "" };

export function HotelEditor({ id }: { id?: string }) {
  const router = useRouter();
  const existing = useApiData<PartnerHotel>(id ? `/hotel-partner/hotels/${id}` : null);
  const [form, setForm] = useState<Form>(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const h = existing.data;
    if (h) setForm({ kind: h.kind, name: h.name, city: h.city, stars: h.stars ? String(h.stars) : "", lat: String(h.lat), lng: String(h.lng),
      address: h.address, phone: h.phone, checkIn: h.checkIn.slice(0, 5), checkOut: h.checkOut.slice(0, 5), amenities: h.amenities ?? "",
      houseRules: h.houseRules ?? "", description: h.description ?? "", imageUrl: h.imageUrl ?? "" });
  }, [existing.data]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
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
    const body = { ...form, stars: form.stars ? Number(form.stars) : null, lat: Number(form.lat), lng: Number(form.lng),
      amenities: form.amenities || null, houseRules: form.houseRules || null, description: form.description || null, imageUrl: form.imageUrl || null };
    try {
      const r = await api<{ id: number }>(id ? `/hotel-partner/hotels/${id}` : "/hotel-partner/hotels", { method: id ? "PUT" : "POST", body });
      router.push(id ? "/hotel-partner" : `/hotel-partner/hotels/${r.id}/rooms/new?first=1`);
    } catch (err) { setError((err as Error).message); setBusy(false); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }

  if (id && existing.error) return <Alert>{existing.error.status === 404 ? "Property not found." : existing.error.message}</Alert>;
  const text = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    <label className="field">{label}<input className="input" value={form[k]} onChange={set(k)} {...props} /></label>;

  return (
    <form onSubmit={save} className="card grid gap-5 p-6 sm:p-8">
      <Alert>{error}</Alert>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Type of property</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {KINDS.map((k) => {
            const K = KIND[k];
            return (
              <label key={k} className={clsx("flex cursor-pointer items-center gap-2 rounded-2xl border px-3 py-3 text-sm font-semibold transition",
                form.kind === k ? "border-navy bg-navy-wash text-navy" : "border-line bg-white hover:border-navy/40")}>
                <input type="radio" name="kind" value={k} checked={form.kind === k} onChange={() => setForm({ ...form, kind: k })} className="sr-only" />
                <K.icon size={16} /> {K.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      {text("name", "Property name", { required: true, maxLength: 160, placeholder: "e.g. Sampige Residency" })}
      <div className="grid gap-4 sm:grid-cols-3">
        {text("city", "City", { required: true, maxLength: 80 })}
        {text("phone", "Front desk phone", { required: true, type: "tel", maxLength: 20 })}
        <label className="field">Star rating
          <select className="input" value={form.stars} onChange={set("stars")}>
            <option value="">Not rated</option>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}
          </select>
        </label>
      </div>
      {text("address", "Address", { required: true, maxLength: 255, placeholder: "Street, area, landmark" })}
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-semibold">Exact location (so guests find you on the map)</legend>
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          {text("lat", "Latitude", { required: true, inputMode: "decimal", placeholder: "12.9716" })}
          {text("lng", "Longitude", { required: true, inputMode: "decimal", placeholder: "77.5946" })}
          <button type="button" onClick={here} className="btn-ghost py-3"><Crosshair size={16} /> I&rsquo;m at the property</button>
        </div>
        <p className="text-xs text-ink-muted">Tip: in Google Maps, long-press your entrance and copy the numbers, then paste them into Latitude.</p>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        {text("checkIn", "Check-in from", { required: true, type: "time" })}
        {text("checkOut", "Check-out by", { required: true, type: "time" })}
      </div>
      {text("amenities", "Amenities (separate with commas)", { maxLength: 500, placeholder: "Wi-Fi, AC, Parking, Lift, Breakfast" })}
      <label className="field">House rules <span className="font-normal text-ink-muted">(optional)</span>
        <textarea className="input" rows={2} maxLength={1000} value={form.houseRules} onChange={set("houseRules")} placeholder="ID needed at check-in, quiet hours, pets, smoking..." /></label>
      <label className="field">About the property <span className="font-normal text-ink-muted">(optional)</span>
        <textarea className="input" rows={3} maxLength={2000} value={form.description} onChange={set("description")} placeholder="What's nearby, what makes your stay special, languages spoken..." /></label>
      {text("imageUrl", "Photo link (optional)", { type: "url", maxLength: 500, placeholder: "https://..." })}
      {id && existing.data?.verified && <p className="text-sm text-ink-muted">Changing the name, location or star rating means Travvy checks your property again before the Verified badge comes back.</p>}
      <div className="flex flex-wrap gap-3">
        <button disabled={busy} className="btn-primary">{busy ? "Saving..." : id ? "Save property" : "Create property and add rooms"}</button>
        <button type="button" onClick={() => router.push("/hotel-partner")} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
