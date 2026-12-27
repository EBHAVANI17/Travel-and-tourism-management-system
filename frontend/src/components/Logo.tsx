import Image from "next/image";
import Link from "next/link";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 text-xl font-bold ${light ? "text-paper" : "text-ink"}`} aria-label="Travvy home">
      <Image src="/logo.svg" alt="" width={34} height={34} priority />
      Travvy
    </Link>
  );
}
