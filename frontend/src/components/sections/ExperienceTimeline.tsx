"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { Chip } from "@/components/ui/Section";
import type { getExperiences } from "@/server/content";

type Experiences = Awaited<ReturnType<typeof getExperiences>>;

/** Experience timeline: the line draws with scroll, each node + card animates in on entry. */
export function ExperienceTimeline({ items }: { items: Experiences }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const spring = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });
  const draw = reduced ? 1 : spring;

  return (
    <ol ref={ref} className="relative space-y-8 pl-6 sm:pl-8">
      <span aria-hidden className="absolute bottom-0 left-0 top-0 w-px bg-white/10" />
      <motion.span
        aria-hidden
        className="absolute bottom-0 left-0 top-0 w-px origin-top bg-gradient-to-b from-electric via-violet to-cyan shadow-[0_0_8px_rgb(139_92_246/0.8)]"
        style={{ scaleY: draw }}
      />
      {items.map((e) => (
        <li key={e.id} className="relative">
          <motion.span
            aria-hidden
            className="absolute -left-[30px] top-7 h-3 w-3 rounded-full bg-gradient-to-br from-electric to-cyan ring-4 ring-background sm:-left-[38px]"
            initial={{ scale: 0, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true, margin: "0px 0px -35% 0px" }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 18 }}
          >
            <motion.span
              className="absolute inset-0 rounded-full bg-cyan"
              initial={{ scale: 1, opacity: 0.6 }}
              whileInView={{ scale: 3.2, opacity: 0 }}
              viewport={{ once: true, margin: "0px 0px -35% 0px" }}
              transition={reduced ? { duration: 0 } : { duration: 1.1, delay: 0.15 }}
            />
          </motion.span>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -15% 0px" }}
            transition={reduced ? { duration: 0 } : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="glass rounded-2xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="min-w-0 text-lg font-semibold">
                {e.role} <span className="text-muted">· {e.company}</span>
              </h3>
              <span className="shrink-0 font-mono text-xs text-cyan">
                {e.start} – {e.end ?? "Present"}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">{[e.type, e.location].filter(Boolean).join(" · ")}</p>
            {e.description && <p className="mt-3 text-slate-300">{e.description}</p>}
            {(e.responsibilities.length > 0 || e.achievements.length > 0) && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
                {e.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
                {e.achievements.map((a) => (
                  <li key={a} className="text-slate-200">
                    {a}
                  </li>
                ))}
              </ul>
            )}
            {e.tech.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {e.tech.map((t) => (
                  <Chip key={t}>{t}</Chip>
                ))}
              </div>
            )}
          </motion.div>
        </li>
      ))}
    </ol>
  );
}
