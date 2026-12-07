"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Link2,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Sun,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { InstallAppSettingsCard } from "@/components/InstallAppButton";
import { UserAvatar } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";

export default function SettingsPage() {
  const router = useRouter();
  const {
    mode,
    supabaseConfigured,
    user,
    appearance,
    setAppearance,
    updateProfile,
    uploadAvatar,
    removeAvatar,
    refreshAvatarUrl,
    signInWithGoogle,
    signOut,
  } = useFieldly();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [displayName, setDisplayName] = useState(user?.display_name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.display_name);
    setBio(user.bio);
  }, [user]);

  const handleAvatarChange = async (file: File | undefined) => {
    if (!file) return;
    setAvatarBusy(true);
    setUploadProgress(5);
    setNotice(null);

    const res = await uploadAvatar(file, (pct) => setUploadProgress(pct));

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setAvatarBusy(false);
    setUploadProgress(null);

    if (res.error) {
      setNotice({ kind: "error", text: res.error });
    } else {
      setNotice({ kind: "success", text: "Profile photo updated and saved." });
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarBusy(true);
    setNotice(null);
    const res = await removeAvatar();
    setAvatarBusy(false);
    if (res.error) {
      setNotice({ kind: "error", text: res.error });
    } else {
      setNotice({ kind: "success", text: "Profile photo removed." });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setNotice({ kind: "error", text: "Display name cannot be empty." });
      return;
    }
    setBusy(true);
    setNotice(null);
    const res = await updateProfile({
      display_name: displayName.trim(),
      bio: bio.trim(),
    });
    setBusy(false);
    if (res.error) {
      setNotice({ kind: "error", text: res.error });
    } else {
      setNotice({ kind: "success", text: "Profile saved." });
    }
  };

  const handleLinkGoogle = async () => {
    setGoogleBusy(true);
    setNotice(null);
    const res = await signInWithGoogle(true);
    setGoogleBusy(false);
    if (res.error) {
      setNotice({ kind: "error", text: res.error });
    }
  };

  const isGoogleOnly = Boolean(user?.google_linked && !user?.has_password);

  return (
    <AppShell breadcrumb="Settings">
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Account &amp; Settings</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage your Fieldly profile, linked identity providers, appearance, and offline data.
          </p>
        </div>

        {notice && (
          <div
            role={notice.kind === "error" ? "alert" : "status"}
            className={`rounded-2xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
              notice.kind === "error"
                ? "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]"
                : "bg-[var(--bg-soft-blue)] text-[var(--text-primary)]"
            }`}
          >
            {notice.kind === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Profile Form */}
        <form onSubmit={handleSave} className="fieldly-card p-6 space-y-5">
          <h2 className="text-lg font-bold">Profile</h2>
          <div className="flex flex-wrap items-center gap-4">
            <UserAvatar
              name={displayName || user?.display_name || "U"}
              src={user?.avatar_url}
              size={68}
              onImageError={() => void refreshAvatarUrl()}
            />
            <div className="space-y-2 flex-1 min-w-[200px]">
              <div className="flex flex-wrap gap-2">
                <label
                  className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold transition ${
                    avatarBusy
                      ? "opacity-50 pointer-events-none"
                      : "cursor-pointer hover:bg-[var(--bg-surface-muted)]"
                  }`}
                >
                  {avatarBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                  {avatarBusy
                    ? "Uploading…"
                    : user?.avatar_path
                      ? "Replace photo"
                      : "Upload photo"}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={avatarBusy}
                    className="sr-only"
                    onChange={(e) => void handleAvatarChange(e.target.files?.[0])}
                  />
                </label>
                {(user?.avatar_path || user?.avatar_url) && (
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={() => void handleRemoveAvatar()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50/70 disabled:opacity-45 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                JPEG, PNG, or WebP up to 8 MB (stored privately and resized to 512px).
              </p>
              {uploadProgress !== null && (
                <div className="space-y-1 max-w-xs" aria-live="polite">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-soft-blue)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-blue)] transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Uploading avatar… {uploadProgress}%
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="settings-name" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Display name
              </label>
              <input
                id="settings-name"
                type="text"
                maxLength={60}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="settings-email" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Email
              </label>
              <input
                id="settings-email"
                type="email"
                disabled
                value={user?.email ?? ""}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm opacity-70"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="settings-bio" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Bio (optional)
              </label>
              <textarea
                id="settings-bio"
                rows={2}
                maxLength={240}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Role, department, or field team focus"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={busy || avatarBusy} className="fieldly-pill-btn px-6 py-2.5 text-sm">
              {busy ? "Saving…" : "Save profile"}
            </button>
          </div>
        </form>

        {/* Appearance */}
        <section className="fieldly-card p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold">Appearance</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Fieldly starts in Dark mode by default. Switch to Light or System anytime.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { id: "dark", label: "Dark", icon: Moon },
                { id: "light", label: "Light", icon: Sun },
                { id: "system", label: "System", icon: Monitor },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = appearance === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAppearance(opt.id)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-xs font-semibold transition ${
                    active
                      ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Install Fieldly App (PWA) */}
        <InstallAppSettingsCard />

        {/* Security & Connected Accounts */}
        <section className="fieldly-card p-6 space-y-4">
          <h2 className="text-lg font-bold">Security &amp; Account</h2>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] p-4">
            <div>
              <p className="text-sm font-bold">Google account</p>
              <p className="text-xs text-[var(--text-secondary)]">
                {user?.google_linked
                  ? "Your Google account is connected to this Fieldly profile."
                  : "Link Google while keeping all existing projects and memberships."}
              </p>
            </div>
            <button
              type="button"
              disabled={!supabaseConfigured || Boolean(user?.google_linked) || mode === "demo" || googleBusy}
              onClick={() => void handleLinkGoogle()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-45 hover:bg-[var(--bg-surface-muted)] transition"
            >
              <Link2 className="h-3.5 w-3.5" />
              {user?.google_linked ? "Connected" : googleBusy ? "Connecting…" : "Link Google"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] p-4">
            <div>
              <p className="text-sm font-bold">Password &amp; recovery</p>
              <p className="text-xs text-[var(--text-secondary)]">
                {isGoogleOnly
                  ? "You sign in with Google. A Fieldly password is not required, though you may optionally set one."
                  : "Update your password or request a recovery email."}
              </p>
            </div>
            <Link
              href={isGoogleOnly ? "/reset-password" : "/forgot-password"}
              className="rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
            >
              {isGoogleOnly ? "Set optional password" : "Reset password"}
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[var(--text-secondary)]">
              Workspace mode:{" "}
              <strong>
                {mode === "supabase" ? "Live Supabase Backend" : "Demo Workspace (Fictional Local Data)"}
              </strong>
            </p>
            <button
              type="button"
              onClick={() => void signOut().then(() => router.push("/"))}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              {mode === "demo" ? "Exit demo workspace" : "Sign out"}
            </button>
          </div>
        </section>

        {/* About */}
        <section className="fieldly-card p-6 space-y-3">
          <h2 className="text-lg font-bold">About</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Fieldly helps field researchers, urban planners, and GIS teams build versioned surveys, collect geotagged data offline, and export clean spatial datasets.
          </p>
          <DeveloperCredit variant="about" />
        </section>
      </div>
    </AppShell>
  );
}
