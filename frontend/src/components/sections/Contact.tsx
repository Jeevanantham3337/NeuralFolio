"use client";

import { useActionState } from "react";
import { Section } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { sendContactMessage, type ContactState } from "@/app/contact/actions";

const field =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none transition placeholder:text-muted focus:border-violet";

function Err({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={id} className="mt-1 text-xs text-red-300">
      {text}
    </p>
  ) : null;
}

export function Contact({ email }: { email: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, {});
  const e = state.fieldErrors ?? {};

  return (
    <Section id="contact" eyebrow="08 / Contact" title="Let's talk">
      <Reveal>
        {state.ok ? (
          <div role="status" className="glass mx-auto max-w-2xl rounded-2xl p-8 text-center">
            <h3 className="text-lg font-semibold">Message sent</h3>
            <p className="mt-2 text-sm text-muted">Thanks for reaching out. I&apos;ll get back to you soon.</p>
          </div>
        ) : (
          <form action={action} className="glass mx-auto grid max-w-2xl gap-4 rounded-2xl p-6 sm:p-8" aria-label="Contact form">
            {state.error && (
              <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {state.error}
              </p>
            )}
            {/* Honeypot: hidden from people and assistive tech, bots tend to fill it. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <input className={field} name="name" placeholder="Name" required maxLength={100} autoComplete="name" aria-label="Name" aria-describedby="e-name" />
                <Err id="e-name" text={e.name} />
              </div>
              <div>
                <input className={field} name="email" type="email" placeholder="Email" required maxLength={254} autoComplete="email" aria-label="Email" aria-describedby="e-email" />
                <Err id="e-email" text={e.email} />
              </div>
            </div>
            <div>
              <input className={field} name="subject" placeholder="Subject" required maxLength={150} aria-label="Subject" aria-describedby="e-subject" />
              <Err id="e-subject" text={e.subject} />
            </div>
            <div>
              <textarea className={field} name="message" placeholder="Message" rows={5} required minLength={10} maxLength={5000} aria-label="Message" aria-describedby="e-message" />
              <Err id="e-message" text={e.message} />
            </div>
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-gradient-to-r from-electric to-violet px-6 py-3 text-sm font-medium text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {pending ? "Sending…" : "Send message"}
            </button>
            <p className="text-center text-xs text-muted">
              Or email <a href={`mailto:${email}`} className="text-cyan hover:underline">{email}</a>
            </p>
          </form>
        )}
      </Reveal>
    </Section>
  );
}
