"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, QrCode, Users, CheckCircle2 } from "lucide-react";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useFieldly } from "@/context/FieldlyContext";

function JoinContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, joinProjectWithCode } = useFieldly();

  const [code, setCode] = useState(params.get("code") ?? params.get("join") ?? "");
  const [label, setLabel] = useState(user?.display_name ?? "");
  const [useAccount, setUseAccount] = useState(Boolean(user && !user.is_anonymous));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await joinProjectWithCode(code, label, useAccount);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setSuccessMsg("Project joined and cached for offline field collection.");
    setTimeout(() => {
      router.push(res.projectId ? `/projects/${res.projectId}` : "/dashboard");
    }, 700);
  };

  return (
    <div className="relative z-10 min-h-screen fieldly-marketing-bg flex flex-col">
      <header className="px-6 py-5 max-w-6xl mx-auto w-full flex items-center justify-between text-[var(--text-primary)]">
        <Link href="/">
          <FieldlyLogo size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <ArrowLeft className="h-4 w-4" />
            Back to Fieldly
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="fieldly-card w-full max-w-md p-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-soft-blue)]">
            <Users className="h-5 w-5" />
          </div>
          <h1 className="mt-5 text-2xl font-bold">Join project with code</h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Joining requires an internet connection. Once the survey is cached on this device, you can collect offline.
          </p>

          {successMsg ? (
            <div className="mt-6 rounded-2xl bg-[var(--status-verified-bg)] p-4 text-sm text-[var(--status-verified-text)] flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          ) : (
            <form onSubmit={handleJoin} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="rounded-2xl bg-[var(--status-danger-bg)] p-3.5 text-xs font-medium text-[var(--status-danger-text)]">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="join-code" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  32-character group code or invitation URL
                </label>
                <div className="relative">
                  <QrCode className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="join-code"
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="A1B2C3D4E5F67890A1B2C3D4E5F67890"
                    className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] pl-10 pr-4 py-3 text-sm font-mono uppercase"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Demo invite code: <button type="button" onClick={() => setCode("A1B2C3D4E5F67890A1B2C3D4E5F67890")} className="underline font-mono">A1B2C3D4E5F67890A1B2C3D4E5F67890</button>
                </p>
              </div>

              <div>
                <label htmlFor="join-label" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Display name or assigned collector ID
                </label>
                <input
                  id="join-label"
                  type="text"
                  required
                  maxLength={50}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Collector 04 or Maya Silva"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm"
                />
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Shown on your submissions and on this project&apos;s opt-in live team map.
                </p>
              </div>

              {user && !user.is_anonymous && (
                <label className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] px-4 py-3 text-sm cursor-pointer">
                  <span>Join with my signed-in account</span>
                  <input
                    type="checkbox"
                    checked={useAccount}
                    onChange={(e) => setUseAccount(e.target.checked)}
                    className="h-4 w-4 accent-[#111318]"
                  />
                </label>
              )}

              <button type="submit" disabled={busy} className="fieldly-pill-btn w-full py-3 text-sm">
                {busy ? "Joining project…" : "Join project"}
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] text-center text-sm">
            <Link href="/login" className="font-semibold text-[var(--text-primary)] hover:underline">
              Organizer? Log in with email or Google →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<div className="min-h-screen fieldly-marketing-bg" />}>
      <JoinContent />
    </Suspense>
  );
}
