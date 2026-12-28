import Link from "next/link";
import { PageHeader } from "./PageHeader";
import { SITE } from "@/lib/site";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

/** Shared layout for policy pages: contents list, numbered sections, and who to contact. */
export function LegalPage({ eyebrow, title, intro, sections }: { eyebrow: string; title: string; intro: string; sections: LegalSection[] }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} text={intro} />
      <section className="container mt-10 grid gap-10 lg:grid-cols-[240px_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <div className="sticky top-28 grid gap-1 text-sm">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-muted">On this page</p>
            {sections.map((s, i) => <a key={s.id} href={`#${s.id}`} className="rounded-lg px-2 py-1.5 text-ink-soft hover:bg-paper hover:text-moss">{i + 1}. {s.title}</a>)}
          </div>
        </nav>
        <article className="legal card max-w-3xl p-6 sm:p-10">
          <p className="text-sm text-ink-muted">Last updated {SITE.policiesUpdated}</p>
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-28">
              <h2>{i + 1}. {s.title}</h2>
              {s.body}
            </section>
          ))}
          <section className="mt-10 rounded-2xl bg-cream p-5 text-sm">
            <p className="font-semibold">Questions?</p>
            <p className="mt-1 text-ink-soft">
              Write to <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> or use our <Link href="/contact">contact page</Link>. {SITE.legalName}, {SITE.address}.
            </p>
          </section>
        </article>
      </section>
    </>
  );
}
