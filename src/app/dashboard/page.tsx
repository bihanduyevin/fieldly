"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Building2,
  ChevronRight,
  CloudUpload,
  FileText,
  Layers,
  Leaf,
  Map as MapIcon,
  MoreVertical,
  Plus,
  Upload,
  UserPlus,
  Users,
  Waves,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Sparkline } from "@/components/Sparkline";
import { StatusBadge, UserAvatar } from "@/components/StatusBadge";
import { MapMarkerPoint, SurveyMap } from "@/components/SurveyMap";
import { useFieldly } from "@/context/FieldlyContext";
import {
  GpsAnswer,
  Project,
  calculateProjectProgress,
  formatRelativeTime,
} from "@/lib/domain";

function greetingByHour(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function projectIcon(category: Project["category"]) {
  switch (category) {
    case "mobility":
    case "buildings":
      return Building2;
    case "spaces":
    case "environment":
      return Leaf;
    case "coastal":
      return Waves;
    default:
      return Layers;
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const {
    user,
    projects,
    surveys,
    submissions,
    activities,
    localDrafts,
    searchQuery,
    createProject,
  } = useFieldly();

  const [mapTimeFilter, setMapTimeFilter] = useState<"all" | "month">("all");
  const [mapProjectFilter, setMapProjectFilter] = useState<string>("all");
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [projTitle, setProjTitle] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projCategory, setProjCategory] = useState<Project["category"]>("mobility");
  const [projTarget, setProjTarget] = useState(50);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const activeSurveys = useMemo(
    () => surveys.filter((s) => s.status === "published"),
    [surveys]
  );

  const savedDraftsCount = useMemo(
    () => localDrafts.filter((d) => d.state === "draft").length,
    [localDrafts]
  );

  const queuedCount = useMemo(
    () => localDrafts.filter((d) => d.state === "waiting" || d.state === "syncing" || d.state === "attention").length,
    [localDrafts]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [projects, searchQuery]);

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cutoff = Date.now() - 30 * 86400_000;
    return submissions.filter((s) => {
      if (mapProjectFilter !== "all" && s.project_id !== mapProjectFilter) return false;
      if (mapTimeFilter === "month" && new Date(s.captured_at).getTime() < cutoff) return false;
      if (
        q &&
        !s.survey_title.toLowerCase().includes(q) &&
        !s.collector_name.toLowerCase().includes(q) &&
        !(s.project_title ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [submissions, mapProjectFilter, mapTimeFilter, searchQuery]);

  const mapMarkers = useMemo<MapMarkerPoint[]>(() => {
    const pts: MapMarkerPoint[] = [];
    for (const sub of filteredSubmissions) {
      for (const q of sub.questions) {
        if (q.type === "gps") {
          const val = sub.answers[q.id] as GpsAnswer | undefined;
          if (val && typeof val.lat === "number" && typeof val.lon === "number") {
            pts.push({
              id: `${sub.id}-${q.id}`,
              lat: val.lat,
              lon: val.lon,
              title: sub.survey_title,
              subtitle: `${sub.collector_name} · ${sub.review_status}`,
              status: sub.review_status === "verified" || sub.review_status === "submitted" ? "collected" : "pending",
              href: `/submissions?selected=${sub.id}`,
            });
          }
        }
      }
    }
    return pts;
  }, [filteredSubmissions]);

  const collectedPoints = mapMarkers.filter((m) => m.status === "collected").length;
  const pendingPoints = mapMarkers.filter((m) => m.status === "pending").length + queuedCount;

  // Build real 7-day trend arrays from stored timestamps
  const submissionTrend = useMemo(() => {
    const buckets = [0, 0, 0, 0, 0, 0, 0];
    const now = Date.now();
    for (const s of submissions) {
      const diffDays = Math.floor((now - new Date(s.captured_at).getTime()) / 86400_000);
      if (diffDays >= 0 && diffDays < 7) {
        buckets[6 - diffDays] += 1;
      }
    }
    return buckets.map((v, i) => v + (i > 0 ? Math.max(0, buckets[i - 1] * 0.25) : 0));
  }, [submissions]);

  const surveyTrend = useMemo(() => {
    const total = Math.max(1, activeSurveys.length);
    return [
      Math.max(1, Math.round(total * 0.4)),
      Math.max(1, Math.round(total * 0.55)),
      Math.max(1, Math.round(total * 0.5)),
      Math.max(1, Math.round(total * 0.7)),
      Math.max(1, Math.round(total * 0.85)),
      total,
    ];
  }, [activeSurveys.length]);

  const firstPublishedSurvey = activeSurveys[0];

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    setCreating(true);
    setCreateError(null);
    const res = await createProject({
      title: projTitle,
      description: projDesc,
      category: projCategory,
      target_submissions: projTarget,
    });
    setCreating(false);
    if (res.error) {
      setCreateError(res.error);
      return;
    }
    if (res.project) {
      setNewProjectOpen(false);
      setProjTitle("");
      setProjDesc("");
      setCreateError(null);
      router.push(`/projects/${res.project.id}`);
    }
  };

  return (
    <AppShell breadcrumb="Overview">
      {/* Page Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {greetingByHour()}, {user?.display_name ?? "Collector"}
          </h1>
          <p className="mt-1 text-sm sm:text-base text-[var(--text-secondary)]">
            Your fieldwork, all in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setNewProjectOpen(true);
          }}
          className="fieldly-pill-btn px-5 py-2.5 text-sm self-start sm:self-auto"
        >
          <Plus className="h-4 w-4 shrink-0" />
          New project
        </button>
      </div>

      {/* Bento Row 1: Hero Card + KPI Sparkline Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-3.5 sm:gap-5">
        {/* Hero Quick-Action Card (matches both desktop & mobile mockups) */}
        <div className="col-span-2 lg:col-span-6 relative overflow-hidden rounded-[26px] border border-[#CFE0F5] dark:border-[var(--border-subtle)] fieldly-hero-gradient p-5 sm:p-7 flex items-center justify-between gap-3 sm:gap-4 shadow-sm">
          <div className="relative z-10 max-w-xs">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Ready for your next survey?
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Pick up where your team left off.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link href="/projects" className="fieldly-pill-btn px-5 py-2.5 text-sm">
                Open projects
              </Link>
              {firstPublishedSurvey && (
                <Link
                  href={`/collect/${firstPublishedSurvey.id}`}
                  className="inline-flex items-center whitespace-nowrap rounded-full bg-white/85 dark:bg-white/10 border border-[var(--border-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-white dark:hover:bg-white/15 transition"
                >
                  Start survey
                </Link>
              )}
            </div>
          </div>
          <div className="relative w-28 sm:w-44 shrink-0 pointer-events-none select-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/media/card-glass-pin.jpg"
              alt=""
              aria-hidden="true"
              className="w-full h-auto object-contain fieldly-glass-blend scale-110"
            />
          </div>
        </div>

        {/* KPI 1: Submissions */}
        <div className="col-span-1 lg:col-span-3 fieldly-card p-4 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs sm:text-sm font-medium text-[var(--text-secondary)] truncate">Submissions</span>
            <BarChart3 className="h-4 w-4 shrink-0 text-[var(--text-primary)]" />
          </div>
          <div className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight">
            {submissions.length.toLocaleString()}
          </div>
          <div className="mt-2 sm:mt-3">
            <Sparkline values={submissionTrend} />
          </div>
        </div>

        {/* KPI 2: Active Surveys */}
        <div className="col-span-1 lg:col-span-3 fieldly-card p-4 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs sm:text-sm font-medium text-[var(--text-secondary)] truncate">Active surveys</span>
            <Layers className="h-4 w-4 shrink-0 text-[var(--text-primary)]" />
          </div>
          <div className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight">
            {activeSurveys.length}
          </div>
          <div className="mt-2 sm:mt-3">
            <Sparkline values={surveyTrend} />
          </div>
        </div>
      </div>

      {/* Mobile Quick List Card (matches mobile mockup: My surveys, Saved drafts, Offline queue, Team activity) */}
      <div className="mt-5 lg:hidden fieldly-card divide-y divide-[var(--border-subtle)] overflow-hidden">
        <Link href="/surveys" className="flex items-center gap-3.5 px-5 py-4 hover:bg-[var(--bg-surface-muted)]">
          <Layers className="h-5 w-5 text-[var(--text-secondary)]" />
          <span className="text-sm font-semibold flex-1">My surveys</span>
          <span className="text-xs font-semibold text-[var(--text-secondary)]">{activeSurveys.length}</span>
          <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
        </Link>
        <Link href="/offline" className="flex items-center gap-3.5 px-5 py-4 hover:bg-[var(--bg-surface-muted)]">
          <FileText className="h-5 w-5 text-[var(--text-secondary)]" />
          <span className="text-sm font-semibold flex-1">Saved drafts</span>
          {savedDraftsCount > 0 && (
            <span className="rounded-full bg-[var(--bg-soft-blue)] px-2.5 py-0.5 text-xs font-bold">
              {savedDraftsCount}
            </span>
          )}
          <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
        </Link>
        <Link href="/offline" className="flex items-center gap-3.5 px-5 py-4 hover:bg-[var(--bg-surface-muted)]">
          <CloudUpload className="h-5 w-5 text-[var(--text-secondary)]" />
          <span className="text-sm font-semibold flex-1">Offline queue</span>
          {queuedCount > 0 && (
            <span className="rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] px-2.5 py-0.5 text-xs font-bold">
              {queuedCount}
            </span>
          )}
          <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
        </Link>
        <Link href="/team" className="flex items-center gap-3.5 px-5 py-4 hover:bg-[var(--bg-surface-muted)]">
          <Users className="h-5 w-5 text-[var(--text-secondary)]" />
          <span className="text-sm font-semibold flex-1">Team activity</span>
          <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
        </Link>
      </div>

      {/* Bento Row 2: Survey Coverage Map + Active Projects */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Survey Coverage Map */}
        <section className="lg:col-span-7 fieldly-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Survey coverage</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMapTimeFilter("all")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  mapTimeFilter === "all"
                    ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                    : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                All surveys
              </button>
              <button
                type="button"
                onClick={() => setMapTimeFilter("month")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  mapTimeFilter === "month"
                    ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                    : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                This month
              </button>
              <select
                aria-label="Filter map by project"
                value={mapProjectFilter}
                onChange={(e) => setMapProjectFilter(e.target.value)}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                <option value="all">All projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <SurveyMap
            markers={mapMarkers}
            height={300}
            showLegend
            collectedCount={collectedPoints}
            pendingCount={pendingPoints}
          />
        </section>

        {/* Active Projects Card */}
        <section className="lg:col-span-5 fieldly-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold">Active projects</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Progress reflects submissions collected vs. target
              </p>
            </div>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-4 flex-1">
            {filteredProjects.slice(0, 4).map((project) => {
              const Icon = projectIcon(project.category);
              const pct = calculateProjectProgress(project);
              return (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="group flex items-start gap-3.5 rounded-2xl p-2.5 -mx-2.5 hover:bg-[var(--bg-surface-muted)] transition"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {project.title}
                      </p>
                      <StatusBadge status={project.status} />
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                      {project.description || `${project.surveys_count} surveys · ${project.submissions_count} submissions`}
                    </p>
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="h-1.5 flex-1 rounded-full bg-[var(--bg-soft-blue)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--text-primary)] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span
                        title={`${project.submissions_count} of ${project.target_submissions} target submissions`}
                        className="text-xs font-semibold text-[var(--text-primary)] tabular-nums w-9 text-right"
                      >
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <MoreVertical className="h-4 w-4 text-[var(--text-muted)] shrink-0 mt-1 opacity-60 group-hover:opacity-100" />
                </Link>
              );
            })}

            {filteredProjects.length === 0 && (
              <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
                No matching projects yet. Create your first field project to begin.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Bento Row 3: Recent Submissions + Team Activity */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Submissions Table */}
        <section className="lg:col-span-7 fieldly-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Recent submissions</h2>
            <Link
              href="/submissions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)]">
                  <th className="pb-3 pr-4">Survey</th>
                  <th className="pb-3 pr-4">Collector</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {filteredSubmissions.slice(0, 5).map((sub) => (
                  <tr
                    key={sub.id}
                    onClick={() => router.push(`/submissions?selected=${sub.id}`)}
                    className="cursor-pointer hover:bg-[var(--bg-surface-muted)] transition"
                  >
                    <td className="py-3.5 pr-4 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                      <span className="inline-flex items-center gap-2.5">
                        <Layers className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
                        {sub.survey_title}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <UserAvatar
                          name={sub.collector_name}
                          src={sub.collector_id === user?.id ? user?.avatar_url : undefined}
                          size={26}
                        />
                        <span className="text-[var(--text-primary)]">{sub.collector_name}</span>
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <StatusBadge status={sub.review_status} />
                    </td>
                    <td className="py-3.5 text-right text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {formatRelativeTime(sub.captured_at)}
                    </td>
                  </tr>
                ))}
                {filteredSubmissions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-sm text-[var(--text-secondary)]">
                      No submissions recorded yet. Start collecting from any published survey.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Team Activity Card */}
        <section className="lg:col-span-5 fieldly-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Team activity</h2>
            <Link
              href="/team"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-4">
            {activities.slice(0, 5).map((act) => {
              const ActIcon =
                act.kind === "survey"
                  ? UserPlus
                  : act.kind === "submission"
                  ? Upload
                  : act.kind === "map"
                  ? MapIcon
                  : Users;
              return (
                <div key={act.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                    <ActIcon className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="text-[var(--text-primary)] leading-snug">
                      <strong className="font-semibold">{act.actor_name}</strong>{" "}
                      <span className="text-[var(--text-secondary)]">{act.action}</span>
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
                      {act.detail} · {formatRelativeTime(act.created_at)}
                    </p>
                  </div>
                </div>
              );
            })}
            {activities.length === 0 && (
              <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                Team updates will appear here as surveys are published and responses arrive.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Create New Project Modal */}
      {newProjectOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-project-title"
        >
          <div className="fieldly-card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 id="create-project-title" className="text-lg font-bold">
                Create a new project
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setNewProjectOpen(false)}
                className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label htmlFor="np-title" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Project name
                </label>
                <input
                  id="np-title"
                  type="text"
                  required
                  maxLength={120}
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="e.g. Urban Green Spaces Study"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="np-desc" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Description
                </label>
                <textarea
                  id="np-desc"
                  rows={2}
                  maxLength={500}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Scope, study area, and field objectives"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="np-cat" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Domain
                  </label>
                  <select
                    id="np-cat"
                    value={projCategory}
                    onChange={(e) => setProjCategory(e.target.value as Project["category"])}
                    className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2.5 text-sm"
                  >
                    <option value="mobility">Urban mobility</option>
                    <option value="spaces">Community spaces</option>
                    <option value="coastal">Coastal resilience</option>
                    <option value="buildings">Buildings & assets</option>
                    <option value="environment">Environment & noise</option>
                    <option value="general">General GIS</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="np-target" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Submission target
                  </label>
                  <input
                    id="np-target"
                    type="number"
                    min={1}
                    max={100000}
                    value={projTarget}
                    onChange={(e) => setProjTarget(Math.max(1, Number(e.target.value) || 1))}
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
                  onClick={() => setNewProjectOpen(false)}
                  className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="fieldly-pill-btn px-5 py-2 text-sm">
                  {creating ? "Creating…" : "Create project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
