/**
 * Tiny shared store between the DOM (scroll-spy in the navbar) and the Three.js scene.
 * Mutable on purpose: the render loop reads it every frame, React never re-renders for it.
 */

/** Accent per section id. Subtle: the scene only mixes a fraction of this into its palette. */
export const SECTION_TINTS: Record<string, string> = {
  top: "#8b5cf6",
  about: "#22d3ee",
  skills: "#8b5cf6",
  experience: "#3b82f6",
  projects: "#a78bfa",
  achievements: "#22d3ee",
  education: "#3b82f6",
  certifications: "#8b5cf6",
  contact: "#22d3ee",
};

type Listener = () => void;

const listeners = new Set<Listener>();

export const sceneState = {
  activeSection: "top",
  tint: SECTION_TINTS.top,
};

export function setActiveSection(id: string) {
  if (sceneState.activeSection === id) return;
  sceneState.activeSection = id;
  sceneState.tint = SECTION_TINTS[id] ?? SECTION_TINTS.top;
  listeners.forEach((l) => l());
}

export function subscribeScene(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
