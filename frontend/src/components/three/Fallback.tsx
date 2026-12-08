/** Static, WebGL-free stand-in for the hero scene (mobile / low-power / errors). */
export function HeroFallback() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <div className="absolute left-1/2 top-1/2 h-[min(90vw,560px)] w-[min(90vw,560px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.35),rgba(59,130,246,0.18)_45%,transparent_70%)] blur-2xl" />
      <svg
        className="absolute left-1/2 top-1/2 h-[min(80vw,480px)] w-[min(80vw,480px)] -translate-x-1/2 -translate-y-1/2 opacity-50"
        viewBox="0 0 200 200"
        fill="none"
      >
        <defs>
          <linearGradient id="fb-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3b82f6" />
            <stop offset="0.5" stopColor="#8b5cf6" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="80" stroke="url(#fb-g)" strokeWidth="0.6" />
        <ellipse cx="100" cy="100" rx="80" ry="30" stroke="url(#fb-g)" strokeWidth="0.5" />
        <ellipse cx="100" cy="100" rx="30" ry="80" stroke="url(#fb-g)" strokeWidth="0.5" />
        <ellipse cx="100" cy="100" rx="56" ry="80" stroke="url(#fb-g)" strokeWidth="0.4" />
        <g fill="#22d3ee">
          <circle cx="100" cy="20" r="2" />
          <circle cx="172" cy="78" r="2" />
          <circle cx="40" cy="150" r="2" />
          <circle cx="150" cy="150" r="2" />
          <circle cx="30" cy="70" r="2" />
        </g>
      </svg>
    </div>
  );
}
