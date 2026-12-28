"use client";
import { useSyncExternalStore } from "react";

/** Trips and stays a traveller hearts. Kept only on this device (localStorage), so it works without an account. */
export interface SavedItem { key: string; kind: "Trip" | "Stay"; title: string; sub: string; image?: string | null; price: string; href: string; }

const KEY = "travvy:saved";
const EMPTY: SavedItem[] = [];
let cache: SavedItem[] | null = null;
const listeners = new Set<() => void>();

function read(): SavedItem[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(v) ? v.filter((i) => i && typeof i.key === "string" && typeof i.href === "string" && i.href.startsWith("/") && !i.href.startsWith("//")) : EMPTY;
  } catch { cache = EMPTY; }
  return cache!;
}

export function toggleSaved(item: SavedItem) {
  const now = read();
  cache = now.some((i) => i.key === item.key) ? now.filter((i) => i.key !== item.key) : [item, ...now].slice(0, 100);
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage off: kept until the page closes */ }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } }; // another tab
  listeners.add(l);
  window.addEventListener("storage", other);
  return () => { listeners.delete(l); window.removeEventListener("storage", other); };
}

export const useSaved = () => useSyncExternalStore(subscribe, read, () => EMPTY);
