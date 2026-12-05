"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { HomepageBackground } from "@/components/HomepageBackground";
import { useFieldly } from "@/context/FieldlyContext";
import { formatAuthProviderError } from "@/lib/auth-urls";

function handleButtonPointerMove(event: React.PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--btn-x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--btn-y", `${event.clientY - rect.top}px`);
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("returnTo") ?? "/dashboard";
  const expired = params.get("expired") === "1";
  const confirmed = params.get("confirmed") === "1";
  const urlError = params.get("error");

  const {
    supabaseConfigured,
    signInWithEmail,
    resendConfirmationEmail,
    signInWithGoogle,
    enterDemoWorkspace,
  } = useFieldly();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    expired
      ? "Your session expired. Sign in again to continue."
      : urlError
        ? formatAuthProviderError(urlError)
        : null
  );

  const isUnconfirmedError = Boolean(error && error.toLowerCase().includes("not confirmed"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    setError(null);
    setResendMessage(null);
    const res = await signInWithEmail(email, password);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    const safeTarget = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/dashboard";
    router.push(safeTarget);
  };

  const handleResend = async () => {
    if (!email.includes("@")) {
      setError("Enter your account email above before resending confirmation.");
      return;
    }
    setResending(true);
    setResendMessage(null);
    const res = await resendConfirmationEmail(email);
    setResending(false);
    if (res.error) {
      setError(res.error);
    } else {
      setResendMessage(`A fresh confirmation link has been sent to ${email.trim()}.`);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setResendMessage(null);
    const res = await signInWithGoogle(false);
    setBusy(false);
    if (res.error) setError(res.error);
  };

  return (
    <>
      <HomepageBackground />
      <div className="relative z-10 min-h-screen flex flex-col overflow-x-clip text-white">
        <header className="px-6 py-5 max-w-6xl mx-auto w-full flex items-center justify-between text-white">
          <Link href="/" className="inline-flex items-center gap-2 focus-visible:outline-white">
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
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-white">Log in to Fieldly</h1>
            <p className="mt-1.5 text-sm text-white/75">
              Open your projects, manage surveys, and map field insights.
            </p>

            {!supabaseConfigured && (
              <div className="mt-4 rounded-2xl border border-amber-400/35 bg-amber-500/15 p-3.5 text-xs text-amber-200">
                <strong>Supabase not configured yet.</strong> Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code>.env.local</code> for live authentication, or explore the fictional Demo Workspace below.
              </div>
            )}

            {confirmed && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-3.5 text-xs font-medium text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Email confirmed! Your Fieldly account is verified. Sign in with your email and password to continue.
                </span>
              </div>
            )}

            {resendMessage && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-3.5 text-xs font-medium text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{resendMessage}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-4 space-y-2.5 rounded-2xl border border-rose-400/35 bg-rose-500/15 p-3.5 text-xs font-medium text-rose-200"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {isUnconfirmedError && supabaseConfigured && (
                  <button
                    type="button"
                    disabled={resending}
                    onClick={() => void handleResend()}
                    onPointerEnter={handleButtonPointerMove}
                    onPointerMove={handleButtonPointerMove}
                    className="fieldly-home-btn-primary px-3 py-1.5 text-[11px]"
                  >
                    <RefreshCw className={`h-3 w-3 ${resending ? "animate-spin" : ""}`} />
                    {resending ? "Sending…" : "Resend confirmation email"}
                  </button>
                )}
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
              <span>or email and password</span>
              <span className="h-px flex-1 bg-white/14" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-white/80 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@organization.org"
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.08] pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/40 focus:bg-white/[0.11] transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="text-xs font-semibold text-white/80">
                    Password
                  </label>
                  <Link href="/forgot-password" className="text-xs font-semibold text-[#FDBA74] hover:text-white hover:underline transition">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.08] pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/40 focus:bg-white/[0.11] transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                onPointerEnter={handleButtonPointerMove}
                onPointerMove={handleButtonPointerMove}
                className="fieldly-home-btn-primary w-full py-3 text-sm focus-visible:outline-white"
              >
                {busy ? "Signing in…" : "Log in"}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-white/12 space-y-3 text-center text-sm">
              <p className="text-white/75">
                New to Fieldly?{" "}
                <Link href="/register" className="font-semibold text-white underline underline-offset-4 hover:text-white/85 transition">
                  Create an account
                </Link>
              </p>
              <Link
                href="/join"
                onPointerEnter={handleButtonPointerMove}
                onPointerMove={handleButtonPointerMove}
                className="fieldly-home-btn-secondary w-full py-2.5 text-xs focus-visible:outline-white"
              >
                Field collector? Join with a group invite code
              </Link>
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
                Try Interactive Demo Workspace (Fictional Data)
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <>
          <HomepageBackground />
          <div className="relative z-10 min-h-screen" />
        </>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
