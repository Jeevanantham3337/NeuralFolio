"use client";

import { useSyncExternalStore } from "react";

export type GraphicsTier = "high" | "low" | "none";

const noop = () => () => {};

function detectTier(): GraphicsTier {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return "none";
  } catch {
    return "none";
  }
  const small = window.matchMedia("(max-width: 767px)").matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  if (cores <= 2 || memory <= 2) return "none";
  if (small || cores <= 4) return "low";
  return "high";
}

let cached: GraphicsTier | null = null;
const getSnapshot = (): GraphicsTier => (cached ??= detectTier());

/** Returns `null` on the server / before hydration so markup never mismatches. */
export function useGraphicsTier(): GraphicsTier | null {
  return useSyncExternalStore<GraphicsTier | null>(noop, getSnapshot, () => null);
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}
