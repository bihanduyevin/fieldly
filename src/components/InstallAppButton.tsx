"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  Download,
  Monitor,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from "lucide-react";
import { usePwa } from "@/components/PwaProvider";

interface InstallAppButtonProps {
  variant?: "workspace" | "homepage-pill" | "homepage-link" | "homepage-footer";
  label?: string;
  className?: string;
  prefix?: React.ReactNode;
}

function handleButtonPointerMove(event: React.PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--btn-x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--btn-y", `${event.clientY - rect.top}px`);
}

export function InstallAppButton({
  variant = "workspace",
  label,
  className = "",
  prefix,
}: InstallAppButtonProps) {
  const { isInstalled, isIos, canInstallPrompt, promptInstall } = usePwa();
  const [guideOpen, setGuideOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setGuideOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [guideOpen]);

  if (isInstalled) {
    return null;
  }

  const isHomepage = variant.startsWith("homepage");
  const defaultLabel =
    variant === "workspace" ? "Install App" : "Install app (Mobile & PC)";
  const buttonLabel = label ?? defaultLabel;

  const handleClick = async () => {
    if (canInstallPrompt) {
      setBusy(true);
      const outcome = await promptInstall();
      setBusy(false);
      if (outcome === "unavailable") {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  const buttonNode =
    variant === "workspace" ? (
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleClick()}
        className={`fieldly-pill-btn px-5 py-2.5 text-xs ${className}`}
      >
        <Download className="h-3.5 w-3.5" />
        {busy ? "Opening prompt…" : buttonLabel}
      </button>
    ) : variant === "homepage-pill" ? (
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleClick()}
        onPointerEnter={handleButtonPointerMove}
        onPointerMove={handleButtonPointerMove}
        className={`fieldly-home-btn-secondary px-4 py-2 text-xs focus-visible:outline-white ${className}`}
      >
        <Download className="h-3.5 w-3.5 text-[#FDBA74]" />
        {busy ? "Opening…" : buttonLabel}
      </button>
    ) : variant === "homepage-footer" ? (
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleClick()}
        className={`inline-flex items-center gap-1.5 text-left text-white/70 hover:text-white transition focus-visible:outline-white ${className}`}
      >
        <Download className="h-3 w-3 shrink-0 text-[#FDBA74]" />
        <span>{buttonLabel}</span>
      </button>
    ) : (
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleClick()}
        className={`inline-flex items-center gap-1.5 text-white/90 hover:text-white hover:underline underline-offset-4 transition focus-visible:outline-white ${className}`}
      >
        <Download className="h-3.5 w-3.5 text-[#FDBA74]" />
        <span>{busy ? "Opening…" : buttonLabel}</span>
      </button>
    );

  const modal =
    guideOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            role="presentation"
            onClick={() => setGuideOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="fieldly-install-modal-title"
              onClick={(event) => event.stopPropagation()}
              className={
                isHomepage
                  ? "w-full max-w-md rounded-[26px] bg-[#0a0c12]/92 backdrop-blur-2xl border border-white/15 p-6 text-white shadow-[0_24px_70px_-16px_rgba(0,0,0,0.85)]"
                  : "w-full max-w-md rounded-[26px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 text-[var(--text-primary)] shadow-[var(--shadow-float)]"
              }
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={
                      isHomepage
                        ? "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-black border border-white/15 overflow-hidden"
                        : "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-black border border-[var(--border-subtle)] overflow-hidden"
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/icons/icon-192.png"
                      alt="Fieldly app icon"
                      width={44}
                      height={44}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <div>
                    <h2
                      id="fieldly-install-modal-title"
                      className="text-base font-bold leading-snug"
                    >
                      {isIos ? "Install Fieldly on iPhone / iPad" : "Install Fieldly App"}
                    </h2>
                    <p
                      className={
                        isHomepage
                          ? "text-xs text-white/70 mt-0.5"
                          : "text-xs text-[var(--text-secondary)] mt-0.5"
                      }
                    >
                      Run Fieldly full-screen with fast offline access.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close install instructions"
                  onClick={() => setGuideOpen(false)}
                  className={
                    isHomepage
                      ? "inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition"
                      : "inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                  }
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isIos ? (
                <ol className="mt-5 space-y-3 text-xs">
                  <li
                    className={
                      isHomepage
                        ? "flex items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.06] p-3.5"
                        : "flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5"
                    }
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FDBA74]/15 text-[#FDBA74]">
                      <Share className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-semibold">1. Tap Share in Safari</p>
                      <p className={isHomepage ? "text-white/70 mt-0.5" : "text-[var(--text-secondary)] mt-0.5"}>
                        Tap the Share button in Safari&apos;s bottom (or top) toolbar.
                      </p>
                    </div>
                  </li>
                  <li
                    className={
                      isHomepage
                        ? "flex items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.06] p-3.5"
                        : "flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5"
                    }
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FDBA74]/15 text-[#FDBA74]">
                      <PlusSquare className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-semibold">2. Tap &ldquo;Add to Home Screen&rdquo;</p>
                      <p className={isHomepage ? "text-white/70 mt-0.5" : "text-[var(--text-secondary)] mt-0.5"}>
                        Scroll down the share sheet, choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                      </p>
                    </div>
                  </li>
                </ol>
              ) : (
                <div className="mt-5 space-y-3 text-xs">
                  <div
                    className={
                      isHomepage
                        ? "flex items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.06] p-3.5"
                        : "flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5"
                    }
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FDBA74]/15 text-[#FDBA74]">
                      <Monitor className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-semibold">Windows PC (Chrome or Edge)</p>
                      <p className={isHomepage ? "text-white/70 mt-0.5" : "text-[var(--text-secondary)] mt-0.5"}>
                        Click the <strong>Install</strong> icon in the right side of the address bar, or open the browser menu and select <strong>Install Fieldly</strong>.
                      </p>
                    </div>
                  </div>
                  <div
                    className={
                      isHomepage
                        ? "flex items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.06] p-3.5"
                        : "flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5"
                    }
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FDBA74]/15 text-[#FDBA74]">
                      <Smartphone className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-semibold">Mobile (Android &amp; iOS)</p>
                      <p className={isHomepage ? "text-white/70 mt-0.5" : "text-[var(--text-secondary)] mt-0.5"}>
                        <strong>Android Chrome:</strong> Tap the menu (⋮) → <strong>Install app</strong>.
                        <br />
                        <strong>iPhone / iPad Safari:</strong> Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  onPointerEnter={isHomepage ? handleButtonPointerMove : undefined}
                  onPointerMove={isHomepage ? handleButtonPointerMove : undefined}
                  className={
                    isHomepage
                      ? "fieldly-home-btn-primary px-5 py-2.5 text-xs focus-visible:outline-white"
                      : "fieldly-pill-btn px-5 py-2.5 text-xs"
                  }
                >
                  Got it
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {prefix}
      {buttonNode}
      {modal}
    </>
  );
}

/**
 * Settings card placed below Appearance so users on Android, iPhone, and Windows PC
 * can install Fieldly directly from workspace settings.
 */
export function InstallAppSettingsCard() {
  const { isInstalled } = usePwa();

  return (
    <section className="fieldly-card p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold">Install Fieldly App</h2>
          <p className="text-xs text-[var(--text-secondary)] max-w-xl leading-relaxed">
            Download Fieldly directly onto Android, iPhone, or Windows PC for one-tap home screen launch, full-screen field collection, and offline readiness.
          </p>
        </div>

        {isInstalled ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-verified-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--status-verified-text)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Installed on this device
          </span>
        ) : (
          <InstallAppButton variant="workspace" label="Install App" />
        )}
      </div>

      <div className="flex flex-wrap gap-2 text-[11px] font-medium text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1">
          <Smartphone className="h-3 w-3" />
          Android &amp; iPhone
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1">
          <Monitor className="h-3 w-3" />
          Windows PC (Chrome / Edge)
        </span>
      </div>
    </section>
  );
}
