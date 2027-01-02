"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Send } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
import type { Chat } from "@/lib/types";
import { when } from "@/lib/format";
import { Loading } from "@/components/Loading";
import { Alert } from "@/components/Alert";
import { READ } from "@/components/agency/useUnread";
import { useApiData } from "@/components/useApiData";

export default function ChatPage({ params }: { params: { id: string } }) {
  const path = `/chats/${/^\d+$/.test(params.id) ? params.id : "0"}`;
  const { data, error, reload, setData } = useApiData<Chat>(path);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const count = data?.lines.length ?? 0;

  const gone = error?.status === 404;
  useEffect(() => { if (gone) return; const t = setInterval(() => { if (!document.hidden) reload(); }, 8000); return () => clearInterval(t); }, [reload, gone]);
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; if (count) window.dispatchEvent(new Event(READ)); }, [count]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setFailed("");
    try { setData(await api<Chat>(path, { body: { message: text } })); setText(""); }
    catch (err) { setFailed((err as Error).message); }
    setBusy(false);
  }

  return (
    <section className="container max-w-3xl pt-24 sm:pt-28 console:pt-8">
      <Link prefetch={false} href="/messages" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-soft hover:text-ink"><ArrowLeft size={16} aria-hidden /> Messages</Link>
      {!data ? error ? <Alert>{error.status === 404 ? "Conversation not found." : error.message}</Alert> : <Loading /> : (
        <div className="card flex h-[calc(100dvh-220px)] min-h-[360px] flex-col overflow-hidden app:h-[calc(100dvh-240px-env(safe-area-inset-bottom))]">
          <h1 className="border-b border-line px-5 py-4 text-2xl">{data.agencyId ? <Link href={`/agencies/${data.agencyId}`} className="underline-offset-4 hover:underline">{data.with}</Link> : data.with}</h1>
          <ol ref={list} tabIndex={0} aria-label="Conversation" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
            {data.lines.map((l) => (
              <li key={l.id} className={clsx("flex flex-col", l.mine ? "items-end" : "items-start")}>
                <div className={clsx("max-w-[85%] rounded-3xl px-4 py-2.5", l.mine ? "rounded-br-lg bg-navy text-paper" : "rounded-bl-lg bg-navy-wash")}>
                  {l.packageId && <Link href={`/packages/${l.packageId}`} className="mb-1 block text-sm font-semibold underline underline-offset-4">{l.packageName}</Link>}
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{l.body}</p>
                </div>
                <span className="mt-1 px-2 text-xs text-ink-muted"><span className="sr-only">{l.mine ? "You, " : `${data.with}, `}</span>{when(l.at)}</span>
              </li>
            ))}
          </ol>
          <form onSubmit={send} className="border-t border-line p-3">
            {failed && <div className="mb-2"><Alert>{failed}</Alert></div>}
            <div className="flex items-end gap-2">
              <textarea aria-label="Write a message" className="input max-h-40 min-h-12 flex-1" rows={1} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message"
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
              <button disabled={busy || !text.trim()} aria-label="Send" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-navy text-paper transition disabled:opacity-40"><Send size={18} aria-hidden /></button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
