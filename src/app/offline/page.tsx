"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  FileEdit,
  Info,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";
import { formatRelativeTime } from "@/lib/domain";

export default function OfflineQueuePage() {
  const { isOnline, syncing, localDrafts, syncNow, removeDraft, queueDraftForSync } = useFieldly();
  const [message, setMessage] = useState<string | null>(null);

  const drafts = localDrafts.filter((d) => d.state === "draft");
  const queue = localDrafts.filter((d) => d.state !== "draft");

  const handleSync = async () => {
    const res = await syncNow();
    setMessage(
      res.synced > 0 || res.failed > 0
        ? `Sync finished: ${res.synced} synced, ${res.failed} failed.`
        : "Everything queued is already up to date."
    );
  };

  return (
    <AppShell breadcrumb="Offline Queue & Drafts">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">On this device</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage saved drafts and queued offline submissions stored in browser IndexedDB.
          </p>
        </div>
        <button
          type="button"
          disabled={!isOnline || syncing}
          onClick={() => void handleSync()}
          className="fieldly-pill-btn px-5 py-2.5 text-sm self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing…" : isOnline ? "Sync now" : "Offline"}
        </button>
      </div>

      {/* Clear distinction between Offline Form Collection vs Online Basemaps */}
      <div className="fieldly-card p-4 mb-6 flex items-start gap-3 bg-[var(--bg-soft-blue)]/40 border-[#C6D8F0]">
        <Info className="h-5 w-5 text-[var(--accent-blue)] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">Offline collection vs. offline basemaps:</strong>{" "}
          Survey forms, saved drafts, GPS coordinates, photos, traffic tallies, and private interview audio clips are persisted locally in IndexedDB and sync safely with idempotent IDs when reconnected. Interactive street basemap tiles are loaded online and are not cached for offline browsing unless a licensed CORS tile source is explicitly configured.
        </div>
      </div>

      {message && (
        <div className="mb-5 rounded-2xl bg-[var(--bg-soft-blue)] px-4 py-3 text-sm font-medium flex items-center justify-between">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs font-bold">
            Close
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Saved Drafts */}
        <section className="fieldly-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold flex items-center gap-2">
              <FileEdit className="h-4 w-4" />
              Saved on this device ({drafts.length})
            </h2>
          </div>
          {drafts.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
              No drafts saved locally. Start any survey and choose &ldquo;Save draft&rdquo; to resume later.
            </p>
          ) : (
            <div className="space-y-3">
              {drafts.map((d) => (
                <div
                  key={d.id}
                  className="rounded-2xl border border-[var(--border-subtle)] p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{d.survey_title}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {d.project_title} · v{d.version_number} · updated {formatRelativeTime(d.updated_at)}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      {Object.keys(d.answers).length} answers · {Object.keys(d.photos).length} photos ·{" "}
                      {Object.keys(d.clips).length} audio clips
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      href={`/collect/${d.survey_id}?draft=${d.id}`}
                      className="fieldly-pill-btn px-3.5 py-1.5 text-xs"
                    >
                      Resume
                    </Link>
                    <button
                      type="button"
                      aria-label="Discard draft"
                      onClick={() => void removeDraft(d.id)}
                      className="rounded-full p-2 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Submission Sync Queue */}
        <section className="fieldly-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold flex items-center gap-2">
              <CloudOff className="h-4 w-4" />
              Submission queue ({queue.length})
            </h2>
          </div>
          {queue.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
              No queued or recently synced submissions on this device.
            </p>
          ) : (
            <div className="space-y-3">
              {queue.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[var(--border-subtle)] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">{item.survey_title}</p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {item.project_title} · ID {item.id.slice(0, 8)} · {formatRelativeTime(item.updated_at)}
                      </p>
                    </div>
                    <StatusBadge
                      status={item.state}
                      label={
                        item.state === "waiting"
                          ? "Waiting to sync"
                          : item.state === "syncing"
                          ? "Syncing"
                          : item.state === "synced"
                          ? "Synced"
                          : "Sync failed"
                      }
                    />
                  </div>
                  {item.error && (
                    <div className="flex items-start gap-2 rounded-xl bg-[var(--status-danger-bg)] p-2.5 text-xs text-[var(--status-danger-text)]">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{item.error}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    {item.state === "synced" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 dark:text-green-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed on server
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isOnline || syncing}
                        onClick={() => void queueDraftForSync(item)}
                        className="text-xs font-semibold text-[var(--accent-blue)] hover:underline disabled:opacity-40"
                      >
                        Retry upload
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void removeDraft(item.id)}
                      className="text-xs font-semibold text-[var(--text-muted)] hover:text-red-600"
                    >
                      Remove local copy
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
