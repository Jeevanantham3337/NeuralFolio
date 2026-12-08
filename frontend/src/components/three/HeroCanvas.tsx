"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { subscribeScene } from "@/lib/scene-state";
import { HeroFallback } from "./Fallback";
import { NeuralSphere } from "./NeuralSphere";
import { ParticleField } from "./ParticleField";
import { useGraphicsTier, usePrefersReducedMotion } from "./useGraphicsTier";

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <HeroFallback /> : this.props.children;
  }
}

function SceneInvalidator() {
  // With frameloop="demand" (reduced motion / hidden) the scene still has to follow scroll,
  // section changes and resizes. One render per event; no continuous loop.
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    window.addEventListener("scroll", invalidate as () => void, { passive: true });
    const off = subscribeScene(() => invalidate());
    return () => {
      window.removeEventListener("scroll", invalidate as () => void);
      off();
    };
  }, [invalidate]);
  return null;
}

export default function HeroCanvas() {
  const tier = useGraphicsTier();
  const reduced = usePrefersReducedMotion();
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  if (tier === null || tier === "none") return <HeroFallback />;

  const high = tier === "high";
  const animate = !reduced;
  const running = animate && tabVisible;

  // Fixed backdrop: the sphere stays on screen, shrinks and drifts to a corner while scrolling.
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0">
      <SceneBoundary>
        <Canvas
          frameloop={running ? "always" : "demand"}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 3.4], fov: 50 }}
          gl={{ antialias: high, alpha: true, powerPreference: "high-performance" }}
          style={{ pointerEvents: "none" }}
          eventSource={typeof document !== "undefined" ? document.body : undefined}
        >
          <SceneInvalidator />
          <NeuralSphere
            nodeCount={high ? 220 : 90}
            neighbours={high ? 4 : 3}
            animate={animate}
          />
          <ParticleField count={high ? 800 : 220} animate={animate} />
        </Canvas>
      </SceneBoundary>
    </div>
  );
}
