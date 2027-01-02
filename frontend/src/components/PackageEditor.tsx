"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PackageForm } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { Alert } from "./Alert";
import { useApiData } from "./useApiData";

const empty: PackageForm = {
  name: "", location: "", startFrom: "", category: "", summary: "", description: "", itinerary: "", inclusions: "", exclusions: "",
  travelTips: "", bestSeason: "", price: "", durationDays: 3, maxGroup: 15, availableFrom: "", availableTo: "",
  imageUrl: "https://images.unsplash.com/", featured: false,
};

export function PackageEditor({ id }: { id?: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const existing = useApiData<PackageForm>(id ? `/partner/packages/${id}` : null);
  const cats = useApiData<{ all: string[] }>("/meta/categories");
  const [form, setForm] = useState<PackageForm>(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (existing.data) setForm({ ...empty, ...existing.data }); }, [existing.data]);
  const set = (k: keyof PackageForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const body = { ...form, price: Number(form.price), durationDays: Number(form.durationDays), maxGroup: Number(form.maxGroup) };
    try {
      await api(id ? `/partner/packages/${id}` : "/partner/packages", { method: id ? "PUT" : "POST", body });
      router.push("/partner");
    } catch (err) { setError((err as Error).message); setBusy(false); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }

  if (id && existing.error) return <Alert>{existing.error.status === 404 ? "Package not found." : existing.error.message}</Alert>;

  const text = (k: keyof PackageForm, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    <label className="field">{label}<input className="input" value={String(form[k] ?? "")} onChange={set(k)} {...props} /></label>;
  const area = (k: keyof PackageForm, label: string, rows = 4, placeholder = "") =>
    <label className="field">{label}<textarea className="input" rows={rows} value={String(form[k] ?? "")} onChange={set(k)} placeholder={placeholder} /></label>;

  return (
    <form onSubmit={save} className="card grid gap-8 p-6 sm:p-8">
      <Alert>{error}</Alert>
      <fieldset className="grid gap-4">
        <legend className="mb-2 text-lg font-semibold">Basics</legend>
        {text("name", "Package name", { required: true, maxLength: 120 })}
        <div className="grid gap-4 sm:grid-cols-2">
          {text("startFrom", "Starts from (leave empty if travellers join at the destination)", { maxLength: 120, placeholder: "London, United Kingdom" })}
          {text("location", "Goes to", { required: true, maxLength: 120, placeholder: "Paris, France" })}
          <label className="field">Category
            <select className="input" required value={form.category} onChange={set("category")}>
              <option value="">Choose...</option>
              {(cats.data?.all ?? []).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        {text("summary", "One-line summary", { required: true, maxLength: 255 })}
        {area("description", "Description")}
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-2 text-lg font-semibold">Pricing & availability</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {text("price", "Price per person (₹)", { type: "number", min: 1, step: "0.01", required: true })}
          {text("durationDays", "Duration (days)", { type: "number", min: 1, max: 60, required: true })}
          {text("maxGroup", "Max group size", { type: "number", min: 1, max: 200, required: true })}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {text("availableFrom", "Available from", { type: "date", required: true })}
          {text("availableTo", "Available to", { type: "date", required: true })}
          {text("bestSeason", "Best season", { maxLength: 80, placeholder: "October to March" })}
        </div>
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-2 text-lg font-semibold">Traveller guidance <span className="text-sm font-normal text-ink-muted">(one item per line)</span></legend>
        {area("itinerary", "Itinerary", 6, "Day 1: Arrive and check in")}
        <div className="grid gap-4 sm:grid-cols-2">{area("inclusions", "What's included", 5)}{area("exclusions", "Not included", 5)}</div>
        {area("travelTips", "Travel tips", 4)}
      </fieldset>
      <fieldset className="grid gap-4">
        <legend className="mb-2 text-lg font-semibold">Photo</legend>
        {text("imageUrl", "Image link (images.unsplash.com, images.pexels.com or /images/...)", { required: true, maxLength: 500 })}
        {user?.role === "ADMIN" && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={set("featured")} /> Feature on the home page</label>}
      </fieldset>
      <div className="flex gap-3"><button disabled={busy} className="btn-primary">{busy ? "Saving..." : "Save package"}</button><Link href="/partner" className="btn-ghost">Cancel</Link></div>
    </form>
  );
}
