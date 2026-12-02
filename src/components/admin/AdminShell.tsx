"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Zap,
  LayoutGrid,
  Tags,
  Image as ImageIcon,
  Megaphone,
  Video,
  Users,
  Globe,
  Inbox,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  Bell,
} from "lucide-react";

interface AdminShellProps {
  user: {
    name: string;
    email: string;
    roleCode: string;
    permissions: string[];
  };
  children: React.ReactNode;
}

const NAV_GROUPS = [
  {
    groupLabel: "Editorial Desk",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, perm: "dashboard:view" },
      { href: "/admin/articles", label: "All News & Workflow", icon: FileText, perm: "articles:read" },
      { href: "/admin/breaking", label: "Breaking Ticker", icon: Zap, perm: "breaking:manage" },
      { href: "/admin/taxonomy", label: "Categories & Authors", icon: Tags, perm: "articles:read" },
    ],
  },
  {
    groupLabel: "Layout & Broadcast",
    items: [
      { href: "/admin/homepage", label: "Visual Homepage Builder", icon: LayoutGrid, perm: "homepage:edit" },
      { href: "/admin/videos", label: "Videos & Live TV", icon: Video, perm: "videos:manage" },
    ],
  },
  {
    groupLabel: "Assets & Revenue",
    items: [
      { href: "/admin/media", label: "Media Library", icon: ImageIcon, perm: "media:upload" },
      { href: "/admin/ads", label: "Advertisements", icon: Megaphone, perm: "ads:manage" },
    ],
  },
  {
    groupLabel: "Operations & Security",
    items: [
      { href: "/admin/users", label: "Users & RBAC Roles", icon: Users, perm: "users:manage" },
      { href: "/admin/seo", label: "SEO, Redirects & Legal", icon: Globe, perm: "seo:manage" },
      { href: "/admin/submissions", label: "Inbox & Newsletter", icon: Inbox, perm: "submissions:manage" },
      { href: "/admin/settings", label: "Settings, Audit & Backup", icon: Settings, perm: "settings:manage" },
    ],
  },
];

function getSectionMeta(pathname: string): { title: string; group: string } {
  if (pathname.startsWith("/admin/articles/new")) {
    return { title: "Create News Article", group: "Editorial Desk" };
  }
  if (pathname.startsWith("/admin/articles/")) {
    return { title: "Edit Article", group: "Editorial Desk" };
  }
  for (const grp of NAV_GROUPS) {
    for (const item of grp.items) {
      if (item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)) {
        return { title: item.label, group: grp.groupLabel };
      }
    }
  }
  return { title: "CMS Console", group: "Editorial Desk" };
}

export function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const canSee = (perm: string) =>
    user.roleCode === "SUPER_ADMIN" || user.permissions.includes(perm);

  useEffect(() => {
    try {
      if (localStorage.getItem("hka_admin_sidebar") === "collapsed") {
        setCollapsed(true);
      }
    } catch {
      // ignore
    }
    fetch("/api/admin/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.counts?.review !== undefined) {
          setPendingCount(Number(d.counts.review) || 0);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("hka_admin_sidebar", next ? "collapsed" : "expanded");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const meta = getSectionMeta(pathname);

  const renderSidebarLinks = (isCompact: boolean, onNavigate?: () => void) => (
    <div className="flex-1 space-y-4 overflow-y-auto p-3">
      {NAV_GROUPS.map((grp) => {
        const visibleItems = grp.items.filter((i) => canSee(i.perm));
        if (visibleItems.length === 0) return null;
        return (
          <div key={grp.groupLabel}>
            {!isCompact && (
              <p className="mb-1.5 px-2.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                {grp.groupLabel}
              </p>
            )}
            <div className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    title={item.label}
                    className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-semibold transition ${
                      isCompact ? "justify-center" : ""
                    } ${
                      active
                        ? "bg-[var(--accent-crimson)] text-white"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Collapsible Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col bg-[var(--brand-navy)] text-white transition-all duration-200 lg:flex ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 p-3.5">
          <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
            <img
              src="/icon.png"
              alt="Hak Ki Aawaz"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded bg-white p-0.5 object-contain"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold leading-tight">Hak Ki Aawaz CMS</p>
                <p className="truncate text-[10px] font-bold uppercase tracking-wider text-red-300">
                  {user.roleCode}
                </p>
              </div>
            )}
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Expand sidebar"
            className="mx-auto mt-2 rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        <nav className="flex-1 flex flex-col min-h-0" aria-label="Admin Navigation">
          {renderSidebarLinks(collapsed)}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          {!collapsed && (
            <div className="rounded bg-white/10 px-2.5 py-2 text-xs">
              <p className="truncate font-bold text-white">{user.name}</p>
              <p className="truncate text-[11px] text-slate-300">{user.email}</p>
            </div>
          )}
          <div className={`flex items-center gap-1.5 ${collapsed ? "flex-col" : ""}`}>
            <Link
              href="/"
              target="_blank"
              title="View Public Portal"
              className="flex flex-1 items-center justify-center gap-1 rounded border border-white/20 px-2 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {!collapsed && <span>Portal</span>}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="flex flex-1 items-center justify-center gap-1 rounded bg-red-600/20 px-2 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-600 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Admin Header Bar (Desktop + Mobile) */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              aria-expanded={mobileOpen}
              className="rounded border border-[var(--border-strong)] p-2 text-[var(--text-primary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <nav aria-label="Admin Breadcrumb" className="hidden items-center gap-1 text-[11px] text-[var(--text-muted)] sm:flex">
                <Link href="/admin" className="hover:text-[var(--accent-crimson)]">CMS</Link>
                <ChevronRight className="h-3 w-3" />
                <span>{meta.group}</span>
                <ChevronRight className="h-3 w-3" />
                <span className="font-semibold text-[var(--text-primary)]">{meta.title}</span>
              </nav>
              <p className="truncate text-sm font-extrabold text-[var(--text-primary)] sm:hidden">
                {meta.title}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {pendingCount > 0 && (
              <Link
                href="/admin/articles?status=IN_REVIEW"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900"
                title="Articles awaiting review"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>{pendingCount} In Review</span>
              </Link>
            )}
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1 rounded border border-[var(--border-strong)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent-crimson)] sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>View Site</span>
            </Link>
            <div className="hidden items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1 text-xs md:flex">
              <span className="font-bold">{user.name}</span>
              <span className="rounded bg-[var(--accent-crimson)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {user.roleCode}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-bold text-[var(--accent-crimson)] hover:bg-[var(--accent-crimson-soft)] lg:hidden"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7">{children}</main>
      </div>

      {/* Accessible Slide-Over Mobile Admin Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Admin Navigation Drawer">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-[var(--brand-navy)] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <img src="/icon.png" alt="Hak Ki Aawaz" width={32} height={32} className="h-8 w-8 rounded bg-white p-0.5 object-contain" />
                <div>
                  <p className="text-sm font-extrabold leading-tight">Hak Ki Aawaz CMS</p>
                  <p className="text-[10px] font-bold text-red-300">{user.roleCode}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close admin menu"
                className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderSidebarLinks(false, () => setMobileOpen(false))}

            <div className="border-t border-white/10 p-3 space-y-2">
              <div className="rounded bg-white/10 px-3 py-2 text-xs">
                <p className="truncate font-bold">{user.name}</p>
                <p className="truncate text-[11px] text-slate-300">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-1.5 rounded bg-[var(--accent-crimson)] py-2 text-xs font-bold text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
