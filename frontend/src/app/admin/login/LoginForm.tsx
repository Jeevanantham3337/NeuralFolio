"use client";

import { useActionState } from "react";
import { Loader2, Lock } from "lucide-react";
import { loginAction, type LoginState } from "../actions";

const field =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none transition placeholder:text-muted focus:border-violet";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5 text-sm">
        <span className="text-muted">Email</span>
        <input className={field} name="email" type="email" autoComplete="username" required maxLength={254} />
      </label>
      <label className="grid gap-1.5 text-sm">
        <span className="text-muted">Password</span>
        <input className={field} name="password" type="password" autoComplete="current-password" required maxLength={200} />
      </label>
      {state.error && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-electric to-violet px-5 py-3 text-sm font-medium text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
        Sign in
      </button>
    </form>
  );
}
