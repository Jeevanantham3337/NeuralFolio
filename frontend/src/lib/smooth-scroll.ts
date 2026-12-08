import type Lenis from "lenis";

/** Lets non-React code (navbar) drive the same smooth-scroll instance the page uses. */
let instance: Lenis | null = null;

export function setLenis(l: Lenis | null) {
  instance = l;
}

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (instance && !reduced) {
    instance.scrollTo(el, { offset: id === "top" ? 0 : -72, duration: 1.1 });
  } else {
    const top = id === "top" ? 0 : el.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  }
  // Keyboard / screen-reader users: move focus to the section without a second scroll.
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
  history.replaceState(null, "", id === "top" ? window.location.pathname : `#${id}`);
}
