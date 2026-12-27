"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PlaceCategory, PlaceForm } from "@/lib/types";
import { CATEGORY } from "@/lib/explore";
import { Alert } from "../Alert";
import { useApiData } from "../useApiData";

const empty: PlaceForm = { city: "Bengaluru", name: "", category: "", summary: "", description: "", lat: "", lng: "", address: "", openHours: "", entryFee: "", tips: "", visitMins: 60, startPoint: false, active: true };

export function PlaceEditor({ id }: { id?: string }) {
  const existing = useApiData<PlaceForm>(id ? `/admin/places/${id}` : null);
  const [f, setF] = useState<PlaceForm>(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (existing.data) setF({ ...empty, ...existing.data }); }, [existing.data]);

  const set = (k: keyof PlaceForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });

  /** Accepts "13.0110, 77.5550" pasted from a map app into either field. */
  const pasteCoords = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const m = e.clipboardData.getData("text").match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    if (m) { e.preventDefault(); setF({ ...f, lat: m[1], lng: m[2] }); }
  };

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    const body = { ...f, lat: Number(f.lat), lng: Number(f.lng), visitMins: f.visitMins === "" || f.visitMins == null ? null : Number(f.visitMins) };
    try {
      await api(id ? `/admin/places/${id}` : "/admin/places", { method: id ? "PUT" : "POST", body });
      window.location.assign("/admin");
    } catch (err) { setError((err as Error).message); setBusy(false); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }

  if (id && existing.error) return <Alert>{existing.error.status === 404 ? "Place not found." : existing.error.message}</Alert>;
  const text = (k: keyof PlaceForm, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    <label className="field">{label}<input className="input" value={String(f[k] ?? "")} onChange={set(k)} {...props} /></label>;
  const area = (k: keyof PlaceForm, label: string) =>
    <label className="field">{label}<textarea className="input" rows={3} value={String(f[k] ?? "")} onChange={set(k)} /></label>;

  return (
    <form onSubmit={save} className="card grid gap-6 p-6 sm:p-8">
      <Alert>{error}</Alert>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        {text("name", "Name", { required: true, maxLength: 160 })}
        <label className="field">Category
          <select className="input" required value={f.category} onChange={set("category")}>
            <option value="">Choose...</option>
            {(Object.keys(CATEGORY) as PlaceCategory[]).map((c) => <option key={c} value={c}>{CATEGORY[c].label}</option>)}
          </select>
        </label>
        {text("city", "City", { required: true, maxLength: 80 })}
      </div>
      {text("summary", "One-line summary", { required: true, maxLength: 255 })}
      <div className="grid gap-4 sm:grid-cols-3">
        {text("lat", "Latitude", { required: true, type: "number", step: "any", min: -90, max: 90, onPaste: pasteCoords })}
        {text("lng", "Longitude", { required: true, type: "number", step: "any", min: -180, max: 180, onPaste: pasteCoords })}
        {text("visitMins", "Typical visit (minutes)", { type: "number", min: 5, max: 1440 })}
      </div>
      <p className="-mt-4 text-xs text-ink-muted">Tip: copy coordinates from a map app (e.g. &ldquo;13.0110, 77.5550&rdquo;) and paste into either field. Metro stations are recognised when the category is Transport and the name contains &ldquo;Metro&rdquo;.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {text("address", "Address", { maxLength: 255 })}{text("openHours", "Opening hours", { maxLength: 160 })}{text("entryFee", "Entry fee / price", { maxLength: 120 })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{area("description", "Description")}{area("tips", "Local tip")}</div>
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.startPoint} onChange={set("startPoint")} /> Offer as a starting point</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.active ?? true} onChange={set("active")} /> Visible to travellers</label>
      </div>
      <div className="flex gap-3"><button disabled={busy} className="btn-primary">{busy ? "Saving..." : "Save place"}</button><Link href="/admin" className="btn-ghost">Cancel</Link></div>
    </form>
  );
}
