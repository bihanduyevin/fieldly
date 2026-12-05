"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { HomepageBackground } from "@/components/HomepageBackground";
import { useFieldly } from "@/context/FieldlyContext";

function handleButtonPointerMove(event: React.PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--btn-x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--btn-y", `${event.clientY - rect.top}px`);
}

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
              <Mail className="h-5 w-5" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-white">Reset your password</h1>
            <p className="mt-1.5 text-sm text-white/75">
              Enter your account email and we will send a secure recovery link.
            </p>

            {sent ? (
              <div className="mt-6 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-4 text-sm text-emerald-200">
                <div className="flex items-center gap-2 font-bold text-emerald-100">
                  <CheckCircle2 className="h-4 w-4" />
                  Recovery link sent
                </div>
                <p className="mt-1">
                  Check <strong>{email}</strong> and follow the link to choose a new password.
                </p>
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
                  <label htmlFor="reset-email" className="block text-xs font-semibold text-white/80 mb-1.5">
                    Email address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@organization.org"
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
                  {busy ? "Sending link…" : "Send reset link"}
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

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <>
          <HomepageBackground />
          <div className="relative z-10 min-h-screen" />
        </>
      }
    >
      <ForgotPasswordForm />
    </Suspense>
  );
}
