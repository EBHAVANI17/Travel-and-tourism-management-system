"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "../AuthProvider";

/** Sent when a conversation has been opened, so the count goes down at once. */
export const READ = "travvy:read";

/** Messages not read yet: looked up on every page and once a minute while the page is in view. */
export function useUnread() {
  const { user } = useAuth();
  const path = usePathname();
  const [n, setN] = useState(0);
  const id = user?.id;
  useEffect(() => {
    if (!id) { setN(0); return; }
    let off = false;
    const look = () => { if (!document.hidden) api<{ unread: number }>("/chats/unread").then((r) => { if (!off) setN(r.unread); }).catch(() => {}); };
    look();
    const t = setInterval(look, 60_000);
    window.addEventListener(READ, look);
    return () => { off = true; clearInterval(t); window.removeEventListener(READ, look); };
  }, [id, path]);
  return n;
}
