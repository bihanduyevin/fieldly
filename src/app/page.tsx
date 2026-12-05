"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layers, Map as MapIcon, Smartphone, Sparkles } from "lucide-react";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { HomepageBackground } from "@/components/HomepageBackground";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useFieldly } from "@/context/FieldlyContext";

export default function HomePage() {
  const router = useRouter();
  const { user, enterDemoWorkspace } = useFieldly();

  const handleLaunchDemo = () => {
    enterDemoWorkspace();
    router.push("/dashboard");
  };

  return (
    <>
      <HomepageBackground />
      <div className="relative z-10 flex min-h-screen flex-col overflow-x-clip text-[var(--text-primary)]">
        {/* Top Marketing Navbar */}
        <header className="sticky top-0 z-40 backdrop-blur-md bg-[#EEF3FA]/70 dark:bg-black/65 border-b border-white/55 dark:border-[var(--border-subtle)]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
            <Link href="/" aria-label="Fieldly home">
              <FieldlyLogo size="md" />
            </Link>

            <nav
              aria-label="Marketing navigation"
              className="hidden md:flex items-center gap-9 text-sm font-medium text-[var(--text-primary)]/85"
            >
              <Link href="/projects" className="hover:text-[var(--text-primary)] transition">
                Projects
              </Link>
              <Link href="/surveys" className="hover:text-[var(--text-primary)] transition">
                Surveys
              </Link>
              <Link href="/map" className="hover:text-[var(--text-primary)] transition">
                Maps
              </Link>
              <Link href="/resources" className="hover:text-[var(--text-primary)] transition">
                Resources
              </Link>
            </nav>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <ThemeToggle />
              {user ? (
                <Link href="/dashboard" className="fieldly-pill-btn px-5 py-2.5 text-sm">
                  Open workspace
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="whitespace-nowrap rounded-full bg-[var(--bg-surface)]/95 border border-[var(--border-subtle)] px-4 sm:px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-surface)] transition"
                  >
                    Log in
                  </Link>
                  <Link href="/register" className="fieldly-pill-btn px-4 sm:px-5 py-2.5 text-sm">
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Content: Centered Text-Only Hero + Three Feature Cards */}
        <main className="flex-1 flex flex-col justify-center">
          <section className="max-w-7xl mx-auto w-full px-5 sm:px-8 pt-16 sm:pt-24 pb-12 sm:pb-16">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <h1 className="text-5xl sm:text-6xl lg:text-[68px] font-bold tracking-[-0.03em] leading-[1.04] text-[var(--text-primary)]">
                Better data.
                <br />
                Out in the field.
              </h1>
              <p className="mx-auto text-lg sm:text-xl text-[#4B5565] dark:text-[var(--text-secondary)] max-w-xl leading-relaxed">
                Plan surveys, collect insights, and map what matters. Built for GIS researchers, urban planners, and offline field teams.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
                <Link
                  href={user ? "/projects" : "/register"}
                  className="fieldly-pill-btn px-8 py-4 text-base shadow-lg"
                >
                  Start a project
                </Link>
                <a
                  href="#features"
                  className="px-4 py-3 text-base font-semibold text-[var(--text-primary)] hover:opacity-70 transition"
                >
                  Explore Fieldly
                </a>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2 text-xs font-semibold text-[#4B5565] dark:text-[var(--text-secondary)]">
                <Link href="/join" className="underline underline-offset-4 hover:text-[var(--text-primary)]">
                  Have a group code? Join as collector
                </Link>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <button
                  type="button"
                  onClick={handleLaunchDemo}
                  className="inline-flex items-center gap-1.5 text-[var(--text-primary)] hover:underline underline-offset-4"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                  Try interactive demo workspace
                </button>
              </div>
            </div>

            {/* Three Feature Cards Row */}
            <div
              id="features"
              className="scroll-mt-24 mt-14 sm:mt-20 grid grid-cols-1 md:grid-cols-3 gap-5"
            >
              {[
                {
                  icon: Layers,
                  title: "Build surveys",
                  desc: "Design flexible, location-aware surveys for any field study.",
                },
                {
                  icon: Smartphone,
                  title: "Collect anywhere",
                  desc: "Capture reliable, geotagged data even offline, in any environment.",
                },
                {
                  icon: MapIcon,
                  title: "Map every insight",
                  desc: "Turn field data into interactive maps for analysis, planning, and action.",
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-[26px] bg-white/88 dark:bg-[var(--bg-surface)]/92 backdrop-blur-md border border-white/85 dark:border-[var(--border-subtle)] p-6 sm:p-7 shadow-[0_14px_34px_-14px_rgba(24,48,86,0.16)] dark:shadow-[var(--shadow-card)] flex items-start gap-4"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EEF3FA] dark:bg-[var(--bg-soft-blue)] text-[var(--text-primary)]">
                      <Icon className="h-6 w-6" strokeWidth={1.75} />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-[var(--text-primary)]">{feat.title}</h2>
                      <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">{feat.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        {/* Footer with Working Destinations */}
        <footer className="border-t border-white/75 dark:border-[var(--border-subtle)] bg-white/78 dark:bg-[#080a0e]/85 backdrop-blur-md mt-8">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-2 md:grid-cols-5 gap-8 text-sm">
            <div className="col-span-2">
              <FieldlyLogo size="md" />
              <p className="mt-3 text-xs text-[var(--text-secondary)] max-w-xs leading-relaxed">
                Modern GIS and field-survey platform for building flexible surveys, collecting offline insights, and mapping spatial data.
              </p>
            </div>
            <div>
              <p className="font-bold text-[var(--text-primary)] mb-3">Workspace</p>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                <li><Link href="/dashboard" className="hover:text-[var(--text-primary)]">Overview</Link></li>
                <li><Link href="/projects" className="hover:text-[var(--text-primary)]">Projects</Link></li>
                <li><Link href="/surveys" className="hover:text-[var(--text-primary)]">Surveys</Link></li>
                <li><Link href="/map" className="hover:text-[var(--text-primary)]">GIS Map</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-[var(--text-primary)] mb-3">Field Tools</p>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                <li><Link href="/join" className="hover:text-[var(--text-primary)]">Join with code</Link></li>
                <li><Link href="/interviews" className="hover:text-[var(--text-primary)]">Interviews</Link></li>
                <li><Link href="/traffic-sessions" className="hover:text-[var(--text-primary)]">Traffic sessions</Link></li>
                <li><Link href="/offline" className="hover:text-[var(--text-primary)]">Offline queue</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-[var(--text-primary)] mb-3">Resources</p>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                <li><Link href="/resources" className="hover:text-[var(--text-primary)]">Field Guide &amp; GIS Docs</Link></li>
                <li><Link href="/login" className="hover:text-[var(--text-primary)]">Log in</Link></li>
                <li><Link href="/register" className="hover:text-[var(--text-primary)]">Get started</Link></li>
                <li><Link href="/forgot-password" className="hover:text-[var(--text-primary)]">Password recovery</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-[var(--border-subtle)] px-5 sm:px-8 py-5">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
              <p className="text-center sm:text-left">
                © {new Date().getFullYear()} Fieldly GIS &amp; Field Surveys. Map data © OpenStreetMap contributors &amp; Esri.
              </p>
              <DeveloperCredit variant="footer" />
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
