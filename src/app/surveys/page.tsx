"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Car,
  ClipboardList,
  Copy,
  Layers,
  MessageSquare,
  Play,
  Plus,
  Search,
  Settings2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";
import {
  SURVEY_TEMPLATES,
  Survey,
  canCollect,
  canEditSurveys,
  isInterviewSurvey,
  isTrafficSurvey,
} from "@/lib/domain";

function iconForSurvey(s: Survey) {
  const t = s.title.toLowerCase();
  if (t.includes("traffic") || isTrafficSurvey(s.draft_questions)) return Car;
  if (t.includes("interview") || isInterviewSurvey(s.draft_questions)) return MessageSquare;
  if (t.includes("building")) return Building2;
  if (t.includes("land") || t.includes("space")) return Layers;
  return ClipboardList;
}

export default function SurveysPage() {
  const router = useRouter();
  const { projects, surveys, searchQuery, createSurvey, duplicateSurvey } = useFieldly();

  const [localSearch, setLocalSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft" | "closed">("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ?? "");
  const [newTitle, setNewTitle] = useState("");
  const [newTemplate, setNewTemplate] = useState<string>("Urban Mobility Survey");
  const [busy, setBusy] = useState(false);

  const q = (localSearch || searchQuery).trim().toLowerCase();

  const filtered = useMemo(() => {
    return surveys.filter((s) => {
      if (projectFilter !== "all" && s.project_id !== projectFilter) return false;
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (q && !s.title.toLowerCase().includes(q) && !s.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [surveys, projectFilter, statusFilter, q]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const pid = selectedProjectId || projects[0]?.id;
    if (!pid) return;
    setBusy(true);
    const res = await createSurvey(pid, newTitle.trim() || newTemplate, newTemplate);
    setBusy(false);
    if (res.survey) {
      setModalOpen(false);
      setNewTitle("");
      router.push(`/surveys/${res.survey.id}`);
    }
  };

  return (
    <AppShell breadcrumb="Surveys">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Surveys</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Design versioned field surveys, preview collector flows, and launch offline data collection.
          </p>
        </div>
        <button
          type="button"
          disabled={projects.length === 0}
          onClick={() => {
            setSelectedProjectId(projects[0]?.id ?? "");
            setModalOpen(true);
          }}
          className="fieldly-pill-btn px-5 py-2.5 text-sm self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New survey
        </button>
      </div>

      {/* Filters */}
      <div className="fieldly-card p-4 mb-5 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search surveys…"
            className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] pl-10 pr-4 py-2 text-sm"
          />
        </div>
        <select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold"
        >
          <option value="all">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1.5">
          {(["all", "published", "draft", "closed"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                  : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Survey Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((s) => {
          const proj = projects.find((p) => p.id === s.project_id);
          const Icon = iconForSurvey(s);
          const canEdit = proj ? canEditSurveys(proj.role) : false;
          const mayCollect = proj ? canCollect(proj.role) : true;
          return (
            <article key={s.id} className="fieldly-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <StatusBadge status={s.status} />
                </div>
                <h2 className="mt-4 text-lg font-bold">{s.title}</h2>
                <p className="text-xs font-semibold text-[var(--accent-blue)] mt-0.5">
                  {proj?.title ?? "Project"} ·{" "}
                  {s.published_version_number ? `v${s.published_version_number}` : "Draft only"}
                </p>
                <p className="mt-2 text-sm text-[var(--text-secondary)] line-clamp-2">
                  {s.description || `${s.draft_questions.length} configured questions.`}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {s.submissions_count} responses
                </span>
                <div className="flex items-center gap-1.5">
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        title="Duplicate survey"
                        onClick={() => void duplicateSurvey(s.id)}
                        className="rounded-full p-2 hover:bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <Link
                        href={`/surveys/${s.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                        Builder
                      </Link>
                    </>
                  )}
                  {s.status === "published" && mayCollect && (
                    <Link
                      href={`/collect/${s.id}`}
                      className="fieldly-pill-btn px-3.5 py-1.5 text-xs"
                    >
                      <Play className="h-3 w-3" />
                      Collect
                    </Link>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="fieldly-card p-12 text-center">
          <Layers className="h-10 w-10 mx-auto text-[var(--text-muted)]" />
          <h2 className="mt-3 text-lg font-bold">No surveys yet</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create a survey from a GIS template or build a custom form from scratch.
          </p>
        </div>
      )}

      {/* Create Survey Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="fieldly-card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Create survey</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 hover:bg-[var(--bg-surface-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Project
                </label>
                <select
                  required
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Survey name
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Pedestrian Access Audit"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Template
                </label>
                <select
                  value={newTemplate}
                  onChange={(e) => setNewTemplate(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm"
                >
                  {SURVEY_TEMPLATES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" disabled={busy} className="fieldly-pill-btn px-5 py-2 text-sm">
                  {busy ? "Creating…" : "Open builder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
