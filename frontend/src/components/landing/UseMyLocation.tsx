"use client";
import { useRouter } from "next/navigation";
import { Navigation } from "lucide-react";
import { saveOrigin, type Origin } from "@/lib/explore";
import { useMyLocation } from "../explore/OriginPicker";
import { PlaceSearch } from "../explore/PlaceSearch";

export function UseMyLocation() {
  const router = useRouter();
  const go = (o: Origin) => { saveOrigin(o); router.push("/explore"); };
  const { locate, busy, error } = useMyLocation(go);
  return (
    <div className="grid max-w-sm gap-3">
      <button type="button" onClick={locate} disabled={busy} className="btn-primary min-h-12 px-6"><Navigation size={16} /> {busy ? "Finding you..." : "Use my location"}</button>
      <PlaceSearch label="Explore a city" value="" onPick={go} placeholder="Or type any city" inputClassName="input min-h-12 pl-10" />
      {error && <p role="alert" className="rounded-2xl bg-paper px-4 py-2.5 text-sm text-danger">{error}</p>}
    </div>
  );
}
