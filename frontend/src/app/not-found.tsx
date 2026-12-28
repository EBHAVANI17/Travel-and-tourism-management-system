import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container grid min-h-[70vh] place-items-center pt-24 text-center">
      <div>
        <p className="text-8xl font-semibold text-navy">404</p>
        <h1 className="mt-4 text-3xl font-semibold">This trail leads nowhere</h1>
        <p className="mt-2 text-ink-muted">The page or trip you were looking for doesn&rsquo;t exist or is no longer available.</p>
        <div className="mt-8 flex justify-center gap-3"><Link href="/" className="btn-primary">Back to home</Link><Link href="/packages" className="btn-ghost">Browse packages</Link></div>
      </div>
    </section>
  );
}
