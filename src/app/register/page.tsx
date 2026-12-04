"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, RefreshCw, Sparkles, UserPlus } from "lucide-react";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useFieldly } from "@/context/FieldlyContext";

export default function RegisterPage() {
  const router = useRouter();
  const {
    supabaseConfigured,
    registerWithEmail,
    resendConfirmationEmail,
    signInWithGoogle,
    enterDemoWorkspace,
  } = useFieldly();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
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

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    const res = await signInWithGoogle(false);
    setBusy(false);
    if (res.error) setError(res.error);
  };

  const handleResend = async () => {
    setResending(true);
    setResendNotice(null);
    const res = await resendConfirmationEmail(email);
    setResending(false);
    if (res.error) {
      setResendNotice(res.error);
    } else {
      setResendNotice(`A fresh verification link was sent to ${email.trim()}.`);
    }
  };

  return (
    <div className="relative z-10 min-h-screen fieldly-marketing-bg flex flex-col">
      <header className="px-6 py-5 max-w-6xl mx-auto w-full flex items-center justify-between text-[var(--text-primary)]">
        <Link href="/">
          <FieldlyLogo size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to homepage
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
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
                We sent a verification link to <strong>{email}</strong>. Confirm your email address from any device, then sign in to open your workspace.
              </p>
              {resendNotice && (
                <p className="mt-2 text-xs font-semibold">{resendNotice}</p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <Link href="/login" className="fieldly-pill-btn px-5 py-2.5 text-xs">
                  Go to Log in
                </Link>
                <button
                  type="button"
                  disabled={resending}
                  onClick={() => void handleResend()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-current/25 bg-white/75 px-4 py-2 text-xs font-semibold text-[#111318] hover:bg-white disabled:opacity-50 transition"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                  {resending ? "Sending…" : "Resend email"}
                </button>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div role="alert" className="mt-5 rounded-2xl bg-[var(--status-danger-bg)] p-3.5 text-xs font-medium text-[var(--status-danger-text)]">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={busy || !supabaseConfigured}
                onClick={handleGoogle}
                className="mt-6 w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-50 transition"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                  <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
                  <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                Continue with Google
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
                <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                <span>or create with email</span>
                <span className="h-px flex-1 bg-[var(--border-subtle)]" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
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
            </>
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

        <footer className="mt-6 pb-4">
          <DeveloperCredit variant="auth" />
        </footer>
      </main>
    </div>
  );
}
