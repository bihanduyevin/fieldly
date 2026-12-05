"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BarChart3, Layers, MapPin, Sparkles, X } from "lucide-react";
import { DemoSection, LaptopDemoWorkspace } from "./LaptopDemoWorkspace";
import { ShowcaseState, createShowcaseSeed } from "./demo-data";

const GUIDED_SHORTCUTS: {
  id: string;
  label: string;
  hint: string;
  section: DemoSection;
  surveyMode?: "builder" | "preview";
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "survey",
    label: "Build a survey",
    hint: "Edit questions, reorder items, or test submitting a sample response.",
    section: "surveys",
    surveyMode: "builder",
    icon: Layers,
  },
  {
    id: "map",
    label: "Explore the map",
    hint: "Pan, zoom, switch basemaps, filter markers, and click points for details.",
    section: "maps",
    icon: MapPin,
  },
  {
    id: "responses",
    label: "Review responses",
    hint: "Filter sample submissions, inspect answers, and export CSV or GeoJSON.",
    section: "reports",
    icon: BarChart3,
  },
];

/**
 * Interactive Laptop Showcase for the Fieldly homepage.
 * - Desktop/Tablet (md+): Minimal responsive laptop frame with slim bezel, camera dot, and subtle aluminum/obsidian base.
 * - Mobile (<md): Clean full-width interactive card layout without cramped hardware chrome.
 * - Supports accessible fullscreen overlay ("Expand demo") with Escape close and focus restoration.
 * - Completely isolated from production user accounts and Supabase data.
 */
export function LaptopShowcase({ isSignedIn = false }: { isSignedIn?: boolean }) {
  const [state, setState] = useState<ShowcaseState>(() => createShowcaseSeed());
  const [activeSection, setActiveSection] = useState<DemoSection>("overview");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedSurveyId, setSelectedSurveyId] = useState<string>("demo-surv-green");
  const [surveyMode, setSurveyMode] = useState<"builder" | "preview">("builder");
  const [isExpanded, setIsExpanded] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Optional gentle guided highlight that pauses immediately once visitor interacts
  const [guidedIndex, setGuidedIndex] = useState(0);
  const [guidedPaused, setGuidedPaused] = useState(false);

  const expandTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeOverlayBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (guidedPaused || isExpanded) return;
    const mq = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    if (mq?.matches) return;

    const timer = window.setInterval(() => {
      setGuidedIndex((i) => (i + 1) % GUIDED_SHORTCUTS.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [guidedPaused, isExpanded]);

  // Accessible Escape-key closing, body scroll lock, and focus restoration for Expanded Demo overlay
  useEffect(() => {
    if (!isExpanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeOverlayBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsExpanded(false);
        window.setTimeout(() => expandTriggerRef.current?.focus(), 0);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isExpanded]);

  const handleCloseExpanded = () => {
    setIsExpanded(false);
    window.setTimeout(() => expandTriggerRef.current?.focus(), 0);
  };

  const handleResetDemo = () => {
    setGuidedPaused(true);
    setResetting(true);
    window.setTimeout(() => {
      setState(createShowcaseSeed());
      setSelectedProjectId(null);
      setSelectedSurveyId("demo-surv-green");
      setSurveyMode("builder");
      setResetting(false);
    }, 240);
  };

  const handleShortcut = (item: (typeof GUIDED_SHORTCUTS)[number]) => {
    setGuidedPaused(true);
    setSelectedProjectId(null);
    if (item.surveyMode) setSurveyMode(item.surveyMode);
    setActiveSection(item.section);
  };

  const sharedWorkspaceProps = {
    state,
    setState,
    activeSection,
    setActiveSection,
    selectedProjectId,
    setSelectedProjectId,
    selectedSurveyId,
    setSelectedSurveyId,
    surveyMode,
    setSurveyMode,
    onReset: handleResetDemo,
    resetting,
    onUserInteract: () => setGuidedPaused(true),
  };

  return (
    <section id="product-preview" className="scroll-mt-24 max-w-[1340px] mx-auto px-4 sm:px-8 py-12">
      {/* Showcase Header & Guided Shortcuts */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 dark:bg-[var(--bg-surface)]/90 border border-white/85 dark:border-[var(--border-subtle)] backdrop-blur-md px-3.5 py-1 text-xs font-semibold text-[var(--text-primary)] shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
            Interactive demo · Sample data
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Try the Fieldly workspace right here.
          </h2>
          <p className="text-sm text-[#4B5565] dark:text-[var(--text-secondary)] max-w-2xl">
            Build questions, submit sample field records, inspect live map markers, count traffic, and export CSV or GeoJSON—all safely isolated from real accounts.
          </p>
        </div>

        {/* Guided Shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          {GUIDED_SHORTCUTS.map((sc, idx) => {
            const Icon = sc.icon;
            const highlighted = !guidedPaused && guidedIndex === idx;
            const current = activeSection === sc.section;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleShortcut(sc)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold border backdrop-blur-md transition ${
                  current
                    ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent shadow-sm"
                    : highlighted
                      ? "bg-white dark:bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--accent-blue)] ring-2 ring-[var(--accent-blue)]/25"
                      : "bg-white/80 dark:bg-[var(--bg-surface)]/85 text-[var(--text-primary)] border-white/80 dark:border-[var(--border-subtle)] hover:bg-white dark:hover:bg-[var(--bg-surface)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {sc.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop/Tablet Realistic Minimal Laptop Frame (md+) + Simplified Full-Width Mobile Card (<md) */}
      <div className="mx-auto w-full">
        {/* Top Lid & Slim Bezel */}
        <div className="rounded-[24px] md:rounded-t-[26px] md:rounded-b-[12px] bg-[#161920] dark:bg-[#11151d] p-0 md:p-[11px] lg:p-[13px] md:border md:border-white/25 dark:md:border-[#2a3344] shadow-[0_32px_80px_-24px_rgba(12,24,48,0.45)] dark:shadow-[0_36px_90px_-24px_rgba(0,0,0,0.9)]">
          {/* Subtle Laptop Camera Notch / Dot (md+ only) */}
          <div
            aria-hidden="true"
            className="hidden md:flex items-center justify-center pb-2"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#3a4252] ring-2 ring-[#0c0e13]" />
          </div>

          {/* Inner Screen Surface */}
          <div className="rounded-[24px] md:rounded-[13px] overflow-hidden border border-[var(--border-subtle)] md:border-black/40 bg-[var(--bg-canvas)]">
            {!isExpanded ? (
              <LaptopDemoWorkspace
                {...sharedWorkspaceProps}
                isExpanded={false}
                expandButtonRef={expandTriggerRef}
                onToggleExpand={() => {
                  setGuidedPaused(true);
                  setIsExpanded(true);
                }}
              />
            ) : (
              <div className="h-[600px] lg:h-[630px] flex flex-col items-center justify-center gap-3 p-6 text-center bg-[var(--bg-surface)]">
                <p className="text-sm font-bold">Interactive demo is open in expanded view</p>
                <button
                  type="button"
                  onClick={handleCloseExpanded}
                  className="fieldly-pill-btn px-5 py-2 text-xs"
                >
                  Return to inline laptop view
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Minimal Sculpted Laptop Base / Keyboard Deck (md+ only) */}
        <div aria-hidden="true" className="hidden md:block">
          <div className="relative mx-auto w-[103%] -ml-[1.5%] h-[18px] lg:h-[22px] rounded-b-[18px] bg-gradient-to-b from-[#d8e1ee] via-[#c3d0e3] to-[#9fb0c8] dark:from-[#262d3b] dark:via-[#1a1f2a] dark:to-[#0f131b] border-x border-b border-white/60 dark:border-[#323c4e] shadow-[0_18px_36px_-12px_rgba(15,28,52,0.45)]">
            {/* Subtle thumb-lift indentation */}
            <div className="mx-auto h-[5px] w-24 lg:w-28 rounded-b-full bg-[#9aa9be]/70 dark:bg-[#090c11]/80" />
          </div>
        </div>
      </div>

      {/* Clear Real-Account CTA Strip Below Laptop */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/78 dark:bg-[var(--bg-surface)]/85 backdrop-blur-md border border-white/80 dark:border-[var(--border-subtle)] px-5 py-3.5 text-xs">
        <p className="text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">Sample data only:</strong>{" "}
          Nothing entered above affects real Fieldly accounts or projects.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/login"
            className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition"
          >
            Sign in
          </Link>
          <Link
            href={isSignedIn ? "/projects" : "/register"}
            className="fieldly-pill-btn px-4 py-1.5 text-xs"
          >
            Start a project
          </Link>
        </div>
      </div>

      {/* Accessible Expanded Workspace Overlay */}
      {isExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded Fieldly interactive demo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-5"
          onClick={handleCloseExpanded}
        >
          <div
            className="relative w-full max-w-[1440px] h-[92vh] rounded-[24px] overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeOverlayBtnRef}
              type="button"
              onClick={handleCloseExpanded}
              aria-label="Close expanded demo (Escape)"
              className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:right-2 focus:z-50 rounded-full bg-[var(--accent-pill)] text-[var(--bg-surface)] px-3 py-1 text-xs font-semibold"
            >
              <X className="h-3.5 w-3.5 inline mr-1" />
              Close (Esc)
            </button>
            <LaptopDemoWorkspace
              {...sharedWorkspaceProps}
              isExpanded
              onToggleExpand={handleCloseExpanded}
            />
          </div>
        </div>
      )}
    </section>
  );
}
