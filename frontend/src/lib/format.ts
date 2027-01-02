const inrFmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export const inr = (n: number | string) => `₹${inrFmt.format(Number(n) || 0)}`;

/** Paise as rupees, with decimals only when there are any. */
export const paise = (n: number) => `₹${(n / 100).toLocaleString("en-IN", { minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

export const date = (iso: string) =>
  new Date(iso + (iso.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const rating = (avg: number, count: number) => (count === 0 ? "New" : Number(avg).toFixed(1));

/** Unsplash images get a sized URL; local images are used as is. */
export const img = (url: string, w = 1200) =>
  url.startsWith("https://images.unsplash.com/") ? `${url}?w=${w}&q=75&auto=format&fit=crop` : url;

export const nights = (days: number) => Math.max(days - 1, 0);

/** Only local paths are allowed as a post-login destination (prevents open redirects). */
export const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") && !n.includes("\\") ? n : null);

/** When a message was sent: the time today, else the day. Browser only (local time). */
export const when = (iso: string) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};
