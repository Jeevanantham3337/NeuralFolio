"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { Menu, X } from "lucide-react";
import { scrollToSection } from "@/lib/smooth-scroll";
import { setActiveSection } from "@/lib/scene-state";

const LINKS = [
  ["About", "about"],
  ["Skills", "skills"],
  ["Experience", "experience"],
  ["Projects", "projects"],
  ["Achievements", "achievements"],
  ["Education", "education"],
  ["Contact", "contact"],
] as const;

type Link = readonly [label: string, id: string];

/** Tracks which section crosses a band near the middle of the viewport. */
function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState<string>("top");
  const key = ids.join("|");

  useEffect(() => {
    const order = ["top", ...key.split("|").filter(Boolean)];
    const els = order
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const visible = new Set<string>();
    const pick = () => {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const next = atBottom
        ? els[els.length - 1].id
        : (order.find((id) => visible.has(id)) ?? (window.scrollY < 80 ? "top" : null));
      if (next) {
        setActive(next);
        setActiveSection(next);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        pick();
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    window.addEventListener("scroll", pick, { passive: true });
    pick();
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", pick);
    };
  }, [key]);

  return active;
}

export function Navbar({ name, sections }: { name: string; /** ids of sections that actually render */ sections: string[] }) {
  const [open, setOpen] = useState(false);
  const available: readonly Link[] = LINKS.filter(([, id]) => sections.includes(id));
  const reduced = useReducedMotion();
  const toggle = useRef<HTMLButtonElement>(null);

  const active = useScrollSpy(available.map(([, id]) => id));

  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  const progress = reduced ? scrollYProgress : smooth;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (e: React.MouseEvent, id: string) => {
    // Let modified clicks (new tab etc.) behave natively.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setOpen(false);
    scrollToSection(id);
  };

  const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <motion.div
        aria-hidden
        className="absolute inset-x-0 top-0 h-0.5 origin-left bg-gradient-to-r from-electric via-violet to-cyan"
        style={{ scaleX: progress }}
      />
      <a
        href="#main"
        className="absolute left-4 top-3 -translate-y-24 rounded-lg bg-background px-3 py-2 text-sm text-white focus:translate-y-0 focus-visible:outline-2 focus-visible:outline-cyan"
      >
        Skip to content
      </a>
      <nav
        aria-label="Primary"
        className="glass mx-auto mt-3 flex max-w-6xl items-center justify-between rounded-2xl px-5 py-3 sm:mx-6 lg:mx-auto"
      >
        <a
          href="#top"
          onClick={(e) => go(e, "top")}
          className={`rounded py-2 text-sm font-semibold tracking-tight ${focusRing}`}
        >
          <span className="text-gradient">{name}</span>
        </a>
        <ul className="hidden items-center gap-1 text-sm md:flex">
          {available.map(([label, id]) => {
            const isActive = active === id;
            return (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={(e) => go(e, id)}
                  aria-current={isActive ? "location" : undefined}
                  className={`relative block rounded-full px-3 py-1.5 transition-colors ${focusRing} ${
                    isActive ? "text-white" : "text-muted hover:text-white"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      aria-hidden
                      className="absolute inset-0 rounded-full bg-white/10 ring-1 ring-white/15"
                      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">{label}</span>
                </a>
              </li>
            );
          })}
        </ul>
        <button
          ref={toggle}
          className={`rounded p-2.5 md:hidden ${focusRing}`}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.ul
            id="mobile-nav"
            initial={reduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="glass mx-3 mt-2 flex flex-col gap-1 rounded-2xl p-3 md:hidden"
          >
            {available.map(([label, id]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={(e) => go(e, id)}
                  aria-current={active === id ? "location" : undefined}
                  className={`block rounded-lg px-3 py-2 text-sm ${focusRing} ${
                    active === id ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5"
                  }`}
                >
                  {label}
                </a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
