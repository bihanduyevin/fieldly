"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Sparkles, UserPlus } from "lucide-react";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { useFieldly } from "@/context/FieldlyContext";

export default function RegisterPage() {
  const router = useRouter();
  const { supabaseConfigured, registerWithEmail, enterDemoWorkspace } = useFieldly();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError("Enter your name.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    const res = await registerWithEmail(email, password, displayName);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.needsConfirmation) {
      setConfirmationSent(true);
      return;
    }
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen fieldly-marketing-bg flex flex-col">
      <header className="px-6 py-5 max-w-6xl mx-auto w-full flex items-center justify-between text-[#111318]">
        <Link href="/">
          <FieldlyLogo size="md" className="!text-[#111318]" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5565] hover:text-[#111318]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to homepage
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="fieldly-card w-full max-w-md p-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-soft-blue)] text-[var(--text-primary)]">
            <UserPlus className="h-5 w-5" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-[var(--text-primary)]">Create your Fieldly account</h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Build surveys, invite field collectors, and map geotagged insights.
          </p>

          {!supabaseConfigured && (
            <div className="mt-4 rounded-2xl border border-amber-300/70 bg-[var(--status-warning-bg)] p-3.5 text-xs text-[var(--status-warning-text)]">
              Live account registration requires Supabase keys in <code>.env.local</code>. You can also explore everything locally in the Demo Workspace.
            </div>
          )}

          {confirmationSent ? (
            <div className="mt-6 rounded-2xl bg-[var(--status-verified-bg)] p-5 text-sm text-[var(--status-verified-text)]">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5" />
                Check your email
              </div>
              <p className="mt-2">
                We sent a verification link to <strong>{email}</strong>. Confirm your email address, then sign in to open your workspace.
              </p>
              <Link href="/login" className="fieldly-pill-btn mt-4 px-5 py-2.5 text-xs">
                Go to Log in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="rounded-2xl bg-[var(--status-danger-bg)] p-3.5 text-xs font-medium text-[var(--status-danger-text)]">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Full name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Work or academic email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@university.edu"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Password (min 8 characters)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm"
                />
              </div>

              <button type="submit" disabled={busy} className="fieldly-pill-btn w-full py-3 text-sm">
                {busy ? "Creating account…" : "Get started"}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] text-center space-y-3 text-sm">
            <p className="text-[var(--text-secondary)]">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-[var(--text-primary)] underline">
                Log in
              </Link>
            </p>
            <button
              type="button"
              onClick={() => {
                enterDemoWorkspace();
                router.push("/dashboard");
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--bg-soft-blue)] py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:opacity-90 transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Try Interactive Demo Workspace
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
