"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import type { PlaceCard } from "@/lib/types";
import { CATEGORY, km } from "@/lib/explore";

// Any XYZ tile host works. OpenStreetMap's own servers suit light use only; set a commercial
// or self-hosted URL in production (NEXT_PUBLIC_TILE_URL / NEXT_PUBLIC_TILE_ATTRIBUTION).
const TILES = process.env.NEXT_PUBLIC_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = process.env.NEXT_PUBLIC_TILE_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export type Pin = { place: PlaceCard; distanceKm?: number };
export type ShopPin = { id: number; name: string; lat: number; lng: number; note?: string; href: string; emoji?: string; linkText?: string };

// Leaflet finishes zoom animations on a timer; if the map was removed meanwhile (e.g. the user
// followed a link mid-zoom) it would throw. Ignore those late callbacks.
type MapInternals = { _mapPane?: HTMLElement; _onZoomTransitionEnd: () => void };
const proto = L.Map.prototype as unknown as MapInternals;
const onZoomEnd = proto._onZoomTransitionEnd;
proto._onZoomTransitionEnd = function (this: MapInternals) { if (this._mapPane) onZoomEnd.call(this); };

const pinIcon = (p: PlaceCard, active: boolean) => {
  const c = CATEGORY[p.category];
  return L.divIcon({
    className: "travvy-pin",
    html: `<span style="--pin:${c.color}" class="${active ? "is-active" : ""}"><i>${c.emoji}</i></span>`,
    iconSize: [34, 42], iconAnchor: [17, 40], popupAnchor: [0, -36],
  });
};
const shopIcon = (active: boolean, emoji = "🛵") => L.divIcon({
  className: "travvy-pin",
  html: `<span style="--pin:#03233A" class="${active ? "is-active" : ""}"><i>${emoji}</i></span>`,
  iconSize: [34, 42], iconAnchor: [17, 40], popupAnchor: [0, -36],
});
const originIcon = L.divIcon({ className: "travvy-origin", html: "<span></span>", iconSize: [22, 22], iconAnchor: [11, 11] });

function Fit({ points, focus }: { points: [number, number][]; focus?: [number, number] | null }) {
  const map = useMap();
  const key = points.map((p) => p.join()).join("|");
  const [visible, setVisible] = useState(() => map.getContainer().clientWidth > 0);
  useEffect(() => {
    if (!visible) return;
    if (points.length === 1) map.setView(points[0], 15, { animate: false });
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16, animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, visible]);
  useEffect(() => {
    // only pan when the pin is off-screen; animations are stopped on unmount (see below)
    if (focus && !map.getBounds().pad(-0.1).contains(focus)) map.panTo(focus, { animate: true });
  }, [focus, map]);
  useEffect(() => {
    // the map may start inside a hidden panel (mobile list/map toggle): re-measure when its box changes
    const el = map.getContainer();
    const ro = new ResizeObserver(() => {
      const shown = el.clientWidth > 0;
      if (shown) map.invalidateSize({ pan: false });
      setVisible(shown);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      // halt a running pan; the map may already be torn down by then, which is fine
      try { map.stop(); } catch { /* already removed */ }
    };
  }, [map]);
  return null;
}

export default function ExploreMap({ origin, pins = [], shops = [], activeId, onSelect, route, path, className, label = "Map of nearby places" }: {
  origin: { lat: number; lng: number; label: string } | null;
  pins?: Pin[];
  /** rental shops, shown with their own pin; activeId/onSelect refer to shop ids when only shops are given */
  shops?: ShopPin[];
  label?: string;
  activeId?: number | null;
  onSelect?: (id: number) => void;
  /** draw a dashed line from the origin to this place */
  route?: PlaceCard | null;
  /** a street route as [lng, lat] points */
  path?: [number, number][];
  className?: string;
}) {
  const points = useMemo(() => {
    const pts: [number, number][] = [...pins.map((p): [number, number] => [p.place.lat, p.place.lng]), ...shops.map((s): [number, number] => [s.lat, s.lng])];
    if (origin) pts.push([origin.lat, origin.lng]);
    return pts;
  }, [pins, shops, origin]);
  const activePin = pins.find((p) => p.place.id === activeId);
  const activeShop = pins.length ? undefined : shops.find((s) => s.id === activeId);
  const focus: [number, number] | null = activePin ? [activePin.place.lat, activePin.place.lng] : activeShop ? [activeShop.lat, activeShop.lng] : null;
  const center: [number, number] = origin ? [origin.lat, origin.lng] : points[0] ?? [12.9716, 77.5946];

  return (
    <div className={className} role="region" aria-label={label}>
      <MapContainer center={center} zoom={14} scrollWheelZoom className="h-full w-full rounded-[inherit]" attributionControl>
        <TileLayer url={TILES} attribution={ATTRIBUTION} maxZoom={19} />
        <Fit points={points} focus={focus} />
        {origin && (
          <Marker position={[origin.lat, origin.lng]} icon={originIcon} zIndexOffset={1000}>
            <Popup><strong>You start here</strong><br />{origin.label}</Popup>
          </Marker>
        )}
        {origin && route && (
          <Polyline positions={[[origin.lat, origin.lng], [route.lat, route.lng]]} pathOptions={{ color: "#03233A", weight: 3, dashArray: "6 8" }} />
        )}
        {path && path.length > 1 && <Polyline positions={path.map(([x, y]) => [y, x] as [number, number])} pathOptions={{ color: "#E8703A", weight: 6 }} />}
        {pins.map(({ place, distanceKm }) => (
          <Marker key={place.id} position={[place.lat, place.lng]} icon={pinIcon(place, place.id === activeId)}
            zIndexOffset={place.id === activeId ? 500 : 0}
            eventHandlers={{ click: () => onSelect?.(place.id) }}>
            <Popup>
              <strong>{place.name}</strong><br />
              {CATEGORY[place.category].label}{distanceKm != null ? ` · ${km(distanceKm)}` : ""}<br />
              <a href={`/explore/${place.id}`}>Details &amp; directions →</a>
            </Popup>
          </Marker>
        ))}
        {shops.map((s) => {
          const on = !pins.length && s.id === activeId;
          return (
            <Marker key={`shop-${s.id}`} position={[s.lat, s.lng]} icon={shopIcon(on, s.emoji)} zIndexOffset={on ? 500 : 0}
              eventHandlers={{ click: () => { if (!pins.length) onSelect?.(s.id); } }}>
              <Popup>
                <strong>{s.name}</strong><br />
                {s.note && <>{s.note}<br /></>}
                <a href={s.href}>{s.linkText ?? "See vehicles"} →</a>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
