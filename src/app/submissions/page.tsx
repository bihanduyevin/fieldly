"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  Download,
  Lock,
  MapPin,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge, UserAvatar } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";
import {
  GpsAnswer,
  NoiseAnswer,
  SubmissionRecord,
  SubmissionReviewStatus,
  TrafficAnswer,
  canEditSurveys,
  canManageProject,
  summarizeTraffic,
} from "@/lib/domain";
import {
  exportSubmissionsToCsv,
  exportSubmissionsToGeoJson,
  triggerFileDownload,
} from "@/lib/exports";

function SubmissionsExplorer() {
  const params = useSearchParams();
  const {
    user,
    projects,
    surveys,
    submissions,
    searchQuery,
    updateSubmissionReview,
    deleteSubmission,
  } = useFieldly();

  const [localSearch, setLocalSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [surveyFilter, setSurveyFilter] = useState("all");
  const [collectorFilter, setCollectorFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [noiseFilter, setNoiseFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selectedId, setSelectedId] = useState<string | null>(params.get("selected"));

  const q = (localSearch || searchQuery).trim().toLowerCase();

  const collectors = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of submissions) map.set(s.collector_id, s.collector_name);
    return Array.from(map.entries());
  }, [submissions]);

  const filtered = useMemo(() => {
    return submissions.filter((sub) => {
      if (projectFilter !== "all" && sub.project_id !== projectFilter) return false;
      if (surveyFilter !== "all" && sub.survey_id !== surveyFilter) return false;
      if (collectorFilter !== "all" && sub.collector_id !== collectorFilter) return false;
      if (statusFilter !== "all" && sub.review_status !== statusFilter) return false;
      if (dateFilter && !sub.captured_at.startsWith(dateFilter)) return false;
      if (noiseFilter !== "all") {
        const hasMethod = sub.questions.some((qu) => {
          if (qu.type !== "noise") return false;
          const val = sub.answers[qu.id] as NoiseAnswer | undefined;
          return val?.method === noiseFilter;
        });
        if (!hasMethod) return false;
      }
      if (
        q &&
        !sub.survey_title.toLowerCase().includes(q) &&
        !sub.collector_name.toLowerCase().includes(q) &&
        !(sub.project_title ?? "").toLowerCase().includes(q) &&
        !JSON.stringify(sub.answers).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    submissions,
    projectFilter,
    surveyFilter,
    collectorFilter,
    statusFilter,
    dateFilter,
    noiseFilter,
    q,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const selectedSub: SubmissionRecord | undefined = submissions.find((s) => s.id === selectedId);
  const selectedProj = projects.find((p) => p.id === selectedSub?.project_id);

  // Summary chart counts from real filtered results
  const statusCounts = useMemo(() => {
    const counts = { verified: 0, submitted: 0, needs_review: 0, flagged: 0 };
    for (const r of filtered) {
      counts[r.review_status] = (counts[r.review_status] ?? 0) + 1;
    }
    return counts;
  }, [filtered]);

  return (
    <AppShell breadcrumb="Submissions & Results">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Submissions & Results</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Review field responses, verify quality, and export filtered CSV or GIS-ready GeoJSON.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              triggerFileDownload(
                "fieldly-submissions.csv",
                exportSubmissionsToCsv(filtered),
                "text/csv;charset=utf-8"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV ({filtered.length})
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              triggerFileDownload(
                "fieldly-submissions.geojson",
                JSON.stringify(exportSubmissionsToGeoJson(filtered), null, 2),
                "application/geo+json"
              )
            }
            className="fieldly-pill-btn px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export GeoJSON
          </button>
        </div>
      </div>

      {/* Real Query Summary Bar Chart */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {(
          [
            { key: "verified", label: "Verified", color: "bg-emerald-500" },
            { key: "submitted", label: "Submitted", color: "bg-[#3B7BE5]" },
            { key: "needs_review", label: "Needs review", color: "bg-amber-500" },
            { key: "flagged", label: "Flagged", color: "bg-red-500" },
          ] as const
        ).map((bucket) => {
          const val = statusCounts[bucket.key];
          const pct = filtered.length === 0 ? 0 : Math.round((val / filtered.length) * 100);
          return (
            <div key={bucket.key} className="fieldly-card p-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>{bucket.label}</span>
                <BarChart3 className="h-3.5 w-3.5" />
              </div>
              <p className="mt-1 text-2xl font-bold tabular-nums">{val}</p>
              <div className="mt-2 h-1.5 rounded-full bg-[var(--bg-soft-blue)] overflow-hidden">
                <div className={`h-full rounded-full ${bucket.color}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Multi-Filter Toolbar */}
      <div className="fieldly-card p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search answers, collectors, surveys…"
            className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] pl-10 pr-4 py-2 text-xs"
          />
        </div>
        <select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => {
            setProjectFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs font-semibold"
        >
          <option value="all">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by survey"
          value={surveyFilter}
          onChange={(e) => {
            setSurveyFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs font-semibold"
        >
          <option value="all">All surveys</option>
          {surveys.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by collector"
          value={collectorFilter}
          onChange={(e) => {
            setCollectorFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs font-semibold"
        >
          <option value="all">All collectors</option>
          {collectors.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs font-semibold"
        >
          <option value="all">All statuses</option>
          <option value="submitted">Submitted</option>
          <option value="verified">Verified</option>
          <option value="needs_review">Needs review</option>
          <option value="flagged">Flagged</option>
        </select>
        <select
          aria-label="Filter by noise method"
          value={noiseFilter}
          onChange={(e) => {
            setNoiseFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs font-semibold"
        >
          <option value="all">All noise methods</option>
          <option value="microphone_relative">Phone · dBFS</option>
          <option value="external_meter">External meter · dB(A)</option>
        </select>
        <input
          type="date"
          aria-label="Filter by capture date"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs font-semibold"
        />
      </div>

      {/* Results Table */}
      <div className="fieldly-card p-5 overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <th className="pb-3 pr-4">Survey</th>
              <th className="pb-3 pr-4">Project</th>
              <th className="pb-3 pr-4">Collector</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 pr-4">Captured</th>
              <th className="pb-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {paginated.map((sub) => (
              <tr
                key={sub.id}
                onClick={() => setSelectedId(sub.id)}
                className={`cursor-pointer hover:bg-[var(--bg-surface-muted)] transition ${
                  selectedId === sub.id ? "bg-[var(--bg-soft-blue)]/40" : ""
                }`}
              >
                <td className="py-3.5 pr-4 font-bold whitespace-nowrap">
                  {sub.survey_title}{" "}
                  <span className="text-xs font-normal text-[var(--text-muted)]">v{sub.version_number}</span>
                </td>
                <td className="py-3.5 pr-4 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                  {sub.project_title}
                </td>
                <td className="py-3.5 pr-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-2">
                    <UserAvatar
                      name={sub.collector_name}
                      src={sub.collector_id === user?.id ? user?.avatar_url : undefined}
                      size={24}
                    />
                    {sub.collector_name}
                  </span>
                </td>
                <td className="py-3.5 pr-4 whitespace-nowrap">
                  <StatusBadge status={sub.review_status} />
                </td>
                <td className="py-3.5 pr-4 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                  {new Date(sub.captured_at).toLocaleString()}
                </td>
                <td className="py-3.5 text-right text-xs font-semibold text-[var(--accent-blue)]">
                  View
                </td>
              </tr>
            ))}
            {paginated.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-[var(--text-secondary)]">
                  No submissions match the selected filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">
              Page {page} of {totalPages} ({filtered.length} total)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Submission Detail Drawer */}
      {selectedSub && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-[var(--bg-surface)] h-full overflow-y-auto p-6 shadow-2xl border-l border-[var(--border-subtle)]">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <p className="text-xs font-semibold text-[var(--accent-blue)]">
                  {selectedSub.project_title} · v{selectedSub.version_number}
                </p>
                <h2 className="text-xl font-bold">{selectedSub.survey_title}</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Collected by <strong>{selectedSub.collector_name}</strong> ·{" "}
                  {new Date(selectedSub.captured_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close detail"
                onClick={() => setSelectedId(null)}
                className="rounded-full p-2 hover:bg-[var(--bg-surface-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Review Status Controls */}
            {selectedProj && canEditSurveys(selectedProj.role) && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg-surface-muted)] p-3.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold">Review status:</span>
                  <select
                    value={selectedSub.review_status}
                    onChange={(e) =>
                      void updateSubmissionReview(
                        selectedSub.id,
                        e.target.value as SubmissionReviewStatus
                      )
                    }
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold"
                  >
                    <option value="submitted">Submitted</option>
                    <option value="verified">Verified</option>
                    <option value="needs_review">Needs review</option>
                    <option value="flagged">Flagged</option>
                  </select>
                </div>
                {canManageProject(selectedProj.role) && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSubmission(selectedSub.id);
                      setSelectedId(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete record
                  </button>
                )}
              </div>
            )}

            {selectedSub.location_hidden && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[var(--bg-soft-blue)]/60 p-3 text-xs font-medium">
                <Lock className="h-4 w-4 text-[var(--accent-blue)] shrink-0" />
                Interview location coordinates are hidden by project privacy settings.
              </div>
            )}

            {/* Answers List */}
            <div className="mt-5 space-y-3">
              {selectedSub.questions.map((qu) => {
                const val = selectedSub.answers[qu.id];
                if (val === undefined) return null;
                return (
                  <div key={qu.id} className="rounded-2xl border border-[var(--border-subtle)] p-4">
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">{qu.label}</p>
                    <div className="mt-1.5 text-sm text-[var(--text-primary)]">
                      {qu.type === "gps" && typeof val === "object" ? (
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <MapPin className="h-4 w-4 text-[var(--accent-blue)]" />
                          {(val as GpsAnswer).lat.toFixed(6)}, {(val as GpsAnswer).lon.toFixed(6)} ·{" "}
                          {(val as GpsAnswer).method}
                          {(val as GpsAnswer).accuracy_m !== undefined &&
                            ` (±${(val as GpsAnswer).accuracy_m}m)`}
                        </div>
                      ) : qu.type === "noise" && typeof val === "object" ? (
                        <p className="font-semibold">
                          {(val as NoiseAnswer).value} {(val as NoiseAnswer).units} ·{" "}
                          {(val as NoiseAnswer).duration_s}s (
                          {(val as NoiseAnswer).method === "microphone_relative"
                            ? "Uncalibrated phone dBFS"
                            : `External meter: ${(val as NoiseAnswer).source}`}
                          )
                        </p>
                      ) : qu.type === "traffic" && typeof val === "object" ? (
                        (() => {
                          const sum = summarizeTraffic(val as TrafficAnswer);
                          return (
                            <div className="space-y-1 text-xs">
                              <p className="font-bold text-sm">
                                {sum.total} total counted · {sum.active_seconds}s active
                              </p>
                              {Object.entries(sum.counts).map(([dir, cats]) => (
                                <p key={dir} className="text-[var(--text-secondary)]">
                                  <strong>{dir}:</strong>{" "}
                                  {Object.entries(cats)
                                    .map(([c, n]) => `${c} (${n})`)
                                    .join(", ")}
                                </p>
                              ))}
                            </div>
                          );
                        })()
                      ) : Array.isArray(val) ? (
                        <div className="flex flex-wrap gap-1.5">
                          {val.map((item) => (
                            <span
                              key={String(item)}
                              className="rounded-full bg-[var(--bg-soft-blue)] px-3 py-1 text-xs font-semibold"
                            >
                              {String(item)}
                            </span>
                          ))}
                        </div>
                      ) : typeof val === "boolean" ? (
                        <span className="font-semibold">{val ? "Yes" : "No"}</span>
                      ) : typeof val === "object" ? (
                        <pre className="text-xs font-mono overflow-x-auto bg-[var(--bg-surface-muted)] p-2 rounded-xl">
                          {JSON.stringify(val, null, 2)}
                        </pre>
                      ) : (
                        <p>{String(val)}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function SubmissionsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <SubmissionsExplorer />
    </Suspense>
  );
}
