"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PartnerVehicle, VehicleType } from "@/lib/types";
import { VEHICLE, VEHICLE_TYPES } from "@/lib/rentals";
import { Alert } from "../Alert";
import { useApiData } from "../useApiData";

type Form = { type: VehicleType; model: string; seats: string; pricePerHour: string; pricePerDay: string; deposit: string; minHours: string;
  licenceRequired: boolean; includes: string; units: string; imageUrl: string };
const DEFAULTS: Record<VehicleType, Partial<Form>> = {
  SCOOTER: { seats: "2", minHours: "2", licenceRequired: true, includes: "2 helmets, 120 km/day" },
  MOTORBIKE: { seats: "2", minHours: "3", licenceRequired: true, includes: "2 helmets, 150 km/day" },
  CAR: { seats: "5", minHours: "24", licenceRequired: true, includes: "250 km/day, fuel not included" },
  CAR_WITH_DRIVER: { seats: "4", minHours: "4", licenceRequired: false, includes: "Driver and fuel; tolls and parking extra" },
};
const empty: Form = { type: "SCOOTER", model: "", seats: "2", pricePerHour: "", pricePerDay: "", deposit: "0", minHours: "2", licenceRequired: true, includes: "", units: "1", imageUrl: "" };

/** Add a vehicle to a shop (shopId) or edit one (id). */
export function VehicleEditor({ id, shopId }: { id?: string; shopId?: string }) {
  const router = useRouter();
  const existing = useApiData<PartnerVehicle>(id ? `/rental-partner/vehicles/${id}` : null);
  const [form, setForm] = useState<Form>({ ...empty, ...DEFAULTS.SCOOTER });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const v = existing.data;
    if (v) setForm({ type: v.type, model: v.model, seats: String(v.seats), pricePerHour: v.pricePerHour != null ? String(v.pricePerHour) : "",
      pricePerDay: String(v.pricePerDay), deposit: String(v.deposit), minHours: String(v.minHours), licenceRequired: v.licenceRequired,
      includes: v.includes ?? "", units: String(v.units), imageUrl: v.imageUrl ?? "" });
  }, [existing.data]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  // a new vehicle gets sensible defaults for its type
  const setType = (t: VehicleType) => setForm(id ? { ...form, type: t } : { ...form, type: t, ...DEFAULTS[t] });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const body = { ...form, seats: Number(form.seats), pricePerHour: form.pricePerHour ? Number(form.pricePerHour) : null,
      pricePerDay: Number(form.pricePerDay), deposit: Number(form.deposit || 0), minHours: Number(form.minHours), units: Number(form.units),
      includes: form.includes || null, imageUrl: form.imageUrl || null };
    try {
      await api(id ? `/rental-partner/vehicles/${id}` : `/rental-partner/shops/${shopId}/vehicles`, { method: id ? "PUT" : "POST", body });
      router.push("/rental-partner");
    } catch (err) { setError((err as Error).message); setBusy(false); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }

  if (id && existing.error) return <Alert>{existing.error.status === 404 ? "Vehicle not found." : existing.error.message}</Alert>;
  const text = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    <label className="field">{label}<input className="input" value={String(form[k])} onChange={set(k)} {...props} /></label>;

  return (
    <form onSubmit={save} className="card grid gap-5 p-6 sm:p-8">
      <Alert>{error}</Alert>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Type</legend>
        <div className="grid gap-2 sm:grid-cols-4" role="radiogroup">
          {VEHICLE_TYPES.map((t) => {
            const V = VEHICLE[t];
            return (
              <button key={t} type="button" role="radio" aria-checked={form.type === t} onClick={() => setType(t)}
                className={`flex items-center gap-2 rounded-2xl border p-3 text-left text-sm transition ${form.type === t ? "border-moss bg-moss-wash font-semibold" : "border-line bg-white hover:border-moss/50"}`}>
                <V.icon size={18} className="text-moss" /> {V.label}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        {text("model", "Model", { required: true, maxLength: 120, placeholder: "e.g. Honda Activa 6G" })}
        {text("seats", "Seats", { type: "number", min: 1, max: 20, required: true })}
        {text("units", "How many you have", { type: "number", min: 1, max: 500, required: true })}
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        {text("pricePerHour", "Price per hour (₹)", { type: "number", min: 1, step: "1", placeholder: "Leave empty for daily only" })}
        {text("pricePerDay", "Price per day (₹)", { type: "number", min: 1, step: "1", required: true })}
        {text("deposit", "Refundable deposit (₹)", { type: "number", min: 0, step: "1", required: true })}
        {text("minHours", "Minimum hours", { type: "number", min: 1, max: 72, required: true })}
      </div>
      <p className="-mt-2 text-xs text-ink-muted">Travellers pay the hourly price for part days, never more than the day price. Every full 24 hours costs the day price.</p>
      {text("includes", "What's included", { maxLength: 255, placeholder: "2 helmets, 120 km/day, fuel not included" })}
      {text("imageUrl", "Photo link (optional)", { type: "url", maxLength: 500, placeholder: "https://..." })}
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={form.licenceRequired} onChange={set("licenceRequired")} className="h-4 w-4 accent-moss" />
        Renter needs a driving licence (travellers must confirm this before booking)
      </label>
      <div className="flex flex-wrap gap-3">
        <button disabled={busy} className="btn-primary">{busy ? "Saving..." : id ? "Save vehicle" : "Add vehicle"}</button>
        <button type="button" onClick={() => router.push("/rental-partner")} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
