"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, QrCode, Users } from "lucide-react";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { HomepageBackground } from "@/components/HomepageBackground";
import { useFieldly } from "@/context/FieldlyContext";

function handleButtonPointerMove(event: React.PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--btn-x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--btn-y", `${event.clientY - rect.top}px`);
}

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
            Back to Fieldly
          </Link>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-[26px] bg-black/55 backdrop-blur-xl border border-white/15 p-8 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.75)] text-white">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 border border-white/12 text-white">
              <Users className="h-5 w-5" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-white">Join project with code</h1>
            <p className="mt-1.5 text-sm text-white/75">
              Joining requires an internet connection. Once the survey is cached on this device, you can collect offline.
            </p>

            {successMsg ? (
              <div className="mt-6 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-4 text-sm text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{successMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleJoin} className="mt-6 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-rose-400/35 bg-rose-500/15 p-3.5 text-xs font-medium text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="join-code" className="block text-xs font-semibold text-white/80 mb-1.5">
                    32-character group code or invitation URL
                  </label>
                  <div className="relative">
                    <QrCode className="h-4 w-4 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="join-code"
                      type="text"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="A1B2C3D4E5F67890A1B2C3D4E5F67890"
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.08] pl-10 pr-4 py-3 text-sm font-mono uppercase text-white placeholder:text-white/45 focus:outline-none focus:border-white/40 focus:bg-white/[0.11] transition"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-white/60">
                    Demo invite code:{" "}
                    <button
                      type="button"
                      onClick={() => setCode("A1B2C3D4E5F67890A1B2C3D4E5F67890")}
                      className="underline font-mono text-[#FDBA74] hover:text-white transition"
                    >
                      A1B2C3D4E5F67890A1B2C3D4E5F67890
                    </button>
                  </p>
                </div>

                <div>
                  <label htmlFor="join-label" className="block text-xs font-semibold text-white/80 mb-1.5">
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
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/40 focus:bg-white/[0.11] transition"
                  />
                  <p className="mt-1.5 text-[11px] text-white/60">
                    Shown on your submissions and on this project&apos;s opt-in live team map.
                  </p>
                </div>

                {user && !user.is_anonymous && (
                  <label className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white/90 cursor-pointer">
                    <span>Join with my signed-in account</span>
                    <input
                      type="checkbox"
                      checked={useAccount}
                      onChange={(e) => setUseAccount(e.target.checked)}
                      className="h-4 w-4 accent-white"
                    />
                  </label>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  onPointerEnter={handleButtonPointerMove}
                  onPointerMove={handleButtonPointerMove}
                  className="fieldly-home-btn-primary w-full py-3 text-sm focus-visible:outline-white"
                >
                  {busy ? "Joining project…" : "Join project"}
                </button>
              </form>
            )}

            <div className="mt-6 pt-4 border-t border-white/12 text-center text-sm">
              <Link href="/login" className="font-semibold text-white hover:underline underline-offset-4 transition">
                Organizer? Log in with email or Google →
              </Link>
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

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <>
          <HomepageBackground />
          <div className="relative z-10 min-h-screen" />
        </>
      }
    >
      <JoinContent />
    </Suspense>
  );
}
