import { ArrowDown, Code2, Mail, Network } from "lucide-react";
import { HeroScene } from "@/components/three/HeroScene";
import { Reveal } from "@/components/ui/Reveal";
import type { PublicProfile } from "@/server/content";

export function Hero({ profile }: { profile: PublicProfile }) {
  return (
    <section id="top" className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <HeroScene />
      {/* Grid and vignette both fade out toward the bottom so the hero blends into the next section. */}
      <div
        aria-hidden
        className="bg-grid pointer-events-none absolute inset-0"
        style={{
          maskImage: "linear-gradient(to bottom, #000 40%, transparent 95%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 40%, transparent 95%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#0b0d12_80%)]"
        style={{
          maskImage: "linear-gradient(to bottom, #000 35%, transparent 90%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 35%, transparent 90%)",
        }}
      />
      <div className="relative z-10 mx-auto max-w-3xl px-5 text-center">
        <Reveal>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan">{profile.title}</p>
          <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            {profile.headline.split(" ").slice(0, -2).join(" ")}{" "}
            <span className="text-gradient">{profile.headline.split(" ").slice(-2).join(" ")}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base text-muted sm:text-lg">{profile.subtitle}</p>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#projects"
              className="rounded-full bg-gradient-to-r from-electric to-violet px-6 py-3 text-sm font-medium text-white shadow-lg shadow-violet/30 transition hover:brightness-110"
            >
              View projects
            </a>
            <a href="#contact" className="glass rounded-full px-6 py-3 text-sm font-medium transition hover:bg-white/10">
              Get in touch
            </a>
            {profile.resumeUrl && (
              <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="glass rounded-full px-6 py-3 text-sm font-medium transition hover:bg-white/10">
                Resume
              </a>
            )}
          </div>
          <div className="mt-6 flex justify-center gap-1 text-muted">
            {profile.github && (
              <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="rounded-full p-3 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan"><Code2 size={20} /></a>
            )}
            {profile.linkedin && (
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="rounded-full p-3 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan"><Network size={20} /></a>
            )}
            <a href={`mailto:${profile.email}`} aria-label="Email" className="rounded-full p-3 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan"><Mail size={20} /></a>
          </div>
        </Reveal>
      </div>
      <a href="#about" aria-label="Scroll down" className="absolute bottom-5 z-10 animate-bounce p-3 text-muted">
        <ArrowDown size={20} />
      </a>
    </section>
  );
}
