import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";

/** `light` is for dark backgrounds. Both files are made by brand/make.py. */
export function Logo({ light = false, className = "h-12" }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className="inline-block shrink-0" aria-label="Travvy home">
      <Image src={light ? "/brand/logo-light.png" : "/brand/logo.png"} alt="" width={640} height={266} sizes="160px" priority className={clsx("w-auto", className)} />
    </Link>
  );
}
