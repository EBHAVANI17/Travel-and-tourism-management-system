"use client";
import clsx from "clsx";
import { Heart } from "lucide-react";
import { toggleSaved, useSaved, type SavedItem } from "@/lib/saved";

export function SaveButton({ item, className }: { item: SavedItem; className?: string }) {
  const on = useSaved().some((i) => i.key === item.key);
  return (
    <button type="button" aria-pressed={on} aria-label={`Save ${item.title}`} onClick={() => toggleSaved(item)}
      className={clsx("grid h-11 w-11 place-items-center rounded-full bg-paper/95 shadow-soft transition hover:scale-105", className)}>
      <Heart size={18} strokeWidth={1.7} className={on ? "text-orange" : "text-ink"} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
