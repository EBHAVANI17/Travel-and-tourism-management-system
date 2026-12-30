"use client";
/// <reference types="google.maps" />
import { useEffect, useRef, useState } from "react";
import { GOOGLE_KEY } from "@/lib/map";
import { metres, type LngLat, type RouteStep } from "@/lib/navigate";
import type { View } from "./Map3D";

type Lib = google.maps.Maps3DLibrary;
type Camera = google.maps.maps3d.CameraOptions;
declare global { interface Window { gm_authFailure?: () => void; __travvyGoogle?: () => void; } }

let refused = false; // Google says so once per page, so it is remembered
let loading: Promise<Lib> | null = null;
/** Google's script is only fetched when someone asks for this map: every load can cost money. */
function load(): Promise<Lib> {
  loading ??= new Promise<void>((done, fail) => {
    window.__travvyGoogle = done;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key: GOOGLE_KEY, v: "weekly", loading: "async", callback: "__travvyGoogle" })}`;
    s.async = true;
    s.onerror = () => { s.remove(); fail(new Error("blocked")); };
    document.head.append(s);
  }).then(() => google.maps.importLibrary("maps3d") as Promise<Lib>);
  loading.catch(() => { loading = null; });
  return loading;
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ground = (p: LngLat) => ({ lat: p.lat, lng: p.lng, altitude: 0 });

/** Google's photographic 3D city inside our page, with our route and the traveller's live position on it. */
export default function Google3D({ from, to, name, line, me, heading, view, step, onFail }: {
  from: LngLat | null; to: LngLat; name: string; line: [number, number][];
  me: LngLat | null; heading: number; view: View; step: RouteStep | null; onFail: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.maps3d.Map3DElement | null>(null);
  const lib = useRef<Lib | null>(null);
  const live = useRef<google.maps.maps3d.Marker3DElement | null>(null);
  const [ready, setReady] = useState(false);
  const fail = useRef(onFail);
  fail.current = onFail;

  useEffect(() => {
    let gone = false, seen = false;
    const holder = box.current!;
    const giveUp = () => { if (!gone) { gone = true; fail.current(); } };
    if (refused) { giveUp(); return; }
    const onRefused = () => { refused = true; giveUp(); };
    window.gm_authFailure = onRefused; // Google calls this when the key is wrong, restricted or over its limit
    const timer = setTimeout(() => { if (!seen) giveUp(); }, 30000);
    load().then((L) => {
      if (gone) return;
      lib.current = L;
      const m = new L.Map3DElement({ center: ground(to), range: 900, tilt: 60, heading: 20, mode: "HYBRID", gestureHandling: "GREEDY", description: `3D map of the way to ${name}` });
      m.style.cssText = "display:block;width:100%;height:100%";
      m.addEventListener("gmp-steadychange", () => { seen = true; clearTimeout(timer); });
      m.append(new L.Marker3DElement({ position: to, label: name, drawsWhenOccluded: true, sizePreserved: true }));
      holder.append(m);
      map.current = m;
      setReady(true);
    }).catch(giveUp);
    return () => {
      gone = true; clearTimeout(timer);
      if (window.gm_authFailure === onRefused) delete window.gm_authFailure;
      map.current = live.current = null;
      holder.replaceChildren();
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to.lat, to.lng]);

  // the route and where it starts
  useEffect(() => {
    const m = map.current, L = lib.current;
    if (!m || !L || !ready) return;
    const added: HTMLElement[] = [];
    if (line.length > 1) added.push(new L.Polyline3DElement({ path: line.map(([lng, lat]) => ({ lat, lng })), altitudeMode: "CLAMP_TO_GROUND", strokeColor: "#E8703A", strokeWidth: 12, outerColor: "#FFFFFF", outerWidth: 0.35, drawsOccludedSegments: true }));
    if (from) added.push(new L.Marker3DElement({ position: from, label: "Start", sizePreserved: true }));
    m.append(...added);
    return () => added.forEach((e) => e.remove());
  }, [ready, line, from]);

  const following = !!me;
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || following) return;
    const fly = (c: Camera, ms: number) => m.flyCameraTo({ endCamera: { altitudeMode: "RELATIVE_TO_GROUND", ...c }, durationMillis: calm() ? 0 : ms });
    if (step) { fly({ center: ground(step), range: 260, tilt: 62, heading: m.heading ?? 0 }, 1200); return; }
    if (view === "around") {
      const camera: Camera = { altitudeMode: "RELATIVE_TO_GROUND", center: ground(to), range: 480, tilt: 65, heading: m.heading ?? 0 };
      if (calm()) { fly(camera, 0); return; }
      m.flyCameraAround({ camera, durationMillis: 45000, rounds: 1, repeatCount: Infinity });
      const stop = () => m.stopCameraAnimation();
      m.addEventListener("pointerdown", stop); m.addEventListener("wheel", stop, { passive: true });
      return () => { stop(); m.removeEventListener("pointerdown", stop); m.removeEventListener("wheel", stop); };
    }
    const pts: LngLat[] = [...line.map(([lng, lat]) => ({ lat, lng })), ...(from ? [from] : []), to];
    const lats = pts.map((p) => p.lat), lngs = pts.map((p) => p.lng);
    const a = { lat: Math.min(...lats), lng: Math.min(...lngs) }, b = { lat: Math.max(...lats), lng: Math.max(...lngs) };
    const range = Math.max(600, metres(a, b) * (view === "flat" ? 1.9 : 1.7));
    fly({ center: ground({ lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 }), range, tilt: view === "flat" ? 0 : 55, heading: 0 }, 1600);
  }, [ready, view, step, line, from, to, following]);

  // guided live: the camera stays behind the traveller, looking along the road
  useEffect(() => {
    const m = map.current, L = lib.current;
    if (!m || !L || !ready) return;
    if (!me) { live.current?.remove(); live.current = null; return; }
    if (!live.current) { live.current = new L.Marker3DElement({ label: "You", drawsWhenOccluded: true, sizePreserved: true, zIndex: 10 }); m.append(live.current); }
    live.current.position = me;
    m.flyCameraTo({ endCamera: { altitudeMode: "RELATIVE_TO_GROUND", center: ground(me), range: 240, tilt: 66, heading }, durationMillis: calm() ? 0 : 900 });
  }, [ready, me, heading]);

  return <div ref={box} data-google={ready} className="h-full w-full bg-[#03233A]" />;
}
