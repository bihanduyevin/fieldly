"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Link2,
  LogOut,
  Monitor,
  Moon,
  Sun,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { UserAvatar } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";
import { sanitizeImageToJpeg } from "@/lib/media";

export default function SettingsPage() {
  const router = useRouter();
  const {
    mode,
    supabaseConfigured,
    user,
    appearance,
    setAppearance,
    updateProfile,
    signInWithGoogle,
    signOut,
  } = useFieldly();

  const [displayName, setDisplayName] = useState(user?.display_name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatar_url ?? null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.display_name);
    setBio(user.bio);
    setAvatarPreview(user.avatar_url ?? null);
  }, [user]);

  const handleAvatarChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const clean = await sanitizeImageToJpeg(file, 512);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(clean);
    } catch {
      setNotice("Choose a valid JPEG, PNG, or WebP image.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setNotice("Display name cannot be empty.");
      return;
    }
    setBusy(true);
    setNotice(null);
    const res = await updateProfile({
      display_name: displayName.trim(),
      bio: bio.trim(),
      avatar_url: avatarPreview,
    });
    setBusy(false);
    setNotice(res.error ?? "Profile saved.");
  };

  return (
    <AppShell breadcrumb="Settings">
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Account & Settings</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage your Fieldly profile, linked identity providers, appearance, and offline data.
          </p>
        </div>

        {notice && (
          <div className="rounded-2xl bg-[var(--bg-soft-blue)] px-4 py-3 text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--accent-blue)]" />
            {notice}
          </div>
        )}

        {/* Profile Form */}
        <form onSubmit={handleSave} className="fieldly-card p-6 space-y-5">
          <h2 className="text-lg font-bold">Profile</h2>
          <div className="flex flex-wrap items-center gap-4">
            <UserAvatar name={displayName || user?.display_name || "U"} src={avatarPreview} size={68} />
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold cursor-pointer hover:bg-[var(--bg-surface-muted)]">
                <Camera className="h-3.5 w-3.5" />
                Change avatar
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => void handleAvatarChange(e.target.files?.[0])}
                />
              </label>
              {avatarPreview && (
                <button
                  type="button"
                  onClick={() => setAvatarPreview(null)}
                  className="rounded-full border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold text-red-600"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Display name
              </label>
              <input
                type="text"
                maxLength={60}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Email
              </label>
              <input
                type="email"
                disabled
                value={user?.email ?? ""}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm opacity-70"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Bio (optional)
              </label>
              <textarea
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
            <button type="submit" disabled={busy} className="fieldly-pill-btn px-6 py-2.5 text-sm">
              {busy ? "Saving…" : "Save profile"}
            </button>
          </div>
        </form>

        {/* Appearance */}
        <section className="fieldly-card p-6 space-y-4">
          <h2 className="text-lg font-bold">Appearance</h2>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
                { id: "system", label: "System", icon: Monitor },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = appearance === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAppearance(opt.id)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-xs font-semibold transition ${
                    active
                      ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Security & Connected Accounts */}
        <section className="fieldly-card p-6 space-y-4">
          <h2 className="text-lg font-bold">Security & Account</h2>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] p-4">
            <div>
              <p className="text-sm font-bold">Google account linking</p>
              <p className="text-xs text-[var(--text-secondary)]">
                {user?.google_linked
                  ? "Your Google account is linked to this Fieldly profile."
                  : "Link Google while keeping all existing projects and memberships."}
              </p>
            </div>
            <button
              type="button"
              disabled={!supabaseConfigured || Boolean(user?.google_linked) || mode === "demo"}
              onClick={() => void signInWithGoogle(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-45"
            >
              <Link2 className="h-3.5 w-3.5" />
              {user?.google_linked ? "Linked" : "Link Google"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] p-4">
            <div>
              <p className="text-sm font-bold">Password & recovery</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Update your password or request a recovery email.
              </p>
            </div>
            <Link
              href="/forgot-password"
              className="rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
            >
              Reset password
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
      </div>
    </AppShell>
  );
}
