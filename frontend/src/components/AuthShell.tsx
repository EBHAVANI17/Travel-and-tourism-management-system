import Image from "next/image";
import Link from "next/link";
import { img } from "@/lib/format";

export function AuthShell({ image, quote, by, children }: { image: string; quote: string; by: string; children: React.ReactNode }) {
  return (
    <section className="px-3 pt-[88px] sm:px-5">
      <div className="grid min-h-[calc(100vh-110px)] overflow-hidden rounded-4xl bg-paper lg:grid-cols-2">
        <div className="relative hidden lg:block" aria-hidden>
          <Image src={img(image, 1400)} alt="" fill priority sizes="50vw" className="animate-zoom object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
          <figure className="absolute inset-x-10 bottom-10 text-paper">
            <blockquote className="text-2xl font-semibold leading-snug">{quote}</blockquote>
            <figcaption className="mt-2 text-sm text-paper/70">{by}</figcaption>
          </figure>
        </div>
        <div className="grid place-items-center px-6 py-12 app:px-3 app:py-6">{children}
          {/* the app has no footer */}
          <p className="mt-8 hidden gap-6 text-sm text-ink-soft underline underline-offset-4 app:flex"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact">Help</Link></p></div>
      </div>
    </section>
  );
}
