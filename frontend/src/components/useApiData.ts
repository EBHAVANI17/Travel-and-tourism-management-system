"use client";
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

/** Loads signed-in data; sends the user to login on 401. */
export function useApiData<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const load = useCallback(async () => {
    if (!path) return;
    try { setData(await api<T>(path)); setError(null); }
    catch (e) {
      const err = e as ApiError;
      if (err.status === 401) { router.replace(`/login?next=${encodeURIComponent(pathname)}`); return; }
      setError({ status: err.status, message: err.message });
    }
  }, [path, router, pathname]);

  useEffect(() => { load(); }, [load]);
  return { data, error, reload: load, setData };
}
