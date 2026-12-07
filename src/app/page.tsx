"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layers, Map as MapIcon, Smartphone, Sparkles } from "lucide-react";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { HomepageBackground } from "@/components/HomepageBackground";
import { InstallAppButton } from "@/components/InstallAppButton";
import { useFieldly } from "@/context/FieldlyContext";

function handleButtonPointerMove(event: React.PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--btn-x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--btn-y", `${event.clientY - rect.top}px`);
}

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
      <div className="relative z-10 flex min-h-screen flex-col overflow-x-clip text-white">
        {/* Top Marketing Navbar (fixed dark-glass styling, theme-independent) */}
        <header className="sticky top-0 z-40 backdrop-blur-md bg-black/45 border-b border-white/12">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
            <Link href="/" aria-label="Fieldly home" className="focus-visible:outline-white">
              <FieldlyLogo size="md" forceTone="dark" />
            </Link>

            <nav
              aria-label="Marketing navigation"
              className="hidden md:flex items-center gap-9 text-sm font-medium text-white/80"
            >
              <Link href="/projects" className="hover:text-white transition focus-visible:outline-white">
                Projects
              </Link>
              <Link href="/surveys" className="hover:text-white transition focus-visible:outline-white">
                Surveys
              </Link>
              <Link href="/map" className="hover:text-white transition focus-visible:outline-white">
                Maps
              </Link>
              <Link href="/resources" className="hover:text-white transition focus-visible:outline-white">
                Resources
              </Link>
            </nav>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {user ? (
                <Link
                  href="/dashboard"
                  onPointerEnter={handleButtonPointerMove}
                  onPointerMove={handleButtonPointerMove}
                  className="fieldly-home-btn-primary px-5 py-2.5 text-sm focus-visible:outline-white"
                >
                  Open workspace
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onPointerEnter={handleButtonPointerMove}
                    onPointerMove={handleButtonPointerMove}
                    className="fieldly-home-btn-secondary px-4 sm:px-5 py-2.5 text-sm focus-visible:outline-white"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    onPointerEnter={handleButtonPointerMove}
                    onPointerMove={handleButtonPointerMove}
                    className="fieldly-home-btn-primary px-4 sm:px-5 py-2.5 text-sm focus-visible:outline-white"
                  >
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
              <h1 className="text-5xl sm:text-6xl lg:text-[68px] font-bold tracking-[-0.03em] leading-[1.04] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)]">
                Better data.
                <br />
                Out in the field.
              </h1>
              <p className="mx-auto text-lg sm:text-xl text-white/82 max-w-xl leading-relaxed drop-shadow-[0_1px_10px_rgba(0,0,0,0.4)]">
                Plan surveys, collect insights, and map what matters. Built for GIS researchers, urban planners, and offline field teams.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
                <Link
                  href={user ? "/projects" : "/register"}
                  onPointerEnter={handleButtonPointerMove}
                  onPointerMove={handleButtonPointerMove}
                  className="fieldly-home-btn-primary px-8 py-4 text-base focus-visible:outline-white"
                >
                  Start a project
                </Link>
                <a
                  href="#features"
                  className="px-4 py-3 text-base font-semibold text-white/92 hover:text-white transition focus-visible:outline-white"
                >
                  Explore Fieldly
                </a>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2 text-xs font-semibold text-white/75">
                <Link
                  href="/join"
                  className="underline underline-offset-4 hover:text-white transition focus-visible:outline-white"
                >
                  Have a group code? Join as collector
                </Link>
                <span aria-hidden="true" className="hidden sm:inline text-white/40">·</span>
                <button
                  type="button"
                  onClick={handleLaunchDemo}
                  className="inline-flex items-center gap-1.5 text-white hover:underline underline-offset-4 focus-visible:outline-white"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#FDBA74]" />
                  Try interactive demo workspace
                </button>
                <InstallAppButton
                  variant="homepage-link"
                  label="Install app (Mobile & PC)"
                  prefix={
                    <span aria-hidden="true" className="hidden sm:inline text-white/40">
                      ·
                    </span>
                  }
                />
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
                    className="rounded-[26px] bg-black/52 backdrop-blur-xl border border-white/14 p-6 sm:p-7 shadow-[0_18px_42px_-16px_rgba(0,0,0,0.65)] flex items-start gap-4"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 border border-white/12 text-white">
                      <Icon className="h-6 w-6" strokeWidth={1.75} />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-white">{feat.title}</h2>
                      <p className="mt-1 text-sm text-white/75 leading-relaxed">{feat.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        {/* Footer with Working Destinations (fixed dark-glass styling, theme-independent) */}
        <footer className="border-t border-white/12 bg-black/62 backdrop-blur-xl mt-8">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-2 md:grid-cols-5 gap-8 text-sm">
            <div className="col-span-2">
              <FieldlyLogo size="md" forceTone="dark" />
              <p className="mt-3 text-xs text-white/70 max-w-xs leading-relaxed">
                Modern GIS and field-survey platform for building flexible surveys, collecting offline insights, and mapping spatial data.
              </p>
            </div>
            <div>
              <p className="font-bold text-white mb-3">Workspace</p>
              <ul className="space-y-2 text-xs text-white/70">
                <li><Link href="/dashboard" className="hover:text-white transition">Overview</Link></li>
                <li><Link href="/projects" className="hover:text-white transition">Projects</Link></li>
                <li><Link href="/surveys" className="hover:text-white transition">Surveys</Link></li>
                <li><Link href="/map" className="hover:text-white transition">GIS Map</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-white mb-3">Field Tools</p>
              <ul className="space-y-2 text-xs text-white/70">
                <li><Link href="/join" className="hover:text-white transition">Join with code</Link></li>
                <li><Link href="/interviews" className="hover:text-white transition">Interviews</Link></li>
                <li><Link href="/traffic-sessions" className="hover:text-white transition">Traffic sessions</Link></li>
                <li><Link href="/offline" className="hover:text-white transition">Offline queue</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-white mb-3">Resources</p>
              <ul className="space-y-2 text-xs text-white/70">
                <li><Link href="/resources" className="hover:text-white transition">Field Guide &amp; GIS Docs</Link></li>
                <li><Link href="/login" className="hover:text-white transition">Log in</Link></li>
                <li><Link href="/register" className="hover:text-white transition">Get started</Link></li>
                <li><Link href="/forgot-password" className="hover:text-white transition">Password recovery</Link></li>
                <li><InstallAppButton variant="homepage-footer" label="Install app (Mobile & PC)" /></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10 px-5 sm:px-8 py-5">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
              <p className="text-center sm:text-left">
                © {new Date().getFullYear()} Fieldly GIS &amp; Field Surveys. Map data © OpenStreetMap contributors &amp; Esri.
              </p>
              <DeveloperCredit variant="footer" forceTone="dark" />
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
