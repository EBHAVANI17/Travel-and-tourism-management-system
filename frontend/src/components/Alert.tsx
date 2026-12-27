import clsx from "clsx";

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role={kind === "error" ? "alert" : "status"} className={clsx("rounded-2xl px-4 py-3 text-sm",
      kind === "error" && "bg-danger/10 text-danger", kind === "success" && "bg-moss-wash text-moss", kind === "info" && "bg-lime-wash text-ink")}>
      {children}
    </p>
  );
}
