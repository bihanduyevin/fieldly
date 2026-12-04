import React from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Download, Map, Shield, WifiOff } from "lucide-react";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function ResourcesPage() {
  return (
    <div className="relative z-10 min-h-screen fieldly-marketing-bg text-[var(--text-primary)]">
      <header className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <Link href="/">
          <FieldlyLogo size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to homepage
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-1 text-xs font-bold shadow-xs">
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
            Fieldly Documentation & Guides
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight">Field Survey & GIS Resources</h1>
          <p className="mt-2 text-base text-[var(--text-secondary)] max-w-2xl">
            Everything your team needs to configure Supabase, run offline fieldwork, protect interview privacy, and open Fieldly GeoJSON exports in QGIS.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              icon: WifiOff,
              title: "Offline Field Collection & Sync",
              points: [
                "Join a project online with a 32-character code or QR link to cache published survey versions.",
                "Drafts, photos (EXIF-stripped JPEG), traffic tallies, and interview WAV recordings persist locally in IndexedDB.",
                "Each submission uses a client-generated UUID so retries on flaky networks never create duplicates.",
                "Street basemap tiles load online; GPS coordinate capture continues working fully offline.",
              ],
            },
            {
              icon: Shield,
              title: "Interview Privacy & Audio Recordings",
              points: [
                "Consent must be the first required question in an interview survey.",
                "Enabling 'Hide interview locations' strips GPS coordinates on the server across all versions.",
                "Optional 90-second audio clips require separate recording consent and are readable only by the collector and project owner/admin.",
                "Audio clips are automatically excluded from CSV and GeoJSON exports.",
              ],
            },
            {
              icon: Download,
              title: "QGIS & Spreadsheet Exports",
              points: [
                "GeoJSON exports follow RFC 7946 (EPSG:4326) with one feature per captured point or polygon/line geometry.",
                "Records without visible locations export with null geometry so attribute rows remain intact.",
                "CSV exports neutralize spreadsheet formula prefixes (=, +, -, @) and include traffic & noise summaries.",
                "Acoustic readings distinguish uncalibrated phone dBFS from operator-entered external dB(A) meters.",
              ],
            },
            {
              icon: Map,
              title: "Roles, RLS & Team Maps",
              points: [
                "Five project roles (Owner, Admin, Manager, Collector, Viewer) enforced via PostgreSQL Row Level Security.",
                "Live Team Map positions expire after 90 seconds, stop on tab hide, and never enter export pipelines.",
                "Danger Zone permanent deletions verify exact item name, refresh live counts, and clean up storage.",
              ],
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <section key={card.title} className="fieldly-card p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-soft-blue)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="text-lg font-bold">{card.title}</h2>
                </div>
                <ul className="space-y-2 text-sm text-[var(--text-secondary)] list-disc pl-5">
                  {card.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <div className="fieldly-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">Ready to start collecting?</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Create an organizer account, join an existing study with a group code, or open the interactive workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/join" className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]">
              Join with code
            </Link>
            <Link href="/register" className="fieldly-pill-btn px-6 py-2.5 text-sm">
              Get started
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
