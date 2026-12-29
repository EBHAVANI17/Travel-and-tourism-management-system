import type { LucideIcon } from "lucide-react";
import { img } from "@/lib/format";

/** A listing's photo, or its icon on a soft gradient when the partner hasn't added one. Fills its parent. */
export function Cover({ src, icon: Icon, width = 800 }: { src?: string | null; icon: LucideIcon; width?: number }) {
  if (!src) return (
    <span className="absolute inset-0 grid place-items-center bg-gradient-to-br from-navy-wash to-peach text-navy" aria-hidden><Icon size={34} strokeWidth={1.4} /></span>
  );
  // partners can link photos from any site, so these don't go through the image optimiser
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={img(src, width)} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />;
}
