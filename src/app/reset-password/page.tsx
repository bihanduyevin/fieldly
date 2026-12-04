"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound } from "lucide-react";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useFieldly } from "@/context/FieldlyContext";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { updatePassword } = useFieldly();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError(null);
    const res = await updatePassword(password);
    setBusy(false);
    if (res.error) setError(res.error);
    else {
      setDone(true);
      setTimeout(() => router.push("/dashboard"), 1200);
    }
  };

  return (
    <div className="relative z-10 min-h-screen fieldly-marketing-bg flex flex-col">
      <header className="px-6 py-5 max-w-6xl mx-auto w-full flex items-center justify-between text-[var(--text-primary)]">
        <Link href="/">
          <FieldlyLogo size="md" />
        </Link>
        <ThemeToggle />
      </header>
      <main className="flex-1 flex items-center justify-center px-4">
        <div className="fieldly-card w-full max-w-md p-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-soft-blue)]">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="mt-5 text-2xl font-bold">Choose a new password</h1>
          {done ? (
            <div className="mt-6 rounded-2xl bg-[var(--status-verified-bg)] p-4 text-sm text-[var(--status-verified-text)] flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              Password updated. Redirecting to your workspace…
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="rounded-2xl bg-[var(--status-danger-bg)] p-3 text-xs font-medium text-[var(--status-danger-text)]">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="new-pw" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  New password
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="confirm-pw" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Confirm new password
                </label>
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm"
                />
              </div>
              <button type="submit" disabled={busy} className="fieldly-pill-btn w-full py-3 text-sm">
                {busy ? "Updating…" : "Update password"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
