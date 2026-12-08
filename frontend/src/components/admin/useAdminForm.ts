"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import type { ActionState } from "@/lib/action-state";

/**
 * Wraps a server action for an admin form.
 *
 * We submit through onSubmit rather than <form action> because React 19 resets uncontrolled
 * fields after a form action finishes, which would wipe the user's input on a validation error.
 * `new FormData(form, submitter)` still includes the clicked button's name/value (the intent).
 */
export function useAdminForm(
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>,
  opts: { resetOnSuccess?: boolean } = {},
) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  const ref = useRef<HTMLFormElement>(null);
  const reset = opts.resetOnSuccess;

  useEffect(() => {
    if (reset && state.ok) ref.current?.reset();
  }, [state, reset]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(() => formAction(fd));
  }

  return { state, pending, onSubmit, ref };
}
