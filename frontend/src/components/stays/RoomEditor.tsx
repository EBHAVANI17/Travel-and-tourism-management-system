"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PartnerRoom } from "@/lib/types";
import { Alert } from "../Alert";
import { useApiData } from "../useApiData";

type Form = { name: string; beds: string; capacity: string; pricePerNight: string; weekendPrice: string; breakfastIncluded: boolean; totalRooms: string };
const empty: Form = { name: "", beds: "1 double bed", capacity: "2", pricePerNight: "", weekendPrice: "", breakfastIncluded: false, totalRooms: "1" };

/** Add a room type to a property (hotelId) or edit one (id). */
export function RoomEditor({ id, hotelId }: { id?: string; hotelId?: string }) {
  const router = useRouter();
  const existing = useApiData<PartnerRoom>(id ? `/hotel-partner/rooms/${id}` : null);
  const [form, setForm] = useState<Form>(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const r = existing.data;
    if (r) setForm({ name: r.name, beds: r.beds ?? "", capacity: String(r.capacity), pricePerNight: String(r.pricePerNight),
      weekendPrice: r.weekendPrice != null ? String(r.weekendPrice) : "", breakfastIncluded: r.breakfastIncluded, totalRooms: String(r.totalRooms) });
  }, [existing.data]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const body = { name: form.name, beds: form.beds || null, capacity: Number(form.capacity), pricePerNight: Number(form.pricePerNight),
      weekendPrice: form.weekendPrice ? Number(form.weekendPrice) : null, breakfastIncluded: form.breakfastIncluded, totalRooms: Number(form.totalRooms) };
    try {
      await api(id ? `/hotel-partner/rooms/${id}` : `/hotel-partner/hotels/${hotelId}/rooms`, { method: id ? "PUT" : "POST", body });
      router.push("/hotel-partner");
    } catch (err) { setError((err as Error).message); setBusy(false); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }

  if (id && existing.error) return <Alert>{existing.error.status === 404 ? "Room not found." : existing.error.message}</Alert>;
  const text = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    <label className="field">{label}<input className="input" value={form[k] as string} onChange={set(k)} {...props} /></label>;

  return (
    <form onSubmit={save} className="card grid gap-5 p-6 sm:p-8">
      <Alert>{error}</Alert>
      {text("name", "Room name", { required: true, maxLength: 120, placeholder: "e.g. Deluxe double, Bed in 6-bed dorm" })}
      <div className="grid gap-4 sm:grid-cols-3">
        {text("beds", "Beds", { maxLength: 120, placeholder: "1 queen bed" })}
        {text("capacity", "Guests per room", { required: true, type: "number", min: 1, max: 20 })}
        {text("totalRooms", "How many of these you have", { required: true, type: "number", min: 1, max: 1000 })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {text("pricePerNight", "Price per night, taxes included (₹)", { required: true, type: "number", min: 1, step: "1" })}
        {text("weekendPrice", "Friday & Saturday price (₹, optional)", { type: "number", min: 1, step: "1", placeholder: "Same as weekdays" })}
      </div>
      <label className="flex items-center gap-3 text-sm font-semibold">
        <input type="checkbox" className="h-5 w-5 accent-moss" checked={form.breakfastIncluded} onChange={set("breakfastIncluded")} /> Breakfast included
      </label>
      <p className="text-xs text-ink-muted">Travellers see the full total for their dates. Rooms are held when a booking is requested, so keep the count up to date if you also sell elsewhere.</p>
      <div className="flex flex-wrap gap-3">
        <button disabled={busy} className="btn-primary">{busy ? "Saving..." : id ? "Save room" : "Add room"}</button>
        <button type="button" onClick={() => router.push("/hotel-partner")} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
