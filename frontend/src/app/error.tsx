"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="container grid min-h-[70vh] place-items-center pt-24 text-center">
      <div>
        <h1 className="text-3xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-ink-muted">We hit a bump on the road. Please try again in a moment.</p>
        <button onClick={reset} className="btn-primary mt-8">Try again</button>
      </div>
    </section>
  );
}
