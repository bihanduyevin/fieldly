"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, RefreshCw, Sparkles, UserPlus } from "lucide-react";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { HomepageBackground } from "@/components/HomepageBackground";
import { useFieldly } from "@/context/FieldlyContext";

function handleButtonPointerMove(event: React.PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--btn-x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--btn-y", `${event.clientY - rect.top}px`);
}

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
    <>
      <HomepageBackground />
      <div className="relative z-10 min-h-screen flex flex-col overflow-x-clip text-white">
        <header className="px-6 py-5 max-w-6xl mx-auto w-full flex items-center justify-between text-white">
          <Link href="/" className="focus-visible:outline-white">
            <FieldlyLogo size="md" forceTone="dark" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white transition focus-visible:outline-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to homepage
          </Link>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
          <div className="w-full max-w-md rounded-[26px] bg-black/55 backdrop-blur-xl border border-white/15 p-8 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.75)] text-white">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 border border-white/12 text-white">
              <UserPlus className="h-5 w-5" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-white">Create your Fieldly account</h1>
            <p className="mt-1.5 text-sm text-white/75">
              Build surveys, invite field collectors, and map geotagged insights.
            </p>

            {!supabaseConfigured && (
              <div className="mt-4 rounded-2xl border border-amber-400/35 bg-amber-500/15 p-3.5 text-xs text-amber-200">
                Live account registration requires Supabase keys in <code>.env.local</code>. You can also explore everything locally in the Demo Workspace.
              </div>
            )}

            {confirmationSent ? (
              <div className="mt-6 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-5 text-sm text-emerald-200">
                <div className="flex items-center gap-2 font-bold text-emerald-100">
                  <CheckCircle2 className="h-5 w-5" />
                  Check your email
                </div>
                <p className="mt-2">
                  We sent a verification link to <strong>{email}</strong>. Confirm your email address from any device, then sign in to open your workspace.
                </p>
                {resendNotice && (
                  <p className="mt-2 text-xs font-semibold text-emerald-100">{resendNotice}</p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/login"
                    onPointerEnter={handleButtonPointerMove}
                    onPointerMove={handleButtonPointerMove}
                    className="fieldly-home-btn-primary px-5 py-2.5 text-xs focus-visible:outline-white"
                  >
                    Go to Log in
                  </Link>
                  <button
                    type="button"
                    disabled={resending}
                    onClick={() => void handleResend()}
                    onPointerEnter={handleButtonPointerMove}
                    onPointerMove={handleButtonPointerMove}
                    className="fieldly-home-btn-secondary px-4 py-2 text-xs focus-visible:outline-white"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                    {resending ? "Sending…" : "Resend email"}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {error && (
                  <div
                    role="alert"
                    className="mt-5 rounded-2xl border border-rose-400/35 bg-rose-500/15 p-3.5 text-xs font-medium text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  disabled={busy || !supabaseConfigured}
                  onClick={handleGoogle}
                  onPointerEnter={handleButtonPointerMove}
                  onPointerMove={handleButtonPointerMove}
                  className="fieldly-home-btn-secondary mt-6 w-full px-5 py-3 text-sm focus-visible:outline-white"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                    <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                    <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
                    <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                  </svg>
                  Continue with Google
                </button>

                <div className="my-5 flex items-center gap-3 text-xs text-white/50">
                  <span className="h-px flex-1 bg-white/14" />
                  <span>or create with email</span>
                  <span className="h-px flex-1 bg-white/14" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-semibold text-white/80 mb-1.5">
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
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/40 focus:bg-white/[0.11] transition"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-semibold text-white/80 mb-1.5">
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
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/40 focus:bg-white/[0.11] transition"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-password" className="block text-xs font-semibold text-white/80 mb-1.5">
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
                    {busy ? "Creating account…" : "Get started"}
                  </button>
                </form>
              </>
            )}

            <div className="mt-6 pt-5 border-t border-white/12 text-center space-y-3 text-sm">
              <p className="text-white/75">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-white underline underline-offset-4 hover:text-white/85 transition">
                  Log in
                </Link>
              </p>
              <button
                type="button"
                onClick={() => {
                  enterDemoWorkspace();
                  router.push("/dashboard");
                }}
                onPointerEnter={handleButtonPointerMove}
                onPointerMove={handleButtonPointerMove}
                className="fieldly-home-btn-secondary w-full py-2.5 text-xs focus-visible:outline-white"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#FDBA74]" />
                Try Interactive Demo Workspace
              </button>
            </div>
          </div>

          <footer className="mt-6 pb-4">
            <DeveloperCredit variant="auth" forceTone="dark" />
          </footer>
        </main>
      </div>
    </>
  );
}
