"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navigation } from "lucide-react";
import { saveOrigin } from "@/lib/explore";
import { useMyLocation } from "../explore/OriginPicker";

export function UseMyLocation() {
  const router = useRouter();
  const { locate, busy, error } = useMyLocation((o) => { saveOrigin(o); router.push("/explore"); });
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={locate} disabled={busy} className="btn-primary min-h-12 px-6"><Navigation size={16} /> {busy ? "Finding you..." : "Use my location"}</button>
        <Link href="/explore" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Pick a landmark</Link>
      </div>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-paper px-4 py-2.5 text-sm text-danger">{error}</p>}
    </>
  );
}
