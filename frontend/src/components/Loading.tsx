export function Loading() {
  return (
    <div className="container mt-10 grid gap-4" aria-busy="true" aria-label="Loading">
      {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-paper" />)}
    </div>
  );
}
