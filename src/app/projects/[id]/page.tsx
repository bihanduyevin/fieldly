"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Link2,
  Map as MapIcon,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Shield,
  Timer,
  Trash2,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge, UserAvatar } from "@/components/StatusBadge";
import { MapMarkerPoint, SurveyMap } from "@/components/SurveyMap";
import { DangerZoneSection } from "@/components/DangerZoneModal";
import { useFieldly } from "@/context/FieldlyContext";
import {
  GpsAnswer,
  ProjectRole,
  ProjectStatus,
  SURVEY_TEMPLATES,
  calculateProjectProgress,
  canCollect,
  canDeletePermanently,
  canEditSurveys,
  canManageProject,
  formatRelativeTime,
  isTrafficSurvey,
} from "@/lib/domain";
import {
  exportSubmissionsToCsv,
  exportSubmissionsToGeoJson,
  triggerFileDownload,
} from "@/lib/exports";

type TabId = "overview" | "surveys" | "map" | "data" | "team" | "settings";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    projects,
    surveys,
    trashedSurveys,
    submissions,
    members,
    createSurvey,
    duplicateSurvey,
    trashSurvey,
    updateProject,
    rotateInviteCode,
    trashProject,
    addTeamMember,
    updateMemberRole,
    revokeMember,
  } = useFieldly();

  const project = projects.find((p) => p.id === params.id);
  const [tab, setTab] = useState<TabId>("overview");
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Add survey form
  const [newSurveyTitle, setNewSurveyTitle] = useState("");
  const [newSurveyTemplate, setNewSurveyTemplate] = useState<string>("Urban Mobility Survey");
  const [addingSurvey, setAddingSurvey] = useState(false);

  // Project settings form
  const [editTitle, setEditTitle] = useState(project?.title ?? "");
  const [editDesc, setEditDesc] = useState(project?.description ?? "");
  const [editStatus, setEditStatus] = useState<ProjectStatus>(project?.status ?? "planning");
  const [editTarget, setEditTarget] = useState(project?.target_submissions ?? 50);
  const [editHideInterview, setEditHideInterview] = useState(project?.hide_interview_locations ?? true);
  const [editBounds, setEditBounds] = useState(
    project?.offline_bounds ? project.offline_bounds.join(", ") : ""
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // Add team member
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<ProjectRole>("collector");

  useEffect(() => {
    if (!project) return;
    setEditTitle(project.title);
    setEditDesc(project.description);
    setEditStatus(project.status);
    setEditTarget(project.target_submissions);
    setEditHideInterview(project.hide_interview_locations);
    setEditBounds(project.offline_bounds ? project.offline_bounds.join(", ") : "");
  }, [project]);

  useEffect(() => {
    if (!project?.invite_code) {
      setQrUrl(null);
      return;
    }
    const qrPayload = `fieldly://join/${project.invite_code}`;
    QRCode.toDataURL(qrPayload, { width: 240, margin: 2 })
      .then(setQrUrl)
      .catch(() => setQrUrl(null));
  }, [project?.invite_code]);

  const projectSurveys = useMemo(
    () => surveys.filter((s) => s.project_id === params.id),
    [surveys, params.id]
  );

  const projectTrashedSurveys = useMemo(
    () => trashedSurveys.filter((s) => s.project_id === params.id),
    [trashedSurveys, params.id]
  );

  const projectSubmissions = useMemo(
    () => submissions.filter((s) => s.project_id === params.id),
    [submissions, params.id]
  );

  const projectMembers = useMemo(
    () => members.filter((m) => m.project_id === params.id),
    [members, params.id]
  );

  const mapMarkers = useMemo<MapMarkerPoint[]>(() => {
    const out: MapMarkerPoint[] = [];
    for (const sub of projectSubmissions) {
      for (const q of sub.questions) {
        if (q.type === "gps") {
          const v = sub.answers[q.id] as GpsAnswer | undefined;
          if (v && typeof v.lat === "number") {
            out.push({
              id: `${sub.id}-${q.id}`,
              lat: v.lat,
              lon: v.lon,
              title: sub.survey_title,
              subtitle: `${sub.collector_name} · ${sub.review_status}`,
              status: sub.review_status === "flagged" || sub.review_status === "needs_review" ? "pending" : "collected",
              href: `/submissions?selected=${sub.id}`,
            });
          }
        }
      }
    }
    return out;
  }, [projectSubmissions]);

  if (!project) {
    return (
      <AppShell breadcrumb="Project">
        <div className="fieldly-card p-10 text-center">
          <h1 className="text-xl font-bold">Project not found or access denied</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            This project may have been moved to Trash, permanently deleted, or your access was revoked.
          </p>
          <Link href="/projects" className="fieldly-pill-btn mt-5 px-5 py-2.5 text-sm">
            Back to Projects
          </Link>
        </div>
      </AppShell>
    );
  }

  const isAdmin = canManageProject(project.role);
  const canEdit = canEditSurveys(project.role);
  const mayCollect = canCollect(project.role);
  const mayDelete = canDeletePermanently(project.role);
  const pct = calculateProjectProgress(project);
  const hasTraffic = projectSurveys.some((s) => s.status === "published" && isTrafficSurvey(s.published_questions));

  const copyText = async (label: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleAddSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newSurveyTitle.trim() || newSurveyTemplate;
    setAddingSurvey(true);
    const res = await createSurvey(project.id, title, newSurveyTemplate);
    setAddingSurvey(false);
    if (res.survey) {
      setNewSurveyTitle("");
      router.push(`/surveys/${res.survey.id}`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsedBounds: [number, number, number, number] | null = null;
    if (editBounds.trim()) {
      const nums = editBounds.split(",").map((n) => Number(n.trim()));
      if (
        nums.length !== 4 ||
        nums.some((n) => !Number.isFinite(n)) ||
        nums[2] - nums[0] <= 0 ||
        nums[2] - nums[0] > 0.15 ||
        nums[3] - nums[1] <= 0 ||
        nums[3] - nums[1] > 0.15
      ) {
        setToast("Bounds must be south, west, north, east within 0.15° per axis.");
        return;
      }
      parsedBounds = nums as [number, number, number, number];
    }
    setSavingSettings(true);
    const res = await updateProject(project.id, {
      title: editTitle.trim() || project.title,
      description: editDesc.trim(),
      status: editStatus,
      target_submissions: Math.max(1, editTarget),
      hide_interview_locations: editHideInterview,
      offline_bounds: parsedBounds,
    });
    setSavingSettings(false);
    setToast(res.error ?? "Project settings saved.");
  };

  const TABS: { id: TabId; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "surveys", label: `Surveys (${projectSurveys.length})` },
    { id: "map", label: "Map" },
    { id: "data", label: `Data (${projectSubmissions.length})` },
    { id: "team", label: `Team (${projectMembers.length})` },
    ...(isAdmin ? [{ id: "settings" as TabId, label: "Settings" }] : []),
  ];

  return (
    <AppShell breadcrumb={project.title}>
      <div className="mb-4">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All projects
        </Link>
      </div>

      {/* Project Header Bar (matching Homepage Preview & Desktop Style) */}
      <div className="fieldly-card p-6 mb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold">{project.title}</h1>
              <StatusBadge status={project.status} />
              <span className="rounded-full bg-[var(--bg-soft-blue)] px-3 py-1 text-xs font-semibold capitalize">
                Role: {project.role}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-2xl">
              {project.description || "Field GIS project workspace."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex -space-x-2 mr-1">
              {projectMembers.slice(0, 4).map((m) => (
                <UserAvatar key={m.user_id} name={m.display_name} size={32} />
              ))}
            </div>
            {hasTraffic && (
              <Link
                href={`/traffic-sessions?project=${project.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
              >
                <Timer className="h-3.5 w-3.5" />
                Traffic sessions
              </Link>
            )}
            <button
              type="button"
              onClick={() => setTab("team")}
              className="fieldly-pill-btn px-5 py-2 text-xs"
            >
              Share project
            </button>
          </div>
        </div>

        {/* Project Tabs */}
        <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center gap-2 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                tab === t.id
                  ? "bg-[var(--bg-soft-blue)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="mb-5 rounded-2xl bg-[var(--bg-soft-blue)] px-4 py-3 text-sm font-medium flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs font-bold">
            Close
          </button>
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 fieldly-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold">Spatial coverage</h2>
              <Link href="/map" className="text-xs font-semibold text-[var(--accent-blue)] hover:underline">
                Open full GIS map →
              </Link>
            </div>
            <SurveyMap markers={mapMarkers} height={320} showLegend />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="fieldly-card p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Collection progress</span>
                <span className="font-bold">{pct}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-[var(--bg-soft-blue)] overflow-hidden">
                <div className="h-full rounded-full bg-[var(--text-primary)]" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-xs text-[var(--text-secondary)]">
                {projectSubmissions.length} of {project.target_submissions} target responses ·{" "}
                {projectSubmissions.filter((s) => s.review_status === "verified").length} verified
              </p>
              {project.hide_interview_locations && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[var(--bg-surface-muted)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                  <Shield className="h-4 w-4 text-[var(--accent-blue)] shrink-0" />
                  Interview GPS locations are automatically masked on maps & exports.
                </div>
              )}
            </div>

            <div className="fieldly-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold">Surveys in this project</h2>
                <button
                  type="button"
                  onClick={() => setTab("surveys")}
                  className="text-xs font-semibold text-[var(--accent-blue)]"
                >
                  Manage →
                </button>
              </div>
              <div className="space-y-2.5">
                {projectSurveys.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{s.title}</p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {s.published_version_number ? `v${s.published_version_number}` : "Draft"} · {s.submissions_count} responses
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={s.status} />
                      {s.status === "published" && mayCollect && (
                        <Link
                          href={`/collect/${s.id}`}
                          className="rounded-full bg-[var(--accent-pill)] text-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Play className="h-3 w-3" />
                          Collect
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
                {projectSurveys.length === 0 && (
                  <p className="text-sm text-[var(--text-secondary)]">No surveys yet. Create one under the Surveys tab.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SURVEYS */}
      {tab === "surveys" && (
        <div className="space-y-5">
          {canEdit && (
            <form onSubmit={handleAddSurvey} className="fieldly-card p-5 flex flex-col md:flex-row gap-3 items-stretch md:items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  New survey name
                </label>
                <input
                  type="text"
                  value={newSurveyTitle}
                  onChange={(e) => setNewSurveyTitle(e.target.value)}
                  placeholder="e.g. Peak Hour Intercept Survey"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
              <div className="md:w-64">
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Starter template
                </label>
                <select
                  value={newSurveyTemplate}
                  onChange={(e) => setNewSurveyTemplate(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm"
                >
                  {SURVEY_TEMPLATES.map((tpl) => (
                    <option key={tpl} value={tpl}>
                      {tpl}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" disabled={addingSurvey} className="fieldly-pill-btn px-5 py-2.5 text-sm">
                <Plus className="h-4 w-4" />
                {addingSurvey ? "Creating…" : "Add survey"}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projectSurveys.map((s) => (
              <div key={s.id} className="fieldly-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                        <Layers className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-base font-bold">{s.title}</h3>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {s.draft_questions.length} questions ·{" "}
                          {s.published_version_number ? `Published v${s.published_version_number}` : "Unpublished draft"}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="mt-3 text-xs text-[var(--text-secondary)]">
                    {s.description || "Configurable location-aware survey form."}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {s.submissions_count} submissions
                  </span>
                  <div className="flex items-center gap-2">
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await duplicateSurvey(s.id);
                            setToast(`Duplicated "${s.title}".`);
                          }}
                          className="rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                        >
                          Duplicate
                        </button>
                        <Link
                          href={`/surveys/${s.id}`}
                          className="rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                        >
                          Edit builder
                        </Link>
                      </>
                    )}
                    {s.status === "published" && mayCollect && (
                      <Link
                        href={`/collect/${s.id}`}
                        className="fieldly-pill-btn px-4 py-1.5 text-xs"
                      >
                        Collect
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: MAP */}
      {tab === "map" && (
        <div className="fieldly-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Project GIS map</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Showing {mapMarkers.length} authorized geotagged points. Online basemaps require connectivity; GPS capture works offline.
              </p>
            </div>
            <Link
              href={`/map?project=${project.id}&mode=team`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
            >
              <MapIcon className="h-3.5 w-3.5" />
              Open Live Team Map
            </Link>
          </div>
          <SurveyMap markers={mapMarkers} height={460} showLegend showBasemapSwitcher showLocate />
        </div>
      )}

      {/* TAB: DATA & EXPORTS */}
      {tab === "data" && (
        <div className="fieldly-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">Project submissions ({projectSubmissions.length})</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Exports fetch authorized records, protect against CSV formula injection, and strip private interview audio clips.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    `${project.title.toLowerCase().replace(/\s+/g, "-")}-results.csv`,
                    exportSubmissionsToCsv(projectSubmissions),
                    "text/csv;charset=utf-8"
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    `${project.title.toLowerCase().replace(/\s+/g, "-")}-results.geojson`,
                    JSON.stringify(exportSubmissionsToGeoJson(projectSubmissions), null, 2),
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

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                  <th className="pb-2.5 pr-4">Survey</th>
                  <th className="pb-2.5 pr-4">Version</th>
                  <th className="pb-2.5 pr-4">Collector</th>
                  <th className="pb-2.5 pr-4">Status</th>
                  <th className="pb-2.5 pr-4">Captured</th>
                  <th className="pb-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {projectSubmissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-[var(--bg-surface-muted)]">
                    <td className="py-3 pr-4 font-semibold">{sub.survey_title}</td>
                    <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">v{sub.version_number}</td>
                    <td className="py-3 pr-4">{sub.collector_name}</td>
                    <td className="py-3 pr-4"><StatusBadge status={sub.review_status} /></td>
                    <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">{formatRelativeTime(sub.captured_at)}</td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/submissions?selected=${sub.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-blue)] hover:underline"
                      >
                        Inspect <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: TEAM & INVITE QR */}
      {tab === "team" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 fieldly-card p-6">
            <h2 className="text-base font-bold">Collector invitation</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Collectors scan this QR code or enter the 32-character code to join online and cache published surveys for offline fieldwork.
            </p>
            {project.invite_code ? (
              <div className="mt-4 flex flex-col items-center">
                {qrUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrUrl}
                    alt="Project invitation QR code"
                    className="h-48 w-48 rounded-2xl border border-[var(--border-subtle)] bg-white p-2"
                  />
                )}
                <code className="mt-3 block w-full rounded-2xl bg-[var(--bg-surface-muted)] p-3 text-center text-xs font-mono break-all select-all">
                  {project.invite_code}
                </code>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyText("code", project.invite_code!)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                  >
                    {copied === "code" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy code
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        "link",
                        `${window.location.origin}/join?code=${project.invite_code}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                  >
                    {copied === "link" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Link2 className="h-3.5 w-3.5" />}
                    Copy link
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        await rotateInviteCode(project.id);
                        setToast("Invitation code rotated. Previous QR codes are now invalid.");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Rotate code
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[var(--text-secondary)]">
                Publish a survey to activate a project invitation code.
              </p>
            )}
          </div>

          <div className="lg:col-span-7 fieldly-card p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Users className="h-4 w-4" />
                Project team ({projectMembers.length})
              </h2>
            </div>

            {isAdmin && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!inviteName.trim()) return;
                  const res = await addTeamMember(project.id, inviteName, inviteEmail, inviteRole);
                  if (res.error) setToast(res.error);
                  else {
                    setInviteName("");
                    setInviteEmail("");
                    setToast("Team member added.");
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-2xl bg-[var(--bg-surface-muted)] p-3"
              >
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Member name"
                  className="sm:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="sm:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as ProjectRole)}
                  className="sm:col-span-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-2 text-xs"
                >
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="collector">Collector</option>
                  <option value="viewer">Viewer</option>
                </select>
                <button type="submit" className="sm:col-span-2 fieldly-pill-btn py-2 text-xs">
                  Add
                </button>
              </form>
            )}

            <div className="divide-y divide-[var(--border-subtle)]">
              {projectMembers.map((m) => (
                <div key={m.user_id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={m.display_name} size={36} />
                    <div>
                      <p className="text-sm font-bold">
                        {m.display_name}
                        {m.revoked && (
                          <span className="ml-2 text-xs font-semibold text-red-600">Revoked</span>
                        )}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {m.submissions_count} submissions · joined {formatRelativeTime(m.joined_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isAdmin && m.role !== "owner" ? (
                      <>
                        <select
                          aria-label={`Role for ${m.display_name}`}
                          value={m.role}
                          onChange={(e) => void updateMemberRole(project.id, m.user_id, e.target.value as ProjectRole)}
                          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold"
                        >
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="collector">Collector</option>
                          <option value="viewer">Viewer</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void revokeMember(project.id, m.user_id, !m.revoked)}
                          className="rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          {m.revoked ? "Restore" : "Revoke"}
                        </button>
                      </>
                    ) : (
                      <span className="rounded-full bg-[var(--bg-soft-blue)] px-3 py-1 text-xs font-semibold capitalize">
                        {m.role}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: PROJECT SETTINGS & DANGER ZONE */}
      {tab === "settings" && isAdmin && (
        <div className="space-y-6 max-w-3xl">
          <form onSubmit={handleSaveSettings} className="fieldly-card p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              <h2 className="text-lg font-bold">Project settings</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Project title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Project status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ProjectStatus)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm"
                >
                  <option value="planning">Planning</option>
                  <option value="collecting">Collecting</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Submission target (progress %)
                </label>
                <input
                  type="number"
                  min={1}
                  value={editTarget}
                  onChange={(e) => setEditTarget(Number(e.target.value) || 1)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <label className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] p-4 cursor-pointer">
              <div>
                <p className="text-sm font-bold">Hide interview locations on maps and exports</p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Server-enforced privacy rule. Removes structured GPS coordinates and accuracy from interview survey responses across all versions.
                </p>
              </div>
              <input
                type="checkbox"
                checked={editHideInterview}
                onChange={(e) => setEditHideInterview(e.target.checked)}
                className="h-5 w-5 accent-[#111318] mt-0.5"
              />
            </label>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Study area bounds (optional: south, west, north, east — max 0.15° per axis)
              </label>
              <input
                type="text"
                value={editBounds}
                onChange={(e) => setEditBounds(e.target.value)}
                placeholder="6.89, 79.84, 6.95, 79.90"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm font-mono"
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={savingSettings} className="fieldly-pill-btn px-6 py-2.5 text-sm">
                {savingSettings ? "Saving…" : "Save project settings"}
              </button>
            </div>
          </form>

          {/* Survey Trash */}
          <section className="fieldly-card p-6">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Trash2 className="h-4 w-4" />
              Survey Trash ({projectTrashedSurveys.length})
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Restore trashed surveys to reactivate their published versions, submissions, and offline sync.
            </p>
            {projectTrashedSurveys.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--text-secondary)]">No surveys in Trash.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {projectTrashedSurveys.map((ts) => (
                  <div
                    key={ts.id}
                    className="flex items-center justify-between rounded-2xl bg-[var(--bg-surface-muted)] px-4 py-3"
                  >
                    <span className="text-sm font-semibold">{ts.title}</span>
                    <button
                      type="button"
                      onClick={() => void trashSurvey(ts.id, true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-pill)] text-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Danger Zone: Delete Project */}
          <DangerZoneSection
            kind="project"
            projectId={project.id}
            itemName={project.title}
            canDelete={mayDelete}
            onMoveToTrash={async () => {
              await trashProject(project.id, false);
              router.push("/projects");
            }}
            onDeleted={() => router.push("/projects")}
          />
        </div>
      )}
    </AppShell>
  );
}
