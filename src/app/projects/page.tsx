"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Copy,
  FolderOpen,
  Layers,
  Leaf,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
  Waves,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";
import {
  Project,
  ProjectStatus,
  calculateProjectProgress,
  canManageProject,
  formatRelativeTime,
} from "@/lib/domain";

function categoryIcon(c: Project["category"]) {
  if (c === "mobility" || c === "buildings") return Building2;
  if (c === "spaces" || c === "environment") return Leaf;
  if (c === "coastal") return Waves;
  return Layers;
}

export default function ProjectsPage() {
  const router = useRouter();
  const {
    projects,
    trashedProjects,
    searchQuery,
    createProject,
    duplicateProject,
    trashProject,
  } = useFieldly();

  const [localSearch, setLocalSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");
  const [sortBy, setSortBy] = useState<"updated" | "title" | "submissions">("updated");
  const [showTrash, setShowTrash] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState<Project["category"]>("mobility");
  const [target, setTarget] = useState(50);
  const [busy, setBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const q = (localSearch || searchQuery).trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "submissions") return b.submissions_count - a.submissions_count;
      return b.updated_at.localeCompare(a.updated_at);
    });
  }, [projects, statusFilter, q, sortBy]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setCreateError(null);
    const res = await createProject({
      title,
      description: desc,
      category,
      target_submissions: target,
    });
    setBusy(false);
    if (res.error) {
      setCreateError(res.error);
      return;
    }
    if (res.project) {
      setModalOpen(false);
      setTitle("");
      setDesc("");
      setCreateError(null);
      router.push(`/projects/${res.project.id}`);
    }
  };

  return (
    <AppShell breadcrumb="Projects">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Field projects</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Organize surveys, invite field collectors, and monitor spatial progress.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowTrash((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--bg-surface-muted)] transition"
          >
            <Trash2 className="h-4 w-4" />
            Project Trash ({trashedProjects.length})
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="fieldly-pill-btn px-5 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            New project
          </button>
        </div>
      </div>

      {toast && (
        <div className="mb-4 rounded-2xl bg-[var(--bg-soft-blue)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Trash Panel */}
      {showTrash && (
        <section className="mb-6 fieldly-card p-5 border-dashed">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold">Project Trash</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Restoring a project preserves all published survey versions, submissions, and attachments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTrash(false)}
              className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Close
            </button>
          </div>
          {trashedProjects.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-4">Project Trash is empty.</p>
          ) : (
            <div className="space-y-2">
              {trashedProjects.map((tp) => (
                <div
                  key={tp.id}
                  className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-muted)] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-bold">{tp.title}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Moved to Trash {tp.trashed_at ? formatRelativeTime(tp.trashed_at) : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await trashProject(tp.id, true);
                      setToast(`Restored "${tp.title}".`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-pill)] text-[var(--bg-surface)] px-4 py-1.5 text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Search, Filter & Sort Toolbar */}
      <div className="fieldly-card p-4 mb-5 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter projects by name or description…"
            className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] pl-10 pr-4 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "in_progress", "collecting", "planning", "completed"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                  : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {st === "all" ? "All" : st.replace("_", " ")}
            </button>
          ))}
          <select
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold"
          >
            <option value="updated">Sort: Recently updated</option>
            <option value="submissions">Sort: Most submissions</option>
            <option value="title">Sort: Alphabetical</option>
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((project) => {
          const Icon = categoryIcon(project.category);
          const pct = calculateProjectProgress(project);
          const isAdmin = canManageProject(project.role);
          return (
            <article key={project.id} className="fieldly-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                    <Icon className="h-5 w-5 text-[var(--text-primary)]" />
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={project.status} />
                    <span className="rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-semibold capitalize text-[var(--text-secondary)]">
                      {project.role}
                    </span>
                  </div>
                </div>

                <Link href={`/projects/${project.id}`} className="block mt-4 group">
                  <h2 className="text-lg font-bold group-hover:text-[var(--accent-blue)] transition">
                    {project.title}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)] line-clamp-2">
                    {project.description || "Field GIS project ready for surveys and data collection."}
                  </p>
                </Link>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[var(--text-secondary)]">
                      {project.submissions_count} / {project.target_submissions} submissions
                    </span>
                    <span className="font-bold">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--bg-soft-blue)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--text-primary)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" />
                    {project.surveys_count} surveys
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {project.members_count}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {isAdmin && (
                    <button
                      type="button"
                      title="Duplicate project"
                      onClick={async () => {
                        const res = await duplicateProject(project.id);
                        if (res.project) setToast(`Duplicated "${project.title}".`);
                      }}
                      className="rounded-full p-2 hover:bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <Link
                    href={`/projects/${project.id}`}
                    className="rounded-full bg-[var(--accent-pill)] text-[var(--bg-surface)] px-4 py-1.5 font-semibold hover:opacity-90"
                  >
                    Open
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="fieldly-card p-12 text-center">
          <FolderOpen className="h-10 w-10 mx-auto text-[var(--text-muted)]" />
          <h2 className="mt-3 text-lg font-bold">No projects found</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create a project or adjust your search and status filters.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="fieldly-pill-btn mt-5 px-5 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            New project
          </button>
        </div>
      )}

      {/* New Project Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="fieldly-card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">New project</h2>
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
                  Project name
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Urban mobility corridor audit"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Project["category"])}
                    className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2.5 text-sm"
                  >
                    <option value="mobility">Urban mobility</option>
                    <option value="spaces">Community spaces</option>
                    <option value="coastal">Coastal resilience</option>
                    <option value="buildings">Buildings</option>
                    <option value="environment">Environment</option>
                    <option value="general">General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Target responses
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={target}
                    onChange={(e) => setTarget(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
              {createError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] px-4 py-2.5 text-xs font-semibold"
                >
                  {createError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" disabled={busy} className="fieldly-pill-btn px-5 py-2 text-sm">
                  {busy ? "Creating…" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
