"use client";
import Link from "next/link";
import { useEffect } from "react";
import type { ChatCard } from "@/lib/types";
import { when } from "@/lib/format";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/PageHeader";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { useApiData } from "@/components/useApiData";

export default function MessagesPage() {
  const { user } = useAuth();
  const { data, error, reload } = useApiData<ChatCard[]>("/chats");
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) reload(); }, 30_000); return () => clearInterval(t); }, [reload]);
  return (
    <>
      <PageHeader eyebrow="Inbox" title="Messages" />
      <section className="container mt-6 max-w-3xl">
        <Alert>{error?.message}</Alert>
        {!data ? !error && <Loading /> : data.length === 0 ? (
          <div className="card p-10 text-center"><h2 className="text-xl">No messages yet</h2>
            {user?.role !== "AGENCY" && <Link href="/agencies" className="btn-primary mt-5">Find an agency</Link>}</div>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {data.map((c) => (
              <li key={c.id}><Link prefetch={false} href={`/messages/${c.id}`} className="flex items-center gap-4 p-4 transition hover:bg-mist/60">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy-wash font-semibold" aria-hidden>{c.with[0]?.toUpperCase()}</span>
                <span className="min-w-0 flex-1"><span className={c.unread ? "block truncate font-bold" : "block truncate font-semibold"}>{c.with}</span>
                  <span className={`block truncate text-sm ${c.unread ? "text-ink" : "text-ink-muted"}`}>{c.lastMine && "You: "}{c.last}</span></span>
                <span className="grid shrink-0 justify-items-end gap-1 text-xs text-ink-muted">{when(c.lastAt)}
                  {c.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-orange px-1.5 font-bold text-ink"><span className="sr-only">Unread: </span>{c.unread}</span>}</span>
              </Link></li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
