"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useFieldly } from "@/context/FieldlyContext";

/**
 * Compact, accessible theme switcher that integrates with FieldlyContext's shared
 * appearance system (light / dark / system) and switches immediately without flash.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { appearance, setAppearance } = useFieldly();

  const handleToggle = () => {
    const isCurrentlyDark =
      typeof document !== "undefined"
        ? document.documentElement.classList.contains("dark")
        : appearance === "dark";
    setAppearance(isCurrentlyDark ? "light" : "dark");
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Toggle light and dark theme"
      title="Switch theme"
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition ${className}`}
    >
      <Moon className="h-[17px] w-[17px] dark:hidden" strokeWidth={1.9} />
      <Sun className="hidden h-[17px] w-[17px] dark:block" strokeWidth={1.9} />
    </button>
  );
}
