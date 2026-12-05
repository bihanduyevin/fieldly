import React from "react";

interface DeveloperCreditProps {
  variant?: "footer" | "auth" | "about";
  forceTone?: "light" | "dark";
  className?: string;
}

/**
 * Shared Atom Interactives developer attribution component.
 * Preserves the original 1:1 square logo mark on a crisp dark tile without stretching or redrawing.
 */
export function DeveloperCredit({
  variant = "auth",
  forceTone,
  className = "",
}: DeveloperCreditProps) {
  if (variant === "about") {
    return (
      <div
        className={`flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4 ${className}`}
      >
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black p-1 ring-1 ring-black/15 dark:ring-white/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/atom-interactives-logo.jpg"
            alt="Atom Interactives logo"
            className="h-full w-full object-contain"
          />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Developed by Atom Interactives
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Fieldly GIS &amp; Field Survey Platform
          </p>
        </div>
      </div>
    );
  }

  const isFooter = variant === "footer";
  const textToneClass =
    forceTone === "dark"
      ? "text-white/70"
      : forceTone === "light"
        ? "text-[#606a78]"
        : "text-[var(--text-secondary)]";
  const ringToneClass =
    forceTone === "dark"
      ? "ring-white/20"
      : forceTone === "light"
        ? "ring-black/15"
        : "ring-black/15 dark:ring-white/20";

  return (
    <div
      className={`inline-flex items-center gap-2.5 text-xs ${textToneClass} ${className}`}
    >
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black p-0.5 ring-1 ${ringToneClass} ${
          isFooter ? "h-6 w-6" : "h-6 w-6"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/atom-interactives-logo.jpg"
          alt="Atom Interactives logo"
          className="h-full w-full object-contain"
        />
      </span>
      <span className="font-medium tracking-[-0.01em]">Developed by Atom Interactives</span>
    </div>
  );
}
