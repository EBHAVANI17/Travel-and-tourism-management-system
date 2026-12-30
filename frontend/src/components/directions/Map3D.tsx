"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl, { type Map as GLMap, type Marker } from "maplibre-gl/dist/maplibre-gl-csp";
import { useEffect, useRef, useState } from "react";
import { MAP_STYLE, TERRAIN } from "@/lib/map";
import type { LngLat, RouteStep } from "@/lib/navigate";

// the map's background work runs in a file from our own site, as the content security policy requires
maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-csp-worker.js", import.meta.url).toString());

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pin = (className: string, html: string) => {
  const el = document.createElement("div");
  el.className = className;
  el.innerHTML = html; // only ever our own fixed markup
  return el;
};
const data = (line: [number, number][]) => ({ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: line } });

export type View = "3d" | "flat" | "around";

/** Streets with buildings and hills in 3D, the way to go drawn on them, and the traveller's live position. */
export default function Map3D({ from, to, line, me, heading, view, step, onFail }: {
  from: LngLat | null; to: LngLat; line: [number, number][];
  /** live position while navigating; the camera follows it */
  me: LngLat | null; heading: number;
  view: View;
  /** a turn to look at */
  step: RouteStep | null;
  /** the browser or the map service can't show 3D */
  onFail: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<GLMap | null>(null);
  const start = useRef<Marker | null>(null), live = useRef<Marker | null>(null);
  const [ready, setReady] = useState(false);
  const fail = useRef(onFail);
  fail.current = onFail;

  useEffect(() => {
    let m: GLMap, loaded = false, gone = false;
    const giveUp = () => { if (!loaded && !gone) { gone = true; fail.current(); } };
    try {
      m = new maplibregl.Map({ container: box.current!, style: MAP_STYLE, center: [to.lng, to.lat], zoom: 16, pitch: 60, bearing: 20, maxPitch: 75, attributionControl: { compact: true }, cooperativeGestures: false });
    } catch { giveUp(); return; }
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    const timer = setTimeout(giveUp, 20000);
    // before the style is in, an error means there is no map; later ones are single missing tiles
    m.on("error", () => { if (!m.isStyleLoaded() && !m.getStyle()) giveUp(); });
    m.on("style.load", () => {
      loaded = true; clearTimeout(timer);
      const layers = m.getStyle().layers;
      if (TERRAIN) {
        m.addSource("hills", { type: "raster-dem", tiles: [TERRAIN], encoding: "terrarium", tileSize: 256, maxzoom: 13, attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain Tiles</a>' });
        m.setTerrain({ source: "hills" });
      }
      if (!layers.some((l) => l.type === "fill-extrusion") && m.getSource("openmaptiles")) {
        m.addLayer({ id: "travvy-buildings", type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", minzoom: 14,
          paint: { "fill-extrusion-color": "#E4E1D6", "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6], "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0], "fill-extrusion-opacity": 0.85 } });
      }
      // the route lies on the streets, under the buildings and the names
      const under = m.getStyle().layers.find((l) => l.type === "fill-extrusion" || l.type === "symbol")?.id;
      m.addSource("way", { type: "geojson", data: data([]) });
      const round = { "line-cap": "round", "line-join": "round" } as const;
      m.addLayer({ id: "way-edge", type: "line", source: "way", layout: round, paint: { "line-color": "#FFFFFF", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 6, 18, 20] } }, under);
      m.addLayer({ id: "way", type: "line", source: "way", layout: round, paint: { "line-color": "#E8703A", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 3.5, 18, 13] } }, under);
      new maplibregl.Marker({ element: pin("travvy-goal", "<span></span>"), anchor: "bottom" }).setLngLat([to.lng, to.lat]).addTo(m);
      setReady(true);
    });
    return () => { gone = true; clearTimeout(timer); map.current = null; start.current = live.current = null; setReady(false); m.remove(); };
  }, [to.lat, to.lng]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    (m.getSource("way") as maplibregl.GeoJSONSource).setData(data(line));
    start.current?.remove(); start.current = null;
    if (from) start.current = new maplibregl.Marker({ element: pin("travvy-origin", "<span></span>") }).setLngLat([from.lng, from.lat]).addTo(m);
  }, [ready, line, from]);

  const following = !!me;
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || following) return;
    const ms = calm() ? 0 : 1600;
    m.stop();
    m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    if (step) { m.easeTo({ center: [step.lng, step.lat], zoom: 17.2, pitch: 60, duration: calm() ? 0 : 900 }); return; }
    if (view === "around") {
      m.easeTo({ center: [to.lng, to.lat], zoom: 16.8, pitch: 65, duration: ms });
      if (calm()) return;
      let raf = 0, last = 0;
      const turn = (t: number) => { if (last) m.setBearing(m.getBearing() + (t - last) * 0.008); last = t; raf = requestAnimationFrame(turn); };
      const wait = setTimeout(() => { raf = requestAnimationFrame(turn); }, ms);
      const stop = () => { clearTimeout(wait); cancelAnimationFrame(raf); };
      m.on("mousedown", stop); m.on("touchstart", stop); m.on("wheel", stop);
      return () => { stop(); m.off("mousedown", stop); m.off("touchstart", stop); m.off("wheel", stop); };
    }
    const pitch = view === "flat" ? 0 : 55;
    const pts: [number, number][] = [...line, ...(from ? [[from.lng, from.lat] as [number, number]] : []), [to.lng, to.lat]];
    if (pts.length < 2) { m.easeTo({ center: [to.lng, to.lat], zoom: 16, pitch, bearing: view === "flat" ? 0 : 20, duration: ms }); return; }
    const b = pts.reduce((x, p) => x.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
    m.fitBounds(b, { padding: { top: 90, bottom: 60, left: 50, right: 50 }, pitch, bearing: 0, maxZoom: 17, duration: ms });
  }, [ready, view, step, line, from, to.lat, to.lng, following]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    if (!me) { live.current?.remove(); live.current = null; return; }
    if (!live.current) live.current = new maplibregl.Marker({ element: pin("travvy-me", "<span></span>"), rotationAlignment: "map", pitchAlignment: "map" }).setLngLat([me.lng, me.lat]).addTo(m);
    live.current.setLngLat([me.lng, me.lat]).setRotation(heading);
    m.easeTo({ center: [me.lng, me.lat], zoom: 17.5, pitch: 65, bearing: heading, padding: { top: 190, bottom: 0, left: 0, right: 0 }, duration: calm() ? 0 : 900 }); // the road ahead stays clear of the banner
  }, [ready, me, heading]);

  return <div ref={box} data-ready={ready} role="region" aria-label="3D map of the way there" className="h-full w-full bg-[#E9EEE0]" />;
}
