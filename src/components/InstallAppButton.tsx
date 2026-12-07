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

type GuidePlatform = "android" | "windows" | "ios" | "all";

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

function detectClientPlatform(): "android" | "windows" | "other" {
  if (typeof window === "undefined") return "other";
  const ua = window.navigator.userAgent ?? "";
  if (/android/i.test(ua)) return "android";
  if (/windows/i.test(ua)) return "windows";
  return "other";
}

export function AndroidLogo({ className = "h-9 w-9 sm:h-10 sm:w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M17.523 15.341a1.001 1.001 0 1 1 0-2.002 1.001 1.001 0 0 1 0 2.002Zm-11.046 0a1.001 1.001 0 1 1 0-2.002 1.001 1.001 0 0 1 0 2.002Zm11.405-6.02 1.997-3.46a.416.416 0 0 0-.152-.567.416.416 0 0 0-.568.152L17.136 8.95C15.61 8.255 13.863 7.865 12 7.865c-1.863 0-3.61.39-5.136 1.085L4.841 5.446a.416.416 0 0 0-.568-.152.416.416 0 0 0-.152.567l1.997 3.46C2.688 11.186.343 14.658 0 18.761h24c-.344-4.103-2.688-7.575-6.118-9.44Z" />
    </svg>
  );
}

export function WindowsLogo({ className = "h-8 w-8 sm:h-9 sm:w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="2" width="9.2" height="9.2" rx="1" />
      <rect x="12.8" y="2" width="9.2" height="9.2" rx="1" />
      <rect x="2" y="12.8" width="9.2" height="9.2" rx="1" />
      <rect x="12.8" y="12.8" width="9.2" height="9.2" rx="1" />
    </svg>
  );
}

function InstallGuideModal({
  open,
  onClose,
  platform,
  tone,
}: {
  open: boolean;
  onClose: () => void;
  platform: GuidePlatform;
  tone: "homepage" | "workspace";
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  const isHomepage = tone === "homepage";
  const cardSurface = isHomepage
    ? "flex items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.06] p-3.5"
    : "flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5";
  const subText = isHomepage ? "text-white/70 mt-0.5" : "text-[var(--text-secondary)] mt-0.5";

  const title =
    platform === "android"
      ? "Install Fieldly on Android"
      : platform === "windows"
        ? "Install Fieldly on Windows PC"
        : platform === "ios"
          ? "Install Fieldly on iPhone / iPad"
          : "Install Fieldly App";

  const subtitle =
    platform === "android"
      ? "Offline-ready mobile app via Chrome on Android."
      : platform === "windows"
        ? "Standalone desktop app for Windows 10 & 11."
        : "Run Fieldly full-screen with fast offline access.";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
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
            {platform === "android" ? (
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#3DDC84]/15 border border-[#3DDC84]/30 text-[#3DDC84]">
                <AndroidLogo className="h-6 w-6" />
              </span>
            ) : platform === "windows" ? (
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#38BDF8]/15 border border-[#38BDF8]/30 text-[#38BDF8]">
                <WindowsLogo className="h-5 w-5" />
              </span>
            ) : (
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
            )}
            <div>
              <h2
                id="fieldly-install-modal-title"
                className="text-base font-bold leading-snug"
              >
                {title}
              </h2>
              <p
                className={
                  isHomepage
                    ? "text-xs text-white/70 mt-0.5"
                    : "text-xs text-[var(--text-secondary)] mt-0.5"
                }
              >
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close install instructions"
            onClick={onClose}
            className={
              isHomepage
                ? "inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition"
                : "inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            }
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {platform === "android" ? (
          <div className="mt-5 space-y-3 text-xs">
            <ol className="space-y-3">
              <li className={cardSurface}>
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#3DDC84]/15 text-[#3DDC84] font-bold">
                  1
                </span>
                <div>
                  <p className="font-semibold">Open Fieldly in Chrome on Android</p>
                  <p className={subText}>
                    Visit this page in Google Chrome (or Samsung Internet / Edge) on your phone or tablet.
                  </p>
                </div>
              </li>
              <li className={cardSurface}>
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#3DDC84]/15 text-[#3DDC84] font-bold">
                  2
                </span>
                <div>
                  <p className="font-semibold">Tap Menu (⋮) → &ldquo;Install app&rdquo;</p>
                  <p className={subText}>
                    Choose <strong>Install app</strong> (or <strong>Add to Home screen</strong>) and confirm <strong>Install</strong> for full-screen offline field use.
                  </p>
                </div>
              </li>
            </ol>
            <p className={isHomepage ? "text-[11px] text-white/55 px-1" : "text-[11px] text-[var(--text-muted)] px-1"}>
              Using iPhone or iPad? Open Fieldly in Safari and tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.
            </p>
          </div>
        ) : platform === "windows" ? (
          <ol className="mt-5 space-y-3 text-xs">
            <li className={cardSurface}>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] font-bold">
                1
              </span>
              <div>
                <p className="font-semibold">Open Fieldly in Chrome or Edge</p>
                <p className={subText}>
                  Works on Windows 10 and Windows 11 with Microsoft Edge or Google Chrome.
                </p>
              </div>
            </li>
            <li className={cardSurface}>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] font-bold">
                2
              </span>
              <div>
                <p className="font-semibold">Click the Install icon in the address bar</p>
                <p className={subText}>
                  Click the <strong>Install</strong> icon on the right side of the address bar (or browser menu → <strong>Apps / Cast, save, and share</strong> → <strong>Install Fieldly</strong>) to pin it to Start &amp; taskbar.
                </p>
              </div>
            </li>
          </ol>
        ) : platform === "ios" ? (
          <ol className="mt-5 space-y-3 text-xs">
            <li className={cardSurface}>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FDBA74]/15 text-[#FDBA74]">
                <Share className="h-4 w-4" />
              </span>
              <div>
                <p className="font-semibold">1. Tap Share in Safari</p>
                <p className={subText}>
                  Tap the Share button in Safari&apos;s bottom (or top) toolbar.
                </p>
              </div>
            </li>
            <li className={cardSurface}>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FDBA74]/15 text-[#FDBA74]">
                <PlusSquare className="h-4 w-4" />
              </span>
              <div>
                <p className="font-semibold">2. Tap &ldquo;Add to Home Screen&rdquo;</p>
                <p className={subText}>
                  Scroll down the share sheet, choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                </p>
              </div>
            </li>
          </ol>
        ) : (
          <div className="mt-5 space-y-3 text-xs">
            <div className={cardSurface}>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8]">
                <Monitor className="h-4 w-4" />
              </span>
              <div>
                <p className="font-semibold">Windows PC (Chrome or Edge)</p>
                <p className={subText}>
                  Click the <strong>Install</strong> icon in the right side of the address bar, or open the browser menu and select <strong>Install Fieldly</strong>.
                </p>
              </div>
            </div>
            <div className={cardSurface}>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#3DDC84]/15 text-[#3DDC84]">
                <Smartphone className="h-4 w-4" />
              </span>
              <div>
                <p className="font-semibold">Mobile (Android &amp; iOS)</p>
                <p className={subText}>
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
            onClick={onClose}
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
  );
}

/**
 * Large, prominent Android & Windows dark frosted-glass download buttons for the homepage hero.
 * Supports optional direct `.apk` / `.msix` installer URLs via env vars, falling back cleanly
 * to native PWA installation (`beforeinstallprompt`) or platform-focused install guides.
 */
export function HomepageDownloadButtons() {
  const { isInstalled, canInstallPrompt, promptInstall } = usePwa();
  const [guidePlatform, setGuidePlatform] = useState<GuidePlatform | null>(null);
  const [busyPlatform, setBusyPlatform] = useState<"android" | "windows" | null>(null);

  const androidDownloadUrl = process.env.NEXT_PUBLIC_ANDROID_DOWNLOAD_URL?.trim() || "";
  const windowsDownloadUrl = process.env.NEXT_PUBLIC_WINDOWS_DOWNLOAD_URL?.trim() || "";

  if (isInstalled) {
    return (
      <div className="pt-2 flex justify-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-black/50 backdrop-blur-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white/85">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#3DDC84]" />
          Fieldly is installed on this device
        </span>
      </div>
    );
  }

  const handlePlatformClick = async (target: "android" | "windows") => {
    const clientPlatform = detectClientPlatform();
    const shouldTryNativePrompt =
      canInstallPrompt && (clientPlatform === target || clientPlatform === "other");

    if (shouldTryNativePrompt) {
      setBusyPlatform(target);
      const outcome = await promptInstall();
      setBusyPlatform(null);
      if (outcome === "unavailable") {
        setGuidePlatform(target);
      }
      return;
    }

    setGuidePlatform(target);
  };

  const androidInner = (
    <>
      <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#3DDC84]/15 border border-[#3DDC84]/30 text-[#3DDC84]">
        <AndroidLogo className="h-9 w-9 sm:h-10 sm:w-10" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-white/60">
          Download for
        </span>
        <span className="block text-lg font-bold leading-tight text-white">
          {busyPlatform === "android" ? "Installing…" : "Android"}
        </span>
        <span className="block text-[11px] text-white/60 mt-0.5 whitespace-nowrap">
          Mobile App · Offline Ready
        </span>
      </span>
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.07] border border-white/12 text-white/75 group-hover:bg-[#3DDC84]/20 group-hover:border-[#3DDC84]/40 group-hover:text-[#3DDC84] transition">
        <Download className="h-4 w-4" />
      </span>
    </>
  );

  const windowsInner = (
    <>
      <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#38BDF8]/15 border border-[#38BDF8]/30 text-[#38BDF8]">
        <WindowsLogo className="h-8 w-8 sm:h-9 sm:w-9" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-white/60">
          Download for
        </span>
        <span className="block text-lg font-bold leading-tight text-white">
          {busyPlatform === "windows" ? "Installing…" : "Windows"}
        </span>
        <span className="block text-[11px] text-white/60 mt-0.5 whitespace-nowrap">
          Windows 10 &amp; 11 PC
        </span>
      </span>
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.07] border border-white/12 text-white/75 group-hover:bg-[#38BDF8]/20 group-hover:border-[#38BDF8]/40 group-hover:text-[#38BDF8] transition">
        <Download className="h-4 w-4" />
      </span>
    </>
  );

  return (
    <>
      <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4 w-full max-w-2xl mx-auto">
        {androidDownloadUrl ? (
          <a
            href={androidDownloadUrl}
            download
            rel="noopener noreferrer"
            onPointerEnter={handleButtonPointerMove}
            onPointerMove={handleButtonPointerMove}
            className="group fieldly-download-btn fieldly-download-btn-android w-full sm:w-[292px] md:w-[314px] px-4 py-3.5 text-left focus-visible:outline-white"
          >
            {androidInner}
          </a>
        ) : (
          <button
            type="button"
            disabled={busyPlatform !== null}
            onClick={() => void handlePlatformClick("android")}
            onPointerEnter={handleButtonPointerMove}
            onPointerMove={handleButtonPointerMove}
            className="group fieldly-download-btn fieldly-download-btn-android w-full sm:w-[292px] md:w-[314px] px-4 py-3.5 text-left focus-visible:outline-white"
          >
            {androidInner}
          </button>
        )}

        {windowsDownloadUrl ? (
          <a
            href={windowsDownloadUrl}
            download
            rel="noopener noreferrer"
            onPointerEnter={handleButtonPointerMove}
            onPointerMove={handleButtonPointerMove}
            className="group fieldly-download-btn fieldly-download-btn-windows w-full sm:w-[292px] md:w-[314px] px-4 py-3.5 text-left focus-visible:outline-white"
          >
            {windowsInner}
          </a>
        ) : (
          <button
            type="button"
            disabled={busyPlatform !== null}
            onClick={() => void handlePlatformClick("windows")}
            onPointerEnter={handleButtonPointerMove}
            onPointerMove={handleButtonPointerMove}
            className="group fieldly-download-btn fieldly-download-btn-windows w-full sm:w-[292px] md:w-[314px] px-4 py-3.5 text-left focus-visible:outline-white"
          >
            {windowsInner}
          </button>
        )}
      </div>

      <InstallGuideModal
        open={guidePlatform !== null}
        onClose={() => setGuidePlatform(null)}
        platform={guidePlatform ?? "all"}
        tone="homepage"
      />
    </>
  );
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

  return (
    <>
      {prefix}
      {buttonNode}
      <InstallGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        platform={isIos ? "ios" : "all"}
        tone={isHomepage ? "homepage" : "workspace"}
      />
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
