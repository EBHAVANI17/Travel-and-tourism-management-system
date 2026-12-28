"use client";
import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { date } from "@/lib/format";
import type { PackageDetail, Review } from "@/lib/types";
import { useAuth } from "../AuthProvider";
import { Alert } from "../Alert";
import { Stars } from "../Stars";

export function Reviews({ packageId, initial, count }: { packageId: number; initial: Review[]; count: number }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState(initial);
  const [canReview, setCanReview] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  // the public page is rendered without the user's cookie; ask again as the user
  useEffect(() => {
    if (!user) { setCanReview(false); return; }
    api<PackageDetail>(`/packages/${packageId}`).then((p) => setCanReview(!!p.canReview)).catch(() => {});
  }, [user, packageId]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const comment = String(new FormData(e.currentTarget).get("comment") ?? "");
    if (!rating) { setMsg({ err: "Pick 1 to 5 stars." }); return; }
    try {
      const r = await api<Review>(`/packages/${packageId}/reviews`, { body: { rating, comment } });
      setReviews([r, ...reviews]); setCanReview(false); setMsg({ ok: "Thank you for sharing your experience!" });
    } catch (err) { setMsg({ err: (err as Error).message }); }
  }

  return (
    <article id="reviews" className="border-t border-line py-8">
      <h2 className="text-2xl font-semibold">Reviews <span className="text-ink-muted">({Math.max(count, reviews.length)})</span></h2>
      <Alert kind="success">{msg.ok}</Alert>
      {canReview && (
        <form onSubmit={submit} className="card mt-5 grid gap-3 p-5">
          <p className="font-semibold">How was your trip?</p>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((i) => (
              <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={`${i} stars`}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} onClick={() => setRating(i)}
                className={clsx("transition hover:scale-110", (hover || rating) >= i ? "text-sun" : "text-line")}>
                <Star size={30} fill="currentColor" />
              </button>
            ))}
          </div>
          <textarea name="comment" className="input" rows={3} minLength={10} maxLength={1000} required placeholder="What did you love? Any tips for other travellers?" />
          <Alert>{msg.err}</Alert>
          <button className="btn-primary justify-self-start">Post review</button>
        </form>
      )}
      {reviews.length === 0 ? (
        <p className="mt-4 text-ink-muted">No reviews yet. Reviews come only from travellers who booked this trip.</p>
      ) : (
        <ul className="mt-5 grid gap-4">
          {reviews.map((r) => (
            <li key={r.id} className="flex gap-4 border-b border-line pb-4 last:border-0">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy font-bold text-paper">{r.authorName[0]}</span>
              <div>
                <p className="flex flex-wrap items-center gap-2"><strong>{r.authorName}</strong><Stars value={r.rating} /></p>
                <p className="mt-1 text-ink-soft">{r.comment}</p>
                <p className="mt-1 text-xs text-ink-muted">{r.createdAt ? date(r.createdAt.slice(0, 10)) : ""} · Verified booking</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
