import { BedDouble, Bike, Compass, Map } from "lucide-react";

// the public demo accounts (see the demo SQL); the demo admin is left out on purpose
const PASSWORD = "Demo@1234";
const ACCOUNTS = [
  { login: "asha", label: "Traveller", hint: "Book and track trips", Icon: Compass },
  { login: "coastal", label: "Tour company", hint: "Packages and bookings", Icon: Map },
  { login: "stays", label: "Hotel", hint: "Rooms and guests", Icon: BedDouble },
  { login: "wheels", label: "Rental shop", hint: "Vehicles and pick-ups", Icon: Bike },
];

/** One-tap sign-in for people trying the test site. */
export function DemoAccounts({ busy, onPick }: { busy: boolean; onPick: (login: string, password: string) => void }) {
  return (
    <section aria-labelledby="demo-title" className="mt-2 rounded-3xl bg-navy-wash p-5">
      <h2 id="demo-title" className="text-2xl">Just <em>looking?</em></h2>
      <p className="mt-1 text-sm text-ink-soft">Step into a sample account. They are shared, so other testers see what you do.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {ACCOUNTS.map(({ login, label, hint, Icon }) => (
          <button key={login} type="button" disabled={busy} onClick={() => onPick(login, PASSWORD)}
            className="flex min-h-11 items-start gap-2.5 rounded-2xl bg-paper p-3 text-left shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift disabled:opacity-60">
            <Icon size={18} strokeWidth={1.6} className="mt-0.5 shrink-0 text-navy" aria-hidden />
            <span><span className="block text-sm font-semibold text-ink">{label}</span><span className="block text-xs text-ink-muted">{hint}</span></span>
          </button>
        ))}
      </div>
    </section>
  );
}
