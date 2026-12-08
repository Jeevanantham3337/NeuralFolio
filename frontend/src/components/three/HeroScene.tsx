"use client";

import dynamic from "next/dynamic";
import { HeroFallback } from "./Fallback";

// three / R3F are only fetched on the client, after first paint.
const HeroCanvas = dynamic(() => import("./HeroCanvas"), {
  ssr: false,
  loading: () => <HeroFallback />,
});

export function HeroScene() {
  return <HeroCanvas />;
}
