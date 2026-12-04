"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Folder,
  Layers,
  Map as MapIcon,
  MessageSquare,
  Users,
  Settings,
  Search,
  Bell,
  ChevronRight,
  CloudOff,
  RefreshCw,
  Home,
  ClipboardList,
  User,
  LogOut,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { FieldlyLogo } from "./FieldlyLogo";
import { ThemeToggle } from "./ThemeToggle";
import { UserAvatar } from "./StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";

const DESKTOP_NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/surveys", label: "Surveys", icon: Layers },
  { href: "/map", label: "Map", icon: MapIcon },
  { href: "/interviews", label: "Interviews", icon: MessageSquare },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

const MOBILE_NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/map", label: "Map", icon: MapIcon },
  { href: "/surveys", label: "Surveys", icon: ClipboardList },
  { href: "/settings", label: "Profile", icon: User },
];

export function AppShell({
  breadcrumb,
  children,
  hideMobileNav = false,
}: {
  breadcrumb: string;
  children: React.ReactNode;
  hideMobileNav?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    mode,
    loading,
    user,
    isOnline,
    syncing,
    localDrafts,
    activities,
    searchQuery,
    setSearchQuery,
    syncNow,
    signOut,
    enterDemoWorkspace,
    refreshAvatarUrl,
  } = useFieldly();

  const [notifOpen, setNotifOpen] = useState(false);

  const pendingQueue = localDrafts.filter(
    (d) => d.state === "waiting" || d.state === "syncing" || d.state === "attention"
  ).length;

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  if (loading) {
    return (
      <div className="relative z-10 min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] dark:bg-transparent">
        <div className="fieldly-card p-8 flex flex-col items-center gap-4">
          <FieldlyLogo size="md" />
          <div className="h-1.5 w-40 overflow-hidden rounded-full bg-[var(--bg-soft-blue)]">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--accent-pill)]" />
          </div>
          <p className="text-sm text-[var(--text-secondary)]">Loading your Fieldly workspace…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative z-10 min-h-screen fieldly-marketing-bg flex flex-col items-center justify-center p-6">
        <div className="fieldly-card max-w-md w-full p-8 text-center">
          <div className="flex justify-center">
            <FieldlyLogo size="lg" />
          </div>
          <h1 className="mt-6 text-2xl font-bold text-[var(--text-primary)]">
            Sign in to open your workspace
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {mode === "unconfigured"
              ? "Supabase credentials are not set in .env.local yet. You can configure Supabase to use live accounts, or launch the fictional Demo Workspace to explore all features locally."
              : "Your session is not active. Sign in with your organizer account or join a field project with a group code."}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link href={`/login?returnTo=${encodeURIComponent(pathname)}`} className="fieldly-pill-btn py-3 px-6 text-sm">
              Log in or register
            </Link>
            <Link
              href="/join"
              className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] py-3 px-6 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition"
            >
              Join project with group code
            </Link>
            <button
              type="button"
              onClick={enterDemoWorkspace}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-[var(--bg-soft-blue)] py-3 px-6 text-sm font-semibold text-[var(--text-primary)] hover:opacity-90 transition"
            >
              <Sparkles className="h-4 w-4" />
              Try Interactive Demo Workspace (Fictional Data)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-screen bg-[var(--bg-canvas)] dark:bg-transparent text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary Workspace Navigation"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[var(--bg-sidebar)] backdrop-blur-md border-r border-[var(--border-subtle)] px-4 py-6 sticky top-0 h-screen"
      >
        <Link href="/dashboard" className="px-3 mb-7 inline-flex items-center">
          <FieldlyLogo size="md" />
        </Link>

        <div className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Workspace
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-soft-blue)]/60 hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
                <span>{item.label}</span>
                {item.href === "/surveys" && pendingQueue > 0 && (
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[var(--bg-soft-blue)] text-[var(--text-primary)]"
                    }`}
                  >
                    {pendingQueue}
                  </span>
                )}
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[var(--border-subtle)] space-y-1">
            <Link
              href="/submissions"
              className={`flex items-center gap-3 rounded-full px-4 py-2 text-xs font-medium transition ${
                isActive("/submissions")
                  ? "bg-[var(--bg-soft-blue)] text-[var(--text-primary)] font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              <span>All submissions & exports</span>
            </Link>
            <Link
              href="/traffic-sessions"
              className={`flex items-center gap-3 rounded-full px-4 py-2 text-xs font-medium transition ${
                isActive("/traffic-sessions")
                  ? "bg-[var(--bg-soft-blue)] text-[var(--text-primary)] font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Traffic count sessions</span>
            </Link>
            <Link
              href="/offline"
              className={`flex items-center gap-3 rounded-full px-4 py-2 text-xs font-medium transition ${
                isActive("/offline")
                  ? "bg-[var(--bg-soft-blue)] text-[var(--text-primary)] font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <CloudOff className="h-4 w-4" />
              <span>Offline queue</span>
              {pendingQueue > 0 && (
                <span className="ml-auto rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] px-2 py-0.5 text-[10px] font-bold">
                  {pendingQueue}
                </span>
              )}
            </Link>
          </div>
        </nav>

        {/* Bottom User Profile Card */}
        <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
          <Link
            href="/settings"
            className="flex items-center gap-3 rounded-2xl p-2 hover:bg-[var(--bg-soft-blue)]/50 transition"
          >
            <UserAvatar name={user.display_name} src={user.avatar_url} size={38} onImageError={() => void refreshAvatarUrl()} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {user.display_name}
              </p>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {mode === "demo" ? "Demo Workspace" : user.is_anonymous ? "Field Collector" : "Workspace Admin"}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[var(--bg-canvas)]/90 dark:bg-black/75 backdrop-blur-md border-b border-[var(--border-subtle)]/70 px-4 lg:px-8 py-3.5">
          <div className="max-w-[1380px] mx-auto flex items-center justify-between gap-3">
            {/* Left: Mobile Logo or Desktop Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/dashboard" className="lg:hidden inline-flex items-center" aria-label="Fieldly home">
                <FieldlyLogo variant="mark" size="sm" />
              </Link>
              <div className="hidden lg:flex items-center gap-2 text-sm">
                <span className="text-[var(--text-secondary)]">Workspace</span>
                <span className="text-[var(--text-muted)]">/</span>
                <span className="font-semibold text-[var(--text-primary)]">{breadcrumb}</span>
              </div>
              {mode === "demo" && (
                <span
                  title="Running with fictional sample data in browser storage. Connect Supabase in .env.local for live multi-user backend."
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-soft-blue)] px-3 py-1 text-[11px] font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="h-3 w-3" />
                  Demo data
                </span>
              )}
            </div>

            {/* Right: Search, Sync Status, Notifications, Avatar */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="relative hidden md:block w-64 lg:w-80">
                <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects, surveys, places..."
                  aria-label="Search projects, surveys, places"
                  className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-4 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-blue)] outline-none"
                />
              </div>

              {(!isOnline || pendingQueue > 0) && (
                <button
                  type="button"
                  onClick={() => (isOnline ? void syncNow() : router.push("/offline"))}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                    !isOnline
                      ? "bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-amber-300/60"
                      : "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-soft-blue)]"
                  }`}
                >
                  {!isOnline ? (
                    <>
                      <CloudOff className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Offline</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                      <span>{syncing ? "Syncing…" : `Sync (${pendingQueue})`}</span>
                    </>
                  )}
                </button>
              )}

              {/* Theme Switcher */}
              <ThemeToggle />

              {/* Notifications Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications and recent activity"
                  aria-expanded={notifOpen}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition"
                >
                  <Bell className="h-[18px] w-[18px]" strokeWidth={1.9} />
                  {activities.length > 0 && (
                    <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[var(--accent-blue)]" />
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 fieldly-card p-4 z-50">
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                      <span className="text-sm font-bold">Recent notifications</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        Close
                      </button>
                    </div>
                    <div className="mt-2 max-h-64 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                      {activities.slice(0, 5).map((a) => (
                        <div key={a.id} className="py-2.5 text-xs">
                          <p className="text-[var(--text-primary)]">
                            <strong>{a.actor_name}</strong> {a.action}
                          </p>
                          <p className="text-[var(--text-secondary)] mt-0.5">{a.detail}</p>
                        </div>
                      ))}
                      {activities.length === 0 && (
                        <p className="py-4 text-xs text-center text-[var(--text-secondary)]">
                          No recent activity yet.
                        </p>
                      )}
                    </div>
                    <div className="mt-3 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                      <Link
                        href="/offline"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-semibold text-[var(--accent-blue)] hover:underline"
                      >
                        Offline queue ({pendingQueue})
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          void signOut().then(() => router.push("/"));
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-red-600"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <Link href="/settings" aria-label="Account profile and settings">
                <UserAvatar name={user.display_name} src={user.avatar_url} size={38} onImageError={() => void refreshAvatarUrl()} />
              </Link>
            </div>
          </div>
        </header>

        {/* Offline / Attention Banner */}
        {!isOnline && (
          <div className="bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] px-4 py-2 text-xs font-medium flex items-center justify-center gap-2">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              You are offline. Field forms, drafts, photos, and audio clips save locally and queue automatically. Online map tiles require connectivity.
            </span>
          </div>
        )}

        {/* Page Content with generous mobile clearance above floating nav */}
        <main className={`flex-1 px-4 lg:px-8 py-6 ${hideMobileNav ? "pb-10" : "pb-28 lg:pb-10"}`}>
          <div className="max-w-[1380px] mx-auto">{children}</div>
        </main>
      </div>

      {/* Mobile Floating Black Pill Navigation (matching mobile mockup) */}
      {!hideMobileNav && (
        <nav
          aria-label="Mobile Bottom Navigation"
          className="lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40"
        >
          <div
            className="flex items-center gap-2 rounded-full bg-[#111318] dark:bg-[#0c1017] dark:border dark:border-[#2f3a4d] px-3 py-2 shadow-2xl"
            style={{ boxShadow: "var(--shadow-float)" }}
          >
            {MOBILE_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                    active
                      ? "bg-white text-[#111318]"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2} />
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
