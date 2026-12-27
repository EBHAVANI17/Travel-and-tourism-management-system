import { Reveal } from "./Motion";

export function PageHeader({ eyebrow, title, text, children }: { eyebrow: string; title: React.ReactNode; text?: string; children?: React.ReactNode }) {
  return (
    <section className="px-3 pt-[88px] sm:px-5">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-paper px-6 py-14 sm:px-10 lg:px-14">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime/40 blur-3xl" aria-hidden />
        <Reveal className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">{title}</h1>
            {text && <p className="mt-4 text-lg text-ink-soft">{text}</p>}
          </div>
          {children}
        </Reveal>
      </div>
    </section>
  );
}
