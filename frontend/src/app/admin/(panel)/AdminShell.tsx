"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BadgeCheck,
  Briefcase,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Sparkles,
  User,
  X,
} from "lucide-react";

type Item = { href: string; label: string; icon: typeof User; ready: boolean };

// `ready: false` items are enabled as their CRUD pages land in Phase 4/6.
const NAV: Item[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, ready: true },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban, ready: true },
  { href: "/admin/experience", label: "Experience", icon: Briefcase, ready: true },
  { href: "/admin/skills", label: "Skills", icon: Sparkles, ready: true },
  { href: "/admin/achievements", label: "Achievements", icon: Award, ready: true },
  { href: "/admin/certifications", label: "Certifications", icon: BadgeCheck, ready: true },
  { href: "/admin/education", label: "Education", icon: GraduationCap, ready: true },
  { href: "/admin/profile", label: "Profile & About", icon: User, ready: true },
  { href: "/admin/messages", label: "Messages", icon: Mail, ready: true },
];

export function AdminShell({
  email,
  logout,
  unread = 0,
  children,
}: {
  email: string;
  logout: () => Promise<void>;
  unread?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {NAV.map(({ href, label, icon: Icon, ready }) => {
        const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
        const cls = `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition`;
        return ready ? (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`${cls} ${active ? "bg-white/10 text-white" : "text-muted hover:bg-white/5 hover:text-white"}`}
          >
            <Icon size={16} /> {label}
            {href === "/admin/messages" && unread > 0 && (
              <span className="ml-auto rounded-full bg-violet/30 px-2 py-0.5 text-[10px] font-medium text-white" aria-label={`${unread} unread`}>
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
        ) : (
          <span key={href} aria-disabled className={`${cls} cursor-not-allowed text-muted/40`}>
            <Icon size={16} /> {label}
            <span className="ml-auto text-[10px] uppercase tracking-wider">soon</span>
          </span>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/5 bg-surface md:flex">
        <div className="px-5 py-5 text-sm font-semibold"><span className="text-gradient">Portfolio CMS</span></div>
        {nav}
        <div className="border-t border-white/5 p-3">
          <p className="truncate px-3 pb-2 text-xs text-muted">{email}</p>
          <form action={logout}>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-white/5 hover:text-white">
              <LogOut size={16} /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/5 bg-background/80 px-4 py-3 backdrop-blur md:hidden">
          <span className="text-sm font-semibold"><span className="text-gradient">Portfolio CMS</span></span>
          <button aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>
        {open && (
          <div className="border-b border-white/5 bg-surface md:hidden">
            {nav}
            <form action={logout} className="border-t border-white/5 p-3">
              <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted">
                <LogOut size={16} /> Sign out ({email})
              </button>
            </form>
          </div>
        )}
        <main className="mx-auto w-full max-w-6xl flex-1 p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
