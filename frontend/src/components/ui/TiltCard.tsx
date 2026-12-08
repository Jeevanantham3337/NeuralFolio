"use client";

import { useRef, type ReactNode } from "react";

/**
 * CSS-3D pointer tilt with a cursor-following glare and glowing border.
 * No WebGL, so it scales to any number of cards. Disabled for touch and reduced motion.
 */
export function TiltCard({
  children,
  className = "",
  tilt = 1,
}: {
  children: ReactNode;
  className?: string;
  /** Multiplier for tilt amount (use < 1 on large cards). */
  tilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--gx", `${x * 100}%`);
    el.style.setProperty("--gy", `${y * 100}%`);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.style.setProperty("--rx", `${(0.5 - y) * 10 * tilt}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 12 * tilt}deg`);
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div style={{ perspective: 1000 }} className="h-full">
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={reset}
        className={`group relative h-full transition-transform duration-200 ease-out will-change-transform ${className}`}
        style={{
          transform: "rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))",
        }}
      >
        {children}
        {/* soft spotlight */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(340px circle at var(--gx,50%) var(--gy,50%), rgba(139,92,246,0.18), transparent 60%)",
          }}
        />
        {/* border glow that follows the cursor */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] p-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(220px circle at var(--gx,50%) var(--gy,50%), rgba(34,211,238,0.75), transparent 65%)",
            mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            maskComposite: "exclude",
            WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
          }}
        />
      </div>
    </div>
  );
}
