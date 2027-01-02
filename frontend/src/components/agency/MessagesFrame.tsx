"use client";
import { useAuth } from "../AuthProvider";
import { ConsoleShell } from "../console/ConsoleShell";

/** Agencies read their messages inside the console, travellers on the ordinary site. */
export function MessagesFrame({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return user?.role === "AGENCY" ? <ConsoleShell>{children}</ConsoleShell> : <>{children}</>;
}
