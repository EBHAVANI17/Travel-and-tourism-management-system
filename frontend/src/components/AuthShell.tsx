import Image from "next/image";
import { img } from "@/lib/format";

export function AuthShell({ image, quote, by, children }: { image: string; quote: string; by: string; children: React.ReactNode }) {
  return (
    <section className="px-3 pt-[88px] sm:px-5">
      <div className="grid min-h-[calc(100vh-110px)] overflow-hidden rounded-[2.5rem] bg-paper lg:grid-cols-2">
        <div className="relative hidden lg:block" aria-hidden>
          <Image src={img(image, 1400)} alt="" fill priority sizes="50vw" className="animate-zoom object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
          <figure className="absolute inset-x-10 bottom-10 text-paper">
            <blockquote className="text-2xl font-semibold leading-snug">{quote}</blockquote>
            <figcaption className="mt-2 text-sm text-paper/70">{by}</figcaption>
          </figure>
        </div>
        <div className="grid place-items-center px-6 py-12">{children}</div>
      </div>
    </section>
  );
}
