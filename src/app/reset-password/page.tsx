"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, KeyRound } from "lucide-react";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { HomepageBackground } from "@/components/HomepageBackground";
import { useFieldly } from "@/context/FieldlyContext";

function handleButtonPointerMove(event: React.PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--btn-x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--btn-y", `${event.clientY - rect.top}px`);
}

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
    <>
      <HomepageBackground />
      <div className="relative z-10 min-h-screen flex flex-col overflow-x-clip text-white">
        <header className="px-6 py-5 max-w-6xl mx-auto w-full flex items-center justify-between text-white">
          <Link href="/" className="focus-visible:outline-white">
            <FieldlyLogo size="md" forceTone="dark" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white transition focus-visible:outline-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Log in
          </Link>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
          <div className="w-full max-w-md rounded-[26px] bg-black/55 backdrop-blur-xl border border-white/15 p-8 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.75)] text-white">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 border border-white/12 text-white">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-white">Choose a new password</h1>
            {done ? (
              <div className="mt-6 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-4 text-sm text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                Password updated. Redirecting to your workspace…
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-rose-400/35 bg-rose-500/15 p-3 text-xs font-medium text-rose-200"
                  >
                    {error}
                  </div>
                )}
                <div>
                  <label htmlFor="new-pw" className="block text-xs font-semibold text-white/80 mb-1.5">
                    New password
                  </label>
                  <input
                    id="new-pw"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/40 focus:bg-white/[0.11] transition"
                  />
                </div>
                <div>
                  <label htmlFor="confirm-pw" className="block text-xs font-semibold text-white/80 mb-1.5">
                    Confirm new password
                  </label>
                  <input
                    id="confirm-pw"
                    type="password"
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/40 focus:bg-white/[0.11] transition"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  onPointerEnter={handleButtonPointerMove}
                  onPointerMove={handleButtonPointerMove}
                  className="fieldly-home-btn-primary w-full py-3 text-sm focus-visible:outline-white"
                >
                  {busy ? "Updating…" : "Update password"}
                </button>
              </form>
            )}
          </div>

          <footer className="mt-6 pb-4">
            <DeveloperCredit variant="auth" forceTone="dark" />
          </footer>
        </main>
      </div>
    </>
  );
}
