"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useFieldly } from "@/context/FieldlyContext";

function ForgotPasswordForm() {
  const params = useSearchParams();
  const urlError = params.get("error");
  const { sendPasswordReset } = useFieldly();

  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError === "cross_browser_reset"
      ? "That recovery link was opened in a different browser from where it was requested. Request a fresh link on this device to reset your password."
      : urlError
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await sendPasswordReset(email);
    setBusy(false);
    if (res.error) setError(res.error);
    else setSent(true);
  };

  return (
    <div className="relative z-10 min-h-screen fieldly-marketing-bg flex flex-col">
      <header className="px-6 py-5 max-w-6xl mx-auto w-full flex items-center justify-between text-[var(--text-primary)]">
        <Link href="/">
          <FieldlyLogo size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <ArrowLeft className="h-4 w-4" />
            Back to Log in
          </Link>
        </div>
      </header>
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="fieldly-card w-full max-w-md p-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-soft-blue)]">
            <Mail className="h-5 w-5" />
          </div>
          <h1 className="mt-5 text-2xl font-bold">Reset your password</h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Enter your account email and we will send a secure recovery link.
          </p>

          {sent ? (
            <div className="mt-6 rounded-2xl bg-[var(--status-verified-bg)] p-4 text-sm text-[var(--status-verified-text)]">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4" />
                Recovery link sent
              </div>
              <p className="mt-1">Check <strong>{email}</strong> and follow the link to choose a new password.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="rounded-2xl bg-[var(--status-danger-bg)] p-3 text-xs font-medium text-[var(--status-danger-text)]">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="reset-email" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@organization.org"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm"
                />
              </div>
              <button type="submit" disabled={busy} className="fieldly-pill-btn w-full py-3 text-sm">
                {busy ? "Sending link…" : "Send reset link"}
              </button>
            </form>
          )}
        </div>
        <footer className="mt-6 pb-4">
          <DeveloperCredit variant="auth" />
        </footer>
      </main>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen fieldly-marketing-bg" />}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
