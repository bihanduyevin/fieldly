"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  ClipboardList,
  Folder,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
  Download,
  Timer,
} from "lucide-react";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { StatusBadge, UserAvatar } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";

const PREVIEW_POINTS = [
  { top: "24%", left: "34%", label: "North Park Gate" },
  { top: "48%", left: "58%", label: "Canal Promenade" },
  { top: "68%", left: "26%", label: "West Lawn Canopy" },
  { top: "36%", left: "74%", label: "Transit Hub Plaza" },
  { top: "74%", left: "66%", label: "South Trailhead" },
];

export default function HomePage() {
  const router = useRouter();
  const { user, enterDemoWorkspace } = useFieldly();
  const [previewTab, setPreviewTab] = useState<"overview" | "survey" | "map" | "data" | "team">("overview");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const handleLaunchDemo = () => {
    enterDemoWorkspace();
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen fieldly-marketing-bg text-[#111318]">
      {/* Top Marketing Navbar (matches homepage mockup) */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#EEF3FA]/75 border-b border-white/50">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
          <Link href="/" aria-label="Fieldly home">
            <FieldlyLogo size="md" surface="light" />
          </Link>

          <nav aria-label="Marketing navigation" className="hidden md:flex items-center gap-9 text-sm font-medium text-[#111318]/85">
            <a href="#product-preview" className="hover:text-[#111318] transition">
              Projects
            </a>
            <a href="#features" className="hover:text-[#111318] transition">
              Surveys
            </a>
            <a href="#field-video" className="hover:text-[#111318] transition">
              Maps
            </a>
            <Link href="/resources" className="hover:text-[#111318] transition">
              Resources
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link href="/dashboard" className="fieldly-pill-btn px-5 py-2.5 text-sm">
                Open workspace
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full bg-white/95 border border-[#E1E7EF] px-5 py-2.5 text-sm font-semibold text-[#111318] shadow-xs hover:bg-white transition"
                >
                  Log in
                </Link>
                <Link href="/register" className="fieldly-pill-btn px-5 py-2.5 text-sm">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section (matches homepage mockup) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-6">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-5xl sm:text-6xl lg:text-[68px] font-bold tracking-[-0.03em] leading-[1.04] text-[#111318]">
              Better data.
              <br />
              Out in the field.
            </h1>
            <p className="text-lg sm:text-xl text-[#4B5565] max-w-lg leading-relaxed">
              Plan surveys, collect insights, and map what matters. Built for GIS researchers, urban planners, and offline field teams.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                href={user ? "/projects" : "/register"}
                className="fieldly-pill-btn px-8 py-4 text-base shadow-lg"
              >
                Start a project
              </Link>
              <a
                href="#product-preview"
                className="px-4 py-3 text-base font-semibold text-[#111318] hover:opacity-70 transition"
              >
                Explore Fieldly
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs font-semibold text-[#4B5565]">
              <Link href="/join" className="underline underline-offset-4 hover:text-[#111318]">
                Have a group code? Join as collector
              </Link>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <button
                type="button"
                onClick={handleLaunchDemo}
                className="inline-flex items-center gap-1.5 text-[#111318] hover:underline underline-offset-4"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#3B7BE5]" />
                Try interactive demo workspace
              </button>
            </div>
          </div>

          {/* Standalone 3D Transparent Glass Map & Pin Artwork */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[580px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/media/hero-glass-map.jpg"
                alt="Transparent 3D glass topographic map with a glowing location pin"
                className="w-full h-auto object-contain fieldly-glass-blend drop-shadow-2xl select-none"
              />
            </div>
          </div>
        </div>

        {/* Three Feature Cards Row (exact match to homepage mockup) */}
        <div id="features" className="mt-10 sm:mt-14 grid grid-cols-1 md:grid-cols-3 gap-5">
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
                className="rounded-[26px] bg-white/95 border border-white/80 p-6 sm:p-7 shadow-[0_14px_34px_-14px_rgba(24,48,86,0.16)] flex items-start gap-4"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EEF3FA] text-[#111318]">
                  <Icon className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#111318]">{feat.title}</h2>
                  <p className="mt-1 text-sm text-[#606A78] leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Product Preview Window (matches lower portion of homepage mockup) */}
      <section id="product-preview" className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
        <div className="rounded-[32px] bg-white/95 border border-white shadow-[0_24px_60px_-20px_rgba(24,48,86,0.22)] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Preview Sidebar */}
            <div className="hidden lg:flex lg:col-span-3 flex-col bg-[#F5F8FD] border-r border-[#E1E7EF] p-6">
              <FieldlyLogo size="sm" surface="light" />
              <div className="mt-6 space-y-1.5 text-sm">
                {[
                  { id: "overview", label: "Projects", icon: Folder },
                  { id: "survey", label: "Surveys", icon: ClipboardList },
                  { id: "map", label: "Maps", icon: MapIcon },
                  { id: "data", label: "Resources", icon: Layers },
                ].map((nav) => {
                  const Icon = nav.icon;
                  const active = previewTab === nav.id;
                  return (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => setPreviewTab(nav.id as typeof previewTab)}
                      className={`w-full flex items-center gap-3 rounded-2xl px-4 py-2.5 text-left font-medium transition ${
                        active
                          ? "bg-[#DCE8F7] text-[#111318] font-semibold"
                          : "text-[#606A78] hover:bg-white"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {nav.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preview Main Pane */}
            <div className="lg:col-span-9 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#111318]">
                    Urban Green Spaces Study
                  </h2>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {(["overview", "survey", "map", "data", "team"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setPreviewTab(t)}
                        className={`rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition ${
                          previewTab === t
                            ? "bg-[#DCE8F7] text-[#111318]"
                            : "text-[#606A78] hover:bg-[#F5F8FD]"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="flex -space-x-2">
                    <UserAvatar name="Amelia Bennett" size={32} />
                    <UserAvatar name="Ravi Pratama" size={32} />
                    <UserAvatar name="Tessa Laurent" size={32} />
                  </div>
                  <button
                    type="button"
                    onClick={handleLaunchDemo}
                    aria-label="Open live interactive workspace"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E1E7EF] text-[#111318] hover:bg-[#F5F8FD]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleLaunchDemo}
                    className="fieldly-pill-btn px-5 py-2 text-xs"
                  >
                    Share project
                  </button>
                </div>
              </div>

              {/* Preview Body */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Styled Icy-Blue Vector Map Canvas */}
                <div className="md:col-span-7 relative rounded-2xl border border-[#E1E7EF] bg-[#E8F0FA] min-h-[260px] overflow-hidden">
                  <svg
                    viewBox="0 0 600 340"
                    className="w-full h-full object-cover"
                    aria-label="Interactive survey coverage preview map"
                  >
                    <rect width="600" height="340" fill="#EDF3FA" />
                    {/* Parks */}
                    <path d="M40 40 L170 30 L195 140 L70 165 Z" fill="#D5EDD9" />
                    <path d="M410 175 L565 160 L580 310 L430 300 Z" fill="#D5EDD9" />
                    {/* River */}
                    <path
                      d="M350 -10 C 330 85, 415 160, 390 250 C 375 300, 410 330, 445 360"
                      stroke="#BDD6F2"
                      strokeWidth="26"
                      fill="none"
                      strokeLinecap="round"
                    />
                    {/* Roads */}
                    <g stroke="#FFFFFF" strokeWidth="4" fill="none">
                      <path d="M0 95 L600 130" />
                      <path d="M0 225 L600 190" />
                      <path d="M135 0 L185 340" />
                      <path d="M295 0 L265 340" />
                      <path d="M485 0 L455 340" />
                    </g>
                  </svg>

                  {/* Interactive Sample Markers */}
                  {PREVIEW_POINTS.map((pt) => (
                    <span
                      key={pt.label}
                      title={pt.label}
                      style={{ top: pt.top, left: pt.left }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-[#3B7BE5] border-2 border-white shadow-md"
                    />
                  ))}
                  <div className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#111318] shadow-xs">
                    Sample Preview · {previewTab.toUpperCase()}
                  </div>
                </div>

                {/* Right Cards (matches homepage mockup right side) */}
                <div className="md:col-span-5 space-y-3">
                  <button
                    type="button"
                    onClick={handleLaunchDemo}
                    className="w-full text-left rounded-2xl border border-[#E1E7EF] bg-[#FAFBFD] p-4 flex items-center justify-between gap-3 hover:border-[#789BC7] transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#E1E7EF]">
                        <ClipboardList className="h-5 w-5 text-[#111318]" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#111318]">Field Survey</p>
                        <p className="text-xs text-[#606A78]">Parks and public spaces</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status="published" label="Active" />
                      <ChevronRight className="h-4 w-4 text-[#8A94A6]" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleLaunchDemo}
                    className="w-full text-left rounded-2xl border border-[#E1E7EF] bg-[#FAFBFD] p-4 flex items-center justify-between gap-3 hover:border-[#789BC7] transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#E1E7EF]">
                        <MapIcon className="h-5 w-5 text-[#111318]" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#111318]">Survey Responses</p>
                        <p className="text-xs text-[#606A78]">Sample dataset · CSV & GeoJSON</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#8A94A6]" />
                  </button>

                  <div className="rounded-2xl bg-[#EEF3FA] p-4 text-xs text-[#4B5565] space-y-2">
                    <p className="font-bold text-[#111318]">Built for real fieldwork</p>
                    <p>
                      Includes immutable survey versions, offline IndexedDB queue, traffic count sessions, consent-gated interviews, and live team maps.
                    </p>
                    <button
                      type="button"
                      onClick={handleLaunchDemo}
                      className="text-[#111318] font-bold underline underline-offset-4"
                    >
                      Launch interactive workspace →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supplied Portrait Field Video Showcase Section */}
      <section id="field-video" className="scroll-mt-24 max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="rounded-[32px] bg-white/90 border border-white shadow-[0_18px_46px_-18px_rgba(24,48,86,0.18)] p-7 sm:p-12 grid grid-cols-1 lg:grid-cols-12 items-center gap-10">
          {/* Portrait 9:16 Video Frame — preserves exact 1080x1920 subject & aspect ratio */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-[270px] sm:w-[300px] aspect-[9/16] rounded-[36px] overflow-hidden border-[6px] border-[#111318] bg-[#DCE8F7] shadow-2xl">
              {reducedMotion ? (
                // Reduced-motion poster fallback
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/media/hero-glass-map.jpg"
                  alt="Fieldly mobile field collection preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <video
                  ref={(el) => {
                    if (!el) return;
                    if (videoPlaying) {
                      void el.play().catch(() => {});
                    } else {
                      el.pause();
                    }
                  }}
                  src="/media/field-hero.mp4"
                  poster="/media/hero-glass-map.jpg"
                  muted
                  loop
                  playsInline
                  autoPlay
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
              )}

              {/* Subtle icy-blue tint + readable dark bottom gradient overlay */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#111318]/80 via-[#111318]/15 to-[#DCE8F7]/20 pointer-events-none"
              />

              <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                <span className="rounded-full bg-white/90 backdrop-blur-md px-3 py-1 text-[11px] font-bold text-[#111318]">
                  Fieldly Mobile
                </span>
                {!reducedMotion && (
                  <button
                    type="button"
                    onClick={() => setVideoPlaying((p) => !p)}
                    aria-label={videoPlaying ? "Pause field video" : "Play field video"}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md hover:bg-black/75 transition"
                  >
                    {videoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </button>
                )}
              </div>

              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#DCE8F7]">
                  Every place. A new insight.
                </p>
                <p className="mt-1 text-lg font-bold leading-snug">
                  Offline-ready GIS collection in your pocket.
                </p>
              </div>
            </div>
          </div>

          {/* Field Capabilities List */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <span className="inline-flex rounded-full bg-[#DCE8F7] px-3.5 py-1 text-xs font-bold text-[#111318]">
                Complete GIS Field Platform
              </span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#111318]">
                Engineered for real-world field teams.
              </h2>
              <p className="mt-2 text-base text-[#606A78]">
                Every capability from classroom urban audits to multi-team arterial traffic counts—unified in one calm, dependable workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: WifiOff,
                  title: "Offline queue & idempotent sync",
                  desc: "Save drafts, photos, and audio locally in IndexedDB with zero duplicate submissions.",
                },
                {
                  icon: ShieldCheck,
                  title: "Interview consent & privacy",
                  desc: "Server-enforced GPS masking for interviews and private 90-second audio clips.",
                },
                {
                  icon: Timer,
                  title: "Shared traffic count sessions",
                  desc: "Synchronized 3-second countdowns, directional tallies, and QA comparison mode.",
                },
                {
                  icon: Download,
                  title: "QGIS-ready GeoJSON & CSV",
                  desc: "Filter-aware exports with formula protection and clean EPSG:4326 spatial features.",
                },
              ].map((cap) => {
                const Icon = cap.icon;
                return (
                  <div key={cap.title} className="rounded-2xl bg-[#F5F8FD] border border-[#E1E7EF] p-4">
                    <Icon className="h-5 w-5 text-[#111318]" />
                    <h3 className="mt-2.5 text-sm font-bold text-[#111318]">{cap.title}</h3>
                    <p className="mt-1 text-xs text-[#606A78] leading-relaxed">{cap.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/register" className="fieldly-pill-btn px-7 py-3.5 text-sm">
                Start your first project
              </Link>
              <Link
                href="/resources"
                className="rounded-full border border-[#CDD7E5] bg-white px-6 py-3.5 text-sm font-semibold text-[#111318] hover:bg-[#F5F8FD] transition"
              >
                Read field guide
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer with Working Destinations */}
      <footer className="border-t border-white/70 bg-white/70 backdrop-blur-md mt-8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-2 md:grid-cols-5 gap-8 text-sm">
          <div className="col-span-2">
            <FieldlyLogo size="md" surface="light" />
            <p className="mt-3 text-xs text-[#606A78] max-w-xs leading-relaxed">
              Modern GIS and field-survey platform for designing versioned surveys, collecting offline insights, and mapping spatial data.
            </p>
          </div>
          <div>
            <p className="font-bold text-[#111318] mb-3">Workspace</p>
            <ul className="space-y-2 text-xs text-[#606A78]">
              <li><Link href="/dashboard" className="hover:text-[#111318]">Overview</Link></li>
              <li><Link href="/projects" className="hover:text-[#111318]">Projects</Link></li>
              <li><Link href="/surveys" className="hover:text-[#111318]">Surveys</Link></li>
              <li><Link href="/map" className="hover:text-[#111318]">GIS Map</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-[#111318] mb-3">Field Tools</p>
            <ul className="space-y-2 text-xs text-[#606A78]">
              <li><Link href="/join" className="hover:text-[#111318]">Join with code</Link></li>
              <li><Link href="/interviews" className="hover:text-[#111318]">Interviews</Link></li>
              <li><Link href="/traffic-sessions" className="hover:text-[#111318]">Traffic sessions</Link></li>
              <li><Link href="/offline" className="hover:text-[#111318]">Offline queue</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-[#111318] mb-3">Resources</p>
            <ul className="space-y-2 text-xs text-[#606A78]">
              <li><Link href="/resources" className="hover:text-[#111318]">Field Guide & GIS Docs</Link></li>
              <li><Link href="/login" className="hover:text-[#111318]">Log in</Link></li>
              <li><Link href="/register" className="hover:text-[#111318]">Get started</Link></li>
              <li><Link href="/forgot-password" className="hover:text-[#111318]">Password recovery</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#E1E7EF] px-5 sm:px-8 py-5">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#606A78]">
            <p className="text-center sm:text-left">
              © {new Date().getFullYear()} Fieldly GIS &amp; Field Surveys. Map data © OpenStreetMap contributors &amp; Esri.
            </p>
            <DeveloperCredit variant="footer" />
          </div>
        </div>
      </footer>
    </div>
  );
}
