"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";

/**
 * Prices in the traveller's own money. Everything is charged in rupees, so converted amounts always
 * carry "≈" and totals show the rupee amount first. The choice stays on this device.
 */
type Rates = { asOf: string | null; rates: Record<string, number> };
type Money = { code: string; codes: string[]; asOf: string | null; setCode: (c: string) => void; price: (rupees: number | string) => string };
const KEY = "travvy:currency";
const Ctx = createContext<Money>({ code: "INR", codes: ["INR"], asOf: null, setCode: () => {}, price: inr });

export function convert(rupees: number | string, code: string, rate?: number) {
  if (code === "INR" || !rate) return inr(rupees);
  const v = Number(rupees) * rate;
  // cents only matter on small amounts; Intl knows which currencies have none
  return `≈ ${new Intl.NumberFormat("en", { style: "currency", currency: code, ...(v >= 20 && { maximumFractionDigits: 0, minimumFractionDigits: 0 }) }).format(v)}`;
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Rates>({ asOf: null, rates: {} });
  const [wanted, setWanted] = useState("INR");

  useEffect(() => {
    try { setWanted(localStorage.getItem(KEY) ?? "INR"); } catch { /* storage off */ }
    let timer: ReturnType<typeof setTimeout> | undefined, stopped = false;
    const load = (triesLeft: number) => api<Rates>("/meta/currencies").then((r) => {
      if (stopped) return;
      setData(r);
      // right after a restart the server may still be fetching today's rates
      if (!r.asOf && triesLeft > 0) timer = setTimeout(() => load(triesLeft - 1), 6000);
    }).catch(() => { /* prices stay in rupees */ });
    load(2);
    return () => { stopped = true; clearTimeout(timer); };
  }, []);

  const code = data.rates[wanted] ? wanted : "INR";
  const setCode = useCallback((c: string) => {
    setWanted(c);
    try { localStorage.setItem(KEY, c); } catch { /* storage off */ }
  }, []);
  const value = useMemo<Money>(() => ({
    code, codes: ["INR", ...Object.keys(data.rates).sort()], asOf: data.asOf, setCode, price: (r) => convert(r, code, data.rates[code]),
  }), [code, data, setCode]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useMoney = () => useContext(Ctx);

/** A price in the chosen currency, with the rupee amount on hover. */
export function Price({ amount }: { amount: number | string }) {
  const { code, price } = useMoney();
  return code === "INR" ? <>{inr(amount)}</> : <span title={`${inr(amount)}, the amount charged`}>{price(amount)}</span>;
}

/** Under a rupee total: about how much that is, and that rupees are what is charged. Nothing when rupees are chosen. */
export function AboutTotal({ amount, className }: { amount: number | string; className?: string }) {
  const { code, price, asOf } = useMoney();
  if (code === "INR") return null;
  return <p className={clsx("text-xs text-ink-muted", className)}>{price(amount)} at the {asOf} reference rate. You are charged in rupees (₹); your bank sets the final rate.</p>;
}

/** Hidden while there are no rates to convert with. */
export function CurrencyPicker({ className }: { className?: string }) {
  const { code, codes, setCode } = useMoney();
  const names = useMemo(() => { try { return new Intl.DisplayNames("en", { type: "currency" }); } catch { return null; } }, []);
  if (codes.length < 2) return null;
  return (
    <span className={clsx("relative inline-flex min-h-10 items-center gap-1 rounded-full px-2.5 text-[15px] font-medium text-ink transition focus-within:ring-2 focus-within:ring-navy hover:bg-navy-wash", className)}>
      <span aria-hidden>{code}</span><ChevronDown size={14} aria-hidden />
      <select aria-label="Show prices in" title="Show prices in" value={code} onChange={(e) => setCode(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0">
        {codes.map((c) => <option key={c} value={c}>{c} · {names?.of(c) ?? c}</option>)}
      </select>
    </span>
  );
}
