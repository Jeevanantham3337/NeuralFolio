import Link from "next/link";
import type { ReactNode } from "react";
import type { ActionState } from "@/lib/action-state";

export const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-violet disabled:opacity-50";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-electric to-violet px-4 py-2.5 text-sm font-medium text-white transition hover:brightness-110 disabled:opacity-60";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10 disabled:opacity-60";
export const btnIcon =
  "rounded-lg p-2 text-muted transition hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-30";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: "draft" | "published" }) {
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs ${
        status === "published" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
      }`}
    >
      {status === "published" ? "Published" : "Draft"}
    </span>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`grid content-start gap-1.5 text-sm ${className}`}>
      <span className="text-muted">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-muted/70">{hint}</span>}
      {error && (
        <span role="alert" className="text-xs text-red-300">
          {error}
        </span>
      )}
    </label>
  );
}

export function FormCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="glass rounded-2xl p-5 sm:p-6">
      <h2 className="font-medium">{title}</h2>
      {description && <p className="mt-1 text-xs text-muted">{description}</p>}
      <div className="mt-5 grid gap-5">{children}</div>
    </section>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
        {state.error}
      </p>
    );
  if (state.ok && state.message)
    return (
      <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
        {state.message}
      </p>
    );
  return null;
}

/**
 * Save buttons. The first button is always the "keep current status" action, so pressing
 * Enter inside a field never publishes or unpublishes by accident.
 */
export function FormActions({
  pending,
  isNew,
  status,
  cancelHref,
  previewHref,
}: {
  pending: boolean;
  isNew: boolean;
  status: "draft" | "published";
  cancelHref: string;
  previewHref?: string;
}) {
  const published = !isNew && status === "published";
  const buttons = published
    ? [
        { intent: "publish", label: "Save changes", primary: true },
        { intent: "draft", label: "Unpublish", primary: false },
      ]
    : [
        { intent: "draft", label: isNew ? "Save as draft" : "Save draft", primary: false },
        { intent: "publish", label: "Publish", primary: true },
      ];
  return (
    <div className="flex flex-wrap items-center gap-3">
      {buttons.map((b) => (
        <button
          key={b.intent}
          type="submit"
          name="intent"
          value={b.intent}
          disabled={pending}
          className={b.primary ? btnPrimary : btnGhost}
        >
          {b.label}
        </button>
      ))}
      <Link href={cancelHref} className={btnGhost}>
        Cancel
      </Link>
      {previewHref && (
        <Link href={previewHref} className="text-sm text-cyan hover:underline">
          Preview
        </Link>
      )}
      {pending && <span className="text-xs text-muted">Saving…</span>}
    </div>
  );
}

export function ListCard({ children }: { children: ReactNode }) {
  return <ul className="glass divide-y divide-white/5 rounded-2xl">{children}</ul>;
}

export function ListRow({ children }: { children: ReactNode }) {
  return <li className="flex flex-wrap items-center justify-between gap-3 p-4">{children}</li>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="glass rounded-2xl p-6 text-sm text-muted">{children}</p>;
}
