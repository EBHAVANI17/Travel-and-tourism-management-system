/** Hotels and rental shops run on their own local time. Without a zone, these use the visitor's device. */
const known = (zone?: string) => { try { if (zone) new Intl.DateTimeFormat("en", { timeZone: zone }); return zone; } catch { return undefined; } };

/** Now at a place, as the "YYYY-MM-DDTHH:mm" value of a datetime-local input. */
export function localNow(zone?: string, plusMinutes = 0) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: known(zone), hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(new Date(Date.now() + plusMinutes * 60000));
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export const localToday = (zone?: string) => localNow(zone).slice(0, 10);

const OPTS = { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" } as const;
/** An exact moment, as the clock at `zone` shows it. */
export const when = (iso: string, zone?: string) => new Intl.DateTimeFormat("en-IN", { ...OPTS, timeZone: known(zone) }).format(new Date(iso));
/** A datetime-local value, as typed. */
export const whenTyped = (local: string) => new Intl.DateTimeFormat("en-IN", { ...OPTS, timeZone: "UTC" }).format(new Date(`${local}:00Z`));

/** "4:05 pm" at a place right now, or "" when that is also the visitor's own time. */
export function clockAt(zone?: string) {
  const there = localNow(zone);
  if (!zone || there === localNow()) return "";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", hour: "numeric", minute: "2-digit" }).format(new Date(`${there}:00Z`));
}
