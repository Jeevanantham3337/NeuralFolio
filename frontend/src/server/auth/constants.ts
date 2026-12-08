// Safe to import from proxy.ts (no Node-only or DB imports here).
export const SESSION_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-portfolio_session" : "portfolio_session";

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const LOGIN_PATH = "/admin/login";
