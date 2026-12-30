import Image from "next/image";
import { img } from "@/lib/format";
import { Reveal } from "./Motion";

/** Top band of every inner page. With `image`, a photo fades in from the right. */
export function PageHeader({ eyebrow, title, text, image, children }: { eyebrow: string; title: React.ReactNode; text?: string; image?: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-r from-navy-wash via-cream to-peach-wash console:bg-none">
      {image && (
        <div className="absolute inset-y-0 right-0 w-full opacity-30 md:w-[58%] md:opacity-100" aria-hidden>
          <Image src={img(image, 1600)} alt="" fill priority sizes="(max-width: 768px) 100vw, 58vw" className="object-cover md:[mask-image:linear-gradient(90deg,transparent,#000_65%)]" />
          {/* keeps the menu readable over dark photos */}
          <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-cream via-cream/75 to-transparent" />
        </div>
      )}
      <div className={`container relative pt-28 sm:pt-32 console:pb-0 console:pt-8 ${image ? "pb-16 sm:pb-24" : "pb-10 sm:pb-12"}`}>
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div className={image ? "max-w-xl" : "max-w-2xl"}>
            <p className="eyebrow console:hidden">{eyebrow}</p>
            <h1 className="mt-4 text-[2.5rem] leading-[1.08] sm:text-[3.5rem] console:mt-0 console:text-[2.25rem]">{title}</h1>
            {text && <p className="mt-4 text-lg text-ink-soft console:mt-2 console:text-base">{text}</p>}
          </div>
          {children}
        </Reveal>
      </div>
    </section>
  );
}
