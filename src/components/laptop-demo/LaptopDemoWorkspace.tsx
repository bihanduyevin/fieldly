"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  Car,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileSpreadsheet,
  Folder,
  Gauge,
  LayoutGrid,
  Layers,
  Map as MapIcon,
  MapPin,
  Maximize2,
  MessageSquare,
  Minimize2,
  Monitor,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  Users,
  X,
} from "lucide-react";
import { FieldlyLogo } from "@/components/FieldlyLogo";
import { StatusBadge, UserAvatar } from "@/components/StatusBadge";
import { MapMarkerPoint, SurveyMap } from "@/components/SurveyMap";
import { useFieldly } from "@/context/FieldlyContext";
import {
  GpsAnswer,
  ProjectRole,
  ProjectStatus,
  QuestionType,
  SubmissionRecord,
  SubmissionReviewStatus,
  SurveyQuestion,
  formatRelativeTime,
} from "@/lib/domain";
import {
  exportSubmissionsToCsv,
  exportSubmissionsToGeoJson,
  triggerFileDownload,
} from "@/lib/exports";
import {
  ShowcaseProject,
  ShowcaseState,
  nextReviewStatus,
} from "./demo-data";

export type DemoSection =
  | "overview"
  | "projects"
  | "surveys"
  | "maps"
  | "interviews"
  | "traffic"
  | "reports"
  | "team"
  | "resources"
  | "settings";

type ProjectSubTab = "overview" | "survey" | "map" | "data" | "team";

const SIDEBAR_ITEMS: { id: DemoSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "projects", label: "Projects", icon: Folder },
  { id: "surveys", label: "Surveys", icon: Layers },
  { id: "maps", label: "Maps", icon: MapIcon },
  { id: "interviews", label: "Interviews", icon: MessageSquare },
  { id: "traffic", label: "Traffic counts", icon: Gauge },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "team", label: "Team", icon: Users },
  { id: "resources", label: "Resources", icon: BookOpen },
  { id: "settings", label: "Settings", icon: Settings },
];

const EDITABLE_QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "short", label: "Short text" },
  { value: "long", label: "Long text" },
  { value: "number", label: "Number" },
  { value: "single", label: "Single choice" },
  { value: "multi", label: "Multiple choice" },
  { value: "yesno", label: "Yes / No" },
  { value: "date", label: "Date" },
  { value: "gps", label: "Location pin" },
];

const TRAFFIC_CATEGORIES = ["Cars", "Motorcycles", "Three-wheelers", "Buses"] as const;

interface LaptopDemoWorkspaceProps {
  state: ShowcaseState;
  setState: React.Dispatch<React.SetStateAction<ShowcaseState>>;
  activeSection: DemoSection;
  setActiveSection: (s: DemoSection) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
  selectedSurveyId: string;
  setSelectedSurveyId: (id: string) => void;
  surveyMode: "builder" | "preview";
  setSurveyMode: (m: "builder" | "preview") => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  expandButtonRef?: React.RefObject<HTMLButtonElement | null>;
  onReset: () => void;
  resetting: boolean;
  onUserInteract: () => void;
}

export function LaptopDemoWorkspace({
  state,
  setState,
  activeSection,
  setActiveSection,
  selectedProjectId,
  setSelectedProjectId,
  selectedSurveyId,
  setSelectedSurveyId,
  surveyMode,
  setSurveyMode,
  isExpanded,
  onToggleExpand,
  expandButtonRef,
  onReset,
  resetting,
  onUserInteract,
}: LaptopDemoWorkspaceProps) {
  const { appearance, setAppearance } = useFieldly();

  // Projects view state
  const [projectSearch, setProjectSearch] = useState("");
  const [projectStatusFilter, setProjectStatusFilter] = useState<ProjectStatus | "all">("all");
  const [projectSubTab, setProjectSubTab] = useState<ProjectSubTab>("overview");
  const [newProjOpen, setNewProjOpen] = useState(false);
  const [newProjTitle, setNewProjTitle] = useState("");
  const [newProjDesc, setNewProjDesc] = useState("");
  const [newProjTarget, setNewProjTarget] = useState(60);

  // Survey builder & live preview form state
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, unknown>>({});
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);

  // Map view filters & selection
  const [mapSurveyFilter, setMapSurveyFilter] = useState<string>("all");
  const [mapStatusFilter, setMapStatusFilter] = useState<SubmissionReviewStatus | "all">("all");
  const [mapSelectedSubId, setMapSelectedSubId] = useState<string | null>(null);

  // Reports / Data filters & detail
  const [dataSearch, setDataSearch] = useState("");
  const [dataProjectFilter, setDataProjectFilter] = useState<string>("all");
  const [dataStatusFilter, setDataStatusFilter] = useState<SubmissionReviewStatus | "all">("all");
  const [dataSort, setDataSort] = useState<"newest" | "oldest" | "survey">("newest");
  const [detailSubId, setDetailSubId] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Traffic counter demo state
  const [trafficRunning, setTrafficRunning] = useState(false);
  const [trafficSeconds, setTrafficSeconds] = useState(0);
  const [trafficDirections, setTrafficDirections] = useState<string[]>(["Into town centre", "Out of town"]);
  const [activeDirection, setActiveDirection] = useState("Into town centre");
  const [newDirText, setNewDirText] = useState("");
  const [trafficCounts, setTrafficCounts] = useState<Record<string, Record<string, number>>>({
    "Into town centre": { Cars: 4, Motorcycles: 2, "Three-wheelers": 3, Buses: 1 },
    "Out of town": { Cars: 2, Motorcycles: 1, "Three-wheelers": 1, Buses: 0 },
  });
  const [trafficHistory, setTrafficHistory] = useState<Array<{ dir: string; cat: string }>>([]);
  const [trafficSavedMsg, setTrafficSavedMsg] = useState<string | null>(null);

  // Team demo invite state
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<ProjectRole>("collector");
  const [teamNotice, setTeamNotice] = useState<string | null>(null);

  // Live traffic timer
  useEffect(() => {
    if (!trafficRunning) return;
    const t = window.setInterval(() => setTrafficSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [trafficRunning]);

  const activeSurvey = useMemo(
    () => state.surveys.find((s) => s.id === selectedSurveyId) ?? state.surveys[0],
    [state.surveys, selectedSurveyId]
  );

  const selectedProject = useMemo(
    () => (selectedProjectId ? state.projects.find((p) => p.id === selectedProjectId) ?? null : null),
    [state.projects, selectedProjectId]
  );

  // Filtered projects
  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    return state.projects.filter((p) => {
      if (projectStatusFilter !== "all" && p.status !== projectStatusFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.projects, projectSearch, projectStatusFilter]);

  // Helper: extract first GPS point from submission
  const getSubmissionGps = (sub: SubmissionRecord): GpsAnswer | null => {
    if (sub.location_hidden) return null;
    for (const q of sub.questions) {
      if (q.type === "gps") {
        const v = sub.answers[q.id] as GpsAnswer | undefined;
        if (v && typeof v.lat === "number" && typeof v.lon === "number") return v;
      }
    }
    return null;
  };

  // Map markers (filtered)
  const mapFilteredSubs = useMemo(() => {
    return state.submissions.filter((sub) => {
      if (!getSubmissionGps(sub)) return false;
      if (mapSurveyFilter !== "all" && sub.survey_id !== mapSurveyFilter) return false;
      if (mapStatusFilter !== "all" && sub.review_status !== mapStatusFilter) return false;
      return true;
    });
  }, [state.submissions, mapSurveyFilter, mapStatusFilter]);

  const mapMarkers = useMemo<MapMarkerPoint[]>(() => {
    return mapFilteredSubs.map((sub) => {
      const gps = getSubmissionGps(sub)!;
      return {
        id: sub.id,
        lat: gps.lat,
        lon: gps.lon,
        title: sub.survey_title,
        subtitle: `${sub.collector_name} · ${sub.review_status}`,
        status: sub.review_status === "verified" || sub.review_status === "submitted" ? "collected" : "pending",
      };
    });
  }, [mapFilteredSubs]);

  const mapSelectedSubmission = useMemo(
    () => state.submissions.find((s) => s.id === mapSelectedSubId) ?? null,
    [state.submissions, mapSelectedSubId]
  );

  // Reports / Data filtered & sorted submissions
  const filteredSubmissions = useMemo(() => {
    const q = dataSearch.trim().toLowerCase();
    const list = state.submissions.filter((sub) => {
      if (dataProjectFilter !== "all" && sub.project_id !== dataProjectFilter) return false;
      if (dataStatusFilter !== "all" && sub.review_status !== dataStatusFilter) return false;
      if (q) {
        const hay = `${sub.survey_title} ${sub.project_title ?? ""} ${sub.collector_name} ${JSON.stringify(sub.answers)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (dataSort === "oldest") return a.captured_at.localeCompare(b.captured_at);
      if (dataSort === "survey") return a.survey_title.localeCompare(b.survey_title);
      return b.captured_at.localeCompare(a.captured_at);
    });
  }, [state.submissions, dataSearch, dataProjectFilter, dataStatusFilter, dataSort]);

  const detailSubmission = useMemo(
    () => state.submissions.find((s) => s.id === detailSubId) ?? null,
    [state.submissions, detailSubId]
  );

  // Project submission count helper
  const projectSubCount = (pid: string) =>
    state.submissions.filter((s) => s.project_id === pid).length;

  // Actions
  const handleCreateDemoProject = (e: React.FormEvent) => {
    e.preventDefault();
    onUserInteract();
    const title = newProjTitle.trim();
    if (!title) return;
    const id = `demo-proj-${Date.now()}`;
    const created: ShowcaseProject = {
      id,
      title,
      description: newProjDesc.trim() || "Temporary sample project created inside the interactive demo.",
      category: "general",
      status: "planning",
      target_submissions: Math.max(5, newProjTarget),
      hide_interview_locations: true,
      updated_at: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      projects: [created, ...prev.projects],
    }));
    setNewProjTitle("");
    setNewProjDesc("");
    setNewProjOpen(false);
    setSelectedProjectId(id);
    setProjectSubTab("overview");
  };

  const updateActiveSurveyQuestions = (updater: (qs: SurveyQuestion[]) => SurveyQuestion[]) => {
    if (!activeSurvey) return;
    onUserInteract();
    setState((prev) => ({
      ...prev,
      surveys: prev.surveys.map((s) =>
        s.id === activeSurvey.id
          ? { ...s, questions: updater(s.questions), updated_at: new Date().toISOString() }
          : s
      ),
    }));
  };

  const handleAddQuestion = () => {
    updateActiveSurveyQuestions((qs) => [
      ...qs,
      {
        id: `dq-${Date.now()}`,
        type: "short",
        label: `New field question ${qs.length + 1}`,
        required: false,
      },
    ]);
  };

  const handleMoveQuestion = (index: number, delta: -1 | 1) => {
    updateActiveSurveyQuestions((qs) => {
      const target = index + delta;
      if (target < 0 || target >= qs.length) return qs;
      const copy = [...qs];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleSubmitPreviewResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSurvey) return;
    onUserInteract();

    // Check required fields
    for (const q of activeSurvey.questions) {
      if (!q.required) continue;
      const val = previewAnswers[q.id];
      const missing =
        val === undefined ||
        val === null ||
        val === "" ||
        (Array.isArray(val) && val.length === 0);
      if (missing) {
        setPreviewNotice(`Please answer required question: "${q.label}"`);
        return;
      }
    }

    const proj = state.projects.find((p) => p.id === activeSurvey.project_id);
    const answersCopy: Record<string, unknown> = { ...previewAnswers };
    // Ensure a sample GPS coordinate is present if survey has a GPS question
    for (const q of activeSurvey.questions) {
      if (q.type === "gps" && !answersCopy[q.id]) {
        answersCopy[q.id] = {
          lat: Number((6.915 + Math.random() * 0.02).toFixed(5)),
          lon: Number((79.852 + Math.random() * 0.02).toFixed(5)),
          accuracy_m: 7,
          method: "manual_pin",
        };
      }
    }

    const isInterview = activeSurvey.questions[0]?.type === "consent";
    const hideLoc = Boolean(proj?.hide_interview_locations && isInterview);
    const newSub: SubmissionRecord = {
      id: `demo-sub-${Date.now()}`,
      project_id: activeSurvey.project_id,
      project_title: proj?.title ?? "Sample Project",
      survey_id: activeSurvey.id,
      survey_title: activeSurvey.title,
      version_id: `demo-ver-${activeSurvey.id}`,
      version_number: activeSurvey.version_number,
      collector_id: "demo-visitor",
      collector_name: "Demo Visitor",
      captured_at: new Date().toISOString(),
      review_status: "submitted",
      location_hidden: hideLoc,
      questions: activeSurvey.questions.map((q) => ({ ...q })),
      answers: answersCopy,
      clips: {},
      photos: {},
    };

    setState((prev) => ({
      ...prev,
      submissions: [newSub, ...prev.submissions],
    }));
    setPreviewAnswers({});
    setPreviewNotice("Sample response recorded! View it live on Maps or in Reports.");
  };

  const handleExportCsv = () => {
    onUserInteract();
    if (filteredSubmissions.length === 0) return;
    const csv = exportSubmissionsToCsv(filteredSubmissions);
    triggerFileDownload("fieldly-demo-sample-submissions.csv", csv, "text/csv;charset=utf-8");
    setExportNotice(`Exported ${filteredSubmissions.length} sample record(s) as CSV.`);
  };

  const handleExportGeoJson = () => {
    onUserInteract();
    if (filteredSubmissions.length === 0) return;
    const geojson = exportSubmissionsToGeoJson(filteredSubmissions);
    triggerFileDownload(
      "fieldly-demo-sample-submissions.geojson",
      JSON.stringify(geojson, null, 2),
      "application/geo+json;charset=utf-8"
    );
    setExportNotice(`Exported ${filteredSubmissions.length} sample record(s) as GeoJSON.`);
  };

  const handleCycleStatus = (subId: string) => {
    onUserInteract();
    setState((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === subId ? { ...s, review_status: nextReviewStatus(s.review_status) } : s
      ),
    }));
  };

  const handleTapTraffic = (cat: string) => {
    onUserInteract();
    if (!trafficRunning) setTrafficRunning(true);
    setTrafficSavedMsg(null);
    setTrafficCounts((prev) => {
      const dirCounts = prev[activeDirection] ?? {};
      return {
        ...prev,
        [activeDirection]: {
          ...dirCounts,
          [cat]: (dirCounts[cat] ?? 0) + 1,
        },
      };
    });
    setTrafficHistory((prev) => [...prev, { dir: activeDirection, cat }]);
  };

  const handleUndoTraffic = () => {
    onUserInteract();
    if (trafficHistory.length === 0) return;
    const last = trafficHistory[trafficHistory.length - 1];
    setTrafficHistory((prev) => prev.slice(0, -1));
    setTrafficCounts((prev) => {
      const dirCounts = prev[last.dir] ?? {};
      return {
        ...prev,
        [last.dir]: {
          ...dirCounts,
          [last.cat]: Math.max(0, (dirCounts[last.cat] ?? 0) - 1),
        },
      };
    });
  };

  const handleSaveTrafficDemo = () => {
    onUserInteract();
    setTrafficRunning(false);
    const total = Object.values(trafficCounts).reduce(
      (sum, dirMap) => sum + Object.values(dirMap).reduce((a, b) => a + b, 0),
      0
    );
    const nowIso = new Date().toISOString();
    const tq: SurveyQuestion[] = [
      { id: "tc-q1", type: "traffic", label: "Directional traffic tally", required: true },
      { id: "tc-q2", type: "gps", label: "Site coordinates", required: true },
    ];
    const newSub: SubmissionRecord = {
      id: `demo-sub-traffic-${Date.now()}`,
      project_id: "demo-proj-traffic",
      project_title: "Arterial Corridor Traffic Audit",
      survey_id: "demo-surv-traffic",
      survey_title: "Junction Mobility & Queue Check",
      version_id: "demo-ver-traffic-1",
      version_number: 1,
      collector_id: "demo-visitor",
      collector_name: "Demo Visitor",
      captured_at: nowIso,
      review_status: "submitted",
      questions: tq,
      answers: {
        "tc-q1": {
          started_at: new Date(Date.now() - Math.max(1000, trafficSeconds * 1000)).toISOString(),
          ended_at: nowIso,
          active_ms: Math.max(1000, trafficSeconds * 1000),
          counts: trafficCounts,
        },
        "tc-q2": { lat: 6.9295, lon: 79.8588, accuracy_m: 8, method: "gps" },
      },
      clips: {},
      photos: {},
    };
    setState((prev) => ({ ...prev, submissions: [newSub, ...prev.submissions] }));
    setTrafficSavedMsg(`Saved sample count (${total} vehicles) to demo Reports & Maps.`);
  };

  const handleInviteDemoMember = (e: React.FormEvent) => {
    e.preventDefault();
    onUserInteract();
    const name = inviteName.trim();
    if (!name) return;
    setState((prev) => ({
      ...prev,
      members: [
        {
          id: `demo-mem-${Date.now()}`,
          project_id: prev.projects[0]?.id ?? "demo-proj-green",
          display_name: name,
          email: `${name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@sample-fieldly.example`,
          role: inviteRole,
          submissions_count: 0,
          status: "invited",
        },
        ...prev.members,
      ],
    }));
    setInviteName("");
    setTeamNotice(`Added "${name}" as a demo-only ${inviteRole} (no real email sent).`);
  };

  const formatTimer = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

  const totalTrafficVehicles = Object.values(trafficCounts).reduce(
    (sum, dirMap) => sum + Object.values(dirMap).reduce((a, b) => a + b, 0),
    0
  );

  const goSection = (sec: DemoSection) => {
    onUserInteract();
    setActiveSection(sec);
    if (sec !== "projects") setSelectedProjectId(null);
  };

  const interviewsList = useMemo(
    () => state.submissions.filter((s) => s.questions[0]?.type === "consent"),
    [state.submissions]
  );

  const geotaggedCount = useMemo(
    () => state.submissions.filter((s) => Boolean(getSubmissionGps(s))).length,
    [state.submissions]
  );

  return (
    <div
      className={`flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] ${
        isExpanded ? "h-full" : "h-[600px] lg:h-[630px] max-md:h-auto max-md:min-h-[560px]"
      }`}
      onClick={onUserInteract}
    >
      {/* Top Workspace Bar inside Laptop Screen */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-4 py-2.5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="md:hidden">
            <FieldlyLogo variant="mark" size="sm" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-soft-blue)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
            <Sparkles className="h-3 w-3 text-[var(--accent-blue)] shrink-0" />
            Interactive demo · Sample data
          </span>
          <span className="hidden xl:inline text-xs text-[var(--text-muted)] truncate">
            Changes stay local in this preview
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReset();
            }}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-soft-blue)] disabled:opacity-50 transition"
          >
            <RotateCcw className={`h-3 w-3 ${resetting ? "animate-spin" : ""}`} />
            {resetting ? "Resetting…" : "Reset demo"}
          </button>

          <button
            ref={expandButtonRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            aria-label={isExpanded ? "Close expanded demo" : "Expand interactive demo"}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-pill)] text-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-semibold hover:opacity-90 transition"
          >
            {isExpanded ? (
              <>
                <Minimize2 className="h-3 w-3" />
                Close
              </>
            ) : (
              <>
                <Maximize2 className="h-3 w-3" />
                Expand demo
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Compact Section Bar */}
      <div
        role="tablist"
        aria-label="Demo workspace sections"
        className="md:hidden flex items-center gap-1.5 overflow-x-auto px-3 py-2 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]"
      >
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => goSection(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                  : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Body: Desktop Sidebar + Main Interactive Pane */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Compact Desktop Sidebar */}
        <aside
          aria-label="Demo sidebar navigation"
          className="hidden md:flex md:w-48 lg:w-52 shrink-0 flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] p-3 overflow-y-auto"
        >
          <div className="px-2 pt-0.5 pb-3">
            <FieldlyLogo size="sm" />
          </div>

          <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Workspace
          </div>

          <nav className="space-y-0.5 flex-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goSection(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`w-full flex items-center gap-2.5 rounded-full px-3 py-2 text-xs font-semibold transition text-left ${
                    active
                      ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-soft-blue)]/60 hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.id === "reports" && (
                    <span
                      className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-current"
                          : "bg-[var(--bg-soft-blue)] text-[var(--text-primary)]"
                      }`}
                    >
                      {state.submissions.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Demo Persona Footer */}
          <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center gap-2 px-1.5">
            <UserAvatar name="Amelia Bennett" size={28} />
            <div className="min-w-0">
              <p className="text-[11px] font-bold truncate">Amelia Bennett</p>
              <p className="text-[10px] text-[var(--text-muted)] truncate">Sample Coordinator</p>
            </div>
          </div>
        </aside>

        {/* Main Scrollable Screen Content */}
        <div className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {resetting ? (
            <div className="h-full min-h-[280px] flex flex-col items-center justify-center gap-3 text-center">
              <div className="h-2 w-36 overflow-hidden rounded-full bg-[var(--bg-soft-blue)]">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--accent-pill)]" />
              </div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Restoring fresh sample workspace…
              </p>
            </div>
          ) : (
            <>
              {/* 1. OVERVIEW */}
              {activeSection === "overview" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold tracking-tight">
                        Workspace Overview
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Click any card below to explore live sample projects, forms, maps, and exports.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection("projects");
                        setNewProjOpen(true);
                      }}
                      className="fieldly-pill-btn px-3.5 py-1.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New demo project
                    </button>
                  </div>

                  {/* KPI Row */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      {
                        label: "Submissions",
                        value: state.submissions.length,
                        sub: "Sample records",
                        target: "reports" as DemoSection,
                      },
                      {
                        label: "Active surveys",
                        value: state.surveys.length,
                        sub: "Editable templates",
                        target: "surveys" as DemoSection,
                      },
                      {
                        label: "Projects",
                        value: state.projects.length,
                        sub: "Click to open",
                        target: "projects" as DemoSection,
                      },
                      {
                        label: "Mapped points",
                        value: geotaggedCount,
                        sub: "Interactive GIS",
                        target: "maps" as DemoSection,
                      },
                    ].map((kpi) => (
                      <button
                        key={kpi.label}
                        type="button"
                        onClick={() => goSection(kpi.target)}
                        className="fieldly-card p-3.5 text-left hover:border-[var(--accent-blue)] transition group"
                      >
                        <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                          {kpi.label}
                        </p>
                        <p className="mt-1 text-2xl font-bold tracking-tight">{kpi.value}</p>
                        <p className="mt-1 text-[10px] font-semibold text-[var(--accent-blue)] group-hover:underline">
                          {kpi.sub} →
                        </p>
                      </button>
                    ))}
                  </div>

                  {/* Active Projects + Quick Coverage Card */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                    <div className="lg:col-span-7 fieldly-card p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold">Active sample projects</h4>
                        <button
                          type="button"
                          onClick={() => goSection("projects")}
                          className="text-[11px] font-semibold text-[var(--accent-blue)] hover:underline"
                        >
                          View all →
                        </button>
                      </div>
                      <div className="space-y-2.5">
                        {state.projects.map((p) => {
                          const count = projectSubCount(p.id);
                          const pct = Math.min(100, Math.round((count / Math.max(1, p.target_submissions)) * 100));
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setSelectedProjectId(p.id);
                                setProjectSubTab("overview");
                                setActiveSection("projects");
                              }}
                              className="w-full text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 hover:border-[var(--accent-blue)] transition"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold truncate">{p.title}</span>
                                <StatusBadge status={p.status} />
                              </div>
                              <p className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-1">
                                {p.description}
                              </p>
                              <div className="mt-2 flex items-center gap-2">
                                <div className="h-1.5 flex-1 rounded-full bg-[var(--bg-soft-blue)] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[var(--accent-blue)]"
                                    style={{ width: `${Math.max(8, pct)}%` }}
                                  />
                                </div>
                                <span className="text-[10px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                                  {count} / {p.target_submissions} ({pct}%)
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-5 fieldly-card p-4 flex flex-col justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold">Quick field actions</h4>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          Jump straight into a hands-on workflow inside this laptop preview.
                        </p>
                        <div className="mt-3 space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSurveyMode("builder");
                              goSection("surveys");
                            }}
                            className="w-full flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2.5 text-xs font-semibold hover:border-[var(--accent-blue)] transition"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Layers className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                              Edit a survey &amp; submit response
                            </span>
                            <span>→</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => goSection("maps")}
                            className="w-full flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2.5 text-xs font-semibold hover:border-[var(--accent-blue)] transition"
                          >
                            <span className="inline-flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                              Inspect markers &amp; basemaps
                            </span>
                            <span>→</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => goSection("traffic")}
                            className="w-full flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2.5 text-xs font-semibold hover:border-[var(--accent-blue)] transition"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Gauge className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                              Try live traffic counter
                            </span>
                            <span>→</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => goSection("reports")}
                            className="w-full flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2.5 text-xs font-semibold hover:border-[var(--accent-blue)] transition"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Download className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                              Filter &amp; export CSV / GeoJSON
                            </span>
                            <span>→</span>
                          </button>
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--bg-soft-blue)] p-3 text-[11px] text-[var(--text-secondary)]">
                        Ready for your own fieldwork?{" "}
                        <Link href="/register" className="font-bold text-[var(--text-primary)] underline">
                          Start a real project
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. PROJECTS (List + 5-tab Project Detail + Create Demo Project) */}
              {activeSection === "projects" && (
                <div className="space-y-4">
                  {selectedProject ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <button
                            type="button"
                            onClick={() => setSelectedProjectId(null)}
                            className="text-[11px] font-semibold text-[var(--accent-blue)] hover:underline"
                          >
                            ← All sample projects
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-bold">{selectedProject.title}</h3>
                            <StatusBadge status={selectedProject.status} />
                          </div>
                        </div>
                      </div>

                      {/* Retained Project Tabs: Overview, Survey, Map, Data, Team */}
                      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] pb-2.5">
                        {(["overview", "survey", "map", "data", "team"] as ProjectSubTab[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setProjectSubTab(t)}
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                              projectSubTab === t
                                ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                                : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>

                      {projectSubTab === "overview" && (
                        <div className="fieldly-card p-4 space-y-3">
                          <p className="text-xs text-[var(--text-secondary)]">{selectedProject.description}</p>
                          <div className="grid grid-cols-3 gap-2.5 text-center">
                            <div className="rounded-xl bg-[var(--bg-surface-muted)] p-3">
                              <p className="text-[10px] text-[var(--text-secondary)]">Submissions</p>
                              <p className="text-lg font-bold">{projectSubCount(selectedProject.id)}</p>
                            </div>
                            <div className="rounded-xl bg-[var(--bg-surface-muted)] p-3">
                              <p className="text-[10px] text-[var(--text-secondary)]">Target</p>
                              <p className="text-lg font-bold">{selectedProject.target_submissions}</p>
                            </div>
                            <div className="rounded-xl bg-[var(--bg-surface-muted)] p-3">
                              <p className="text-[10px] text-[var(--text-secondary)]">Surveys</p>
                              <p className="text-lg font-bold">
                                {state.surveys.filter((s) => s.project_id === selectedProject.id).length}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {projectSubTab === "survey" && (
                        <div className="space-y-2.5">
                          {state.surveys.filter((s) => s.project_id === selectedProject.id).length === 0 ? (
                            <div className="fieldly-card p-5 text-center text-xs text-[var(--text-secondary)]">
                              No surveys in this sample project yet.{" "}
                              <button
                                type="button"
                                onClick={() => goSection("surveys")}
                                className="font-bold text-[var(--accent-blue)] underline"
                              >
                                Open Survey Builder
                              </button>
                            </div>
                          ) : (
                            state.surveys
                              .filter((s) => s.project_id === selectedProject.id)
                              .map((s) => (
                                <div key={s.id} className="fieldly-card p-3.5 flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <p className="text-xs font-bold">{s.title}</p>
                                    <p className="text-[11px] text-[var(--text-secondary)]">
                                      {s.questions.length} questions · v{s.version_number}
                                    </p>
                                  </div>
                                  <div className="flex gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedSurveyId(s.id);
                                        setSurveyMode("builder");
                                        setActiveSection("surveys");
                                      }}
                                      className="rounded-full border border-[var(--border-subtle)] px-3 py-1 text-[11px] font-semibold hover:bg-[var(--bg-soft-blue)]"
                                    >
                                      Edit questions
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedSurveyId(s.id);
                                        setSurveyMode("preview");
                                        setActiveSection("surveys");
                                      }}
                                      className="fieldly-pill-btn px-3 py-1 text-[11px]"
                                    >
                                      Test form
                                    </button>
                                  </div>
                                </div>
                              ))
                          )}
                        </div>
                      )}

                      {projectSubTab === "map" && (
                        <SurveyMap
                          height={300}
                          scrollZoom={isExpanded}
                          showBasemapSwitcher
                          showLegend
                          markers={state.submissions
                            .filter((sub) => sub.project_id === selectedProject.id && Boolean(getSubmissionGps(sub)))
                            .map((sub) => {
                              const g = getSubmissionGps(sub)!;
                              return {
                                id: sub.id,
                                lat: g.lat,
                                lon: g.lon,
                                title: sub.survey_title,
                                subtitle: `${sub.collector_name} · ${sub.review_status}`,
                                status: sub.review_status === "verified" ? "collected" : "pending",
                              };
                            })}
                        />
                      )}

                      {projectSubTab === "data" && (
                        <div className="fieldly-card p-3.5 space-y-2">
                          {state.submissions.filter((s) => s.project_id === selectedProject.id).length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)] py-3 text-center">
                              No sample submissions recorded for this project yet.
                            </p>
                          ) : (
                            state.submissions
                              .filter((s) => s.project_id === selectedProject.id)
                              .map((sub) => (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={() => {
                                    setDetailSubId(sub.id);
                                    setActiveSection("reports");
                                  }}
                                  className="w-full flex items-center justify-between rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2 text-xs hover:bg-[var(--bg-soft-blue)]/50 transition"
                                >
                                  <span className="font-semibold truncate">{sub.survey_title} · {sub.collector_name}</span>
                                  <StatusBadge status={sub.review_status} />
                                </button>
                              ))
                          )}
                        </div>
                      )}

                      {projectSubTab === "team" && (
                        <div className="fieldly-card p-3.5 space-y-2">
                          {state.members.map((m) => (
                            <div key={m.id} className="flex items-center justify-between text-xs py-1">
                              <span className="inline-flex items-center gap-2 font-semibold">
                                <UserAvatar name={m.display_name} size={24} />
                                {m.display_name}
                              </span>
                              <span className="rounded-full bg-[var(--bg-soft-blue)] px-2.5 py-0.5 text-[10px] font-bold capitalize">
                                {m.role}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-bold">Sample Projects</h3>
                          <p className="text-xs text-[var(--text-secondary)]">
                            Search, filter, open details, or add a temporary demo project.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNewProjOpen((v) => !v)}
                          className="fieldly-pill-btn px-3.5 py-1.5 text-xs"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {newProjOpen ? "Close form" : "New project"}
                        </button>
                      </div>

                      {newProjOpen && (
                        <form onSubmit={handleCreateDemoProject} className="fieldly-card p-4 space-y-3 border-[var(--accent-blue)]">
                          <p className="text-xs font-bold">Create temporary project (demo only)</p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              type="text"
                              required
                              maxLength={80}
                              value={newProjTitle}
                              onChange={(e) => setNewProjTitle(e.target.value)}
                              placeholder="Project title (e.g. Riverfront Walk Audit)"
                              className="sm:col-span-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs"
                            />
                            <input
                              type="number"
                              min={5}
                              max={5000}
                              value={newProjTarget}
                              onChange={(e) => setNewProjTarget(Number(e.target.value) || 50)}
                              aria-label="Target submissions"
                              placeholder="Target"
                              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs"
                            />
                          </div>
                          <input
                            type="text"
                            value={newProjDesc}
                            onChange={(e) => setNewProjDesc(e.target.value)}
                            placeholder="Short field objective (optional)"
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setNewProjOpen(false)}
                              className="rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                            <button type="submit" className="fieldly-pill-btn px-4 py-1 text-xs">
                              Create in demo
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 min-w-[180px]">
                          <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="search"
                            value={projectSearch}
                            onChange={(e) => setProjectSearch(e.target.value)}
                            placeholder="Search sample projects…"
                            aria-label="Search sample projects"
                            className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 py-1.5 text-xs"
                          />
                        </div>
                        {(["all", "collecting", "in_progress", "planning"] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setProjectStatusFilter(st)}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                              projectStatusFilter === st
                                ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                                : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                            }`}
                          >
                            {st === "all" ? "All" : st.replace("_", " ")}
                          </button>
                        ))}
                      </div>

                      {filteredProjects.length === 0 ? (
                        <div className="fieldly-card p-6 text-center space-y-2">
                          <p className="text-xs font-semibold">No sample projects match your filters.</p>
                          <button
                            type="button"
                            onClick={() => {
                              setProjectSearch("");
                              setProjectStatusFilter("all");
                            }}
                            className="text-xs font-bold text-[var(--accent-blue)] underline"
                          >
                            Clear filters
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {filteredProjects.map((p) => {
                            const count = projectSubCount(p.id);
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setSelectedProjectId(p.id);
                                  setProjectSubTab("overview");
                                }}
                                className="fieldly-card p-4 text-left hover:border-[var(--accent-blue)] transition space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold truncate">{p.title}</span>
                                  <StatusBadge status={p.status} />
                                </div>
                                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                                  {p.description}
                                </p>
                                <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] pt-1">
                                  <span>{count} / {p.target_submissions} responses</span>
                                  <span>Updated {formatRelativeTime(p.updated_at)}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* 3. SURVEYS (Builder + Live Preview & Submit) */}
              {activeSection === "surveys" && activeSurvey && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Choose sample survey"
                        value={activeSurvey.id}
                        onChange={(e) => {
                          setSelectedSurveyId(e.target.value);
                          setPreviewAnswers({});
                          setPreviewNotice(null);
                        }}
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold"
                      >
                        {state.surveys.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                      <StatusBadge status={activeSurvey.status} label={`v${activeSurvey.version_number} Active`} />
                    </div>

                    <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                      <button
                        type="button"
                        onClick={() => setSurveyMode("builder")}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          surveyMode === "builder"
                            ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        <ClipboardList className="h-3 w-3" />
                        Edit questions ({activeSurvey.questions.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSurveyMode("preview");
                          setPreviewNotice(null);
                        }}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          surveyMode === "preview"
                            ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        <Eye className="h-3 w-3" />
                        Preview &amp; submit
                      </button>
                    </div>
                  </div>

                  {surveyMode === "builder" ? (
                    <div className="space-y-2.5">
                      {activeSurvey.questions.map((q, idx) => (
                        <div key={q.id} className="fieldly-card p-3 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold text-[var(--text-muted)] w-5">
                              Q{idx + 1}
                            </span>
                            <input
                              type="text"
                              aria-label={`Question ${idx + 1} label`}
                              value={q.label}
                              onChange={(e) =>
                                updateActiveSurveyQuestions((qs) =>
                                  qs.map((item) =>
                                    item.id === q.id ? { ...item, label: e.target.value } : item
                                  )
                                )
                              }
                              className="flex-1 min-w-[160px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-1.5 text-xs font-semibold"
                            />
                            <select
                              aria-label={`Question ${idx + 1} type`}
                              value={q.type}
                              onChange={(e) => {
                                const nextType = e.target.value as QuestionType;
                                updateActiveSurveyQuestions((qs) =>
                                  qs.map((item) =>
                                    item.id === q.id
                                      ? {
                                          ...item,
                                          type: nextType,
                                          options:
                                            (nextType === "single" || nextType === "multi") &&
                                            (!item.options || item.options.length === 0)
                                              ? ["Option A", "Option B", "Option C"]
                                              : item.options,
                                        }
                                      : item
                                  )
                                );
                              }}
                              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-1.5 text-[11px]"
                            >
                              {EDITABLE_QUESTION_TYPES.map((t) => (
                                <option key={t.value} value={t.value}>
                                  {t.label}
                                </option>
                              ))}
                              {q.type === "consent" && <option value="consent">Interview consent</option>}
                            </select>

                            <label className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer">
                              <input
                                type="checkbox"
                                checked={q.required}
                                onChange={(e) =>
                                  updateActiveSurveyQuestions((qs) =>
                                    qs.map((item) =>
                                      item.id === q.id ? { ...item, required: e.target.checked } : item
                                    )
                                  )
                                }
                              />
                              Required
                            </label>

                            <div className="flex items-center gap-1 ml-auto">
                              <button
                                type="button"
                                aria-label="Move question up"
                                disabled={idx === 0}
                                onClick={() => handleMoveQuestion(idx, -1)}
                                className="rounded-lg border border-[var(--border-subtle)] p-1 hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                aria-label="Move question down"
                                disabled={idx === activeSurvey.questions.length - 1}
                                onClick={() => handleMoveQuestion(idx, 1)}
                                className="rounded-lg border border-[var(--border-subtle)] p-1 hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                aria-label="Delete question"
                                disabled={activeSurvey.questions.length <= 1}
                                onClick={() =>
                                  updateActiveSurveyQuestions((qs) => qs.filter((item) => item.id !== q.id))
                                }
                                className="rounded-lg border border-[var(--border-subtle)] p-1 text-red-500 hover:bg-red-500/10 disabled:opacity-35"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleAddQuestion}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add question
                        </button>
                        <button
                          type="button"
                          onClick={() => setSurveyMode("preview")}
                          className="fieldly-pill-btn px-4 py-1.5 text-xs"
                        >
                          Preview &amp; test submission →
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitPreviewResponse} className="fieldly-card p-4 space-y-3.5">
                      {previewNotice && (
                        <div
                          role="status"
                          className="rounded-xl bg-[var(--status-verified-bg)] text-[var(--status-verified-text)] px-3 py-2 text-xs font-semibold flex items-center gap-2"
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>{previewNotice}</span>
                        </div>
                      )}

                      {activeSurvey.questions.map((q) => (
                        <div key={q.id} className="space-y-1.5">
                          <label className="block text-xs font-bold">
                            {q.label}
                            {q.required && <span className="text-red-500 ml-1">*</span>}
                          </label>
                          {q.type === "single" && (
                            <div className="flex flex-wrap gap-1.5">
                              {(q.options ?? ["Option A", "Option B"]).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setPreviewAnswers((p) => ({ ...p, [q.id]: opt }))}
                                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                                    previewAnswers[q.id] === opt
                                      ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent"
                                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          )}
                          {q.type === "multi" && (
                            <div className="flex flex-wrap gap-1.5">
                              {(q.options ?? ["Item A", "Item B"]).map((opt) => {
                                const arr = Array.isArray(previewAnswers[q.id])
                                  ? (previewAnswers[q.id] as string[])
                                  : [];
                                const checked = arr.includes(opt);
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() =>
                                      setPreviewAnswers((p) => ({
                                        ...p,
                                        [q.id]: checked ? arr.filter((x) => x !== opt) : [...arr, opt],
                                      }))
                                    }
                                    className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                                      checked
                                        ? "bg-[var(--accent-blue)] text-white border-transparent"
                                        : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                          {(q.type === "yesno" || q.type === "consent") && (
                            <div className="flex gap-2">
                              {[
                                { label: q.type === "consent" ? "Consent granted" : "Yes", val: true },
                                { label: q.type === "consent" ? "Declined" : "No", val: false },
                              ].map((opt) => (
                                <button
                                  key={opt.label}
                                  type="button"
                                  onClick={() => setPreviewAnswers((p) => ({ ...p, [q.id]: opt.val }))}
                                  className={`rounded-full px-3.5 py-1 text-xs font-semibold border ${
                                    previewAnswers[q.id] === opt.val
                                      ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent"
                                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          )}
                          {q.type === "gps" && (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewAnswers((p) => ({
                                    ...p,
                                    [q.id]: {
                                      lat: Number((6.912 + Math.random() * 0.025).toFixed(5)),
                                      lon: Number((79.85 + Math.random() * 0.025).toFixed(5)),
                                      accuracy_m: 6,
                                      method: "gps",
                                    },
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-soft-blue)]"
                              >
                                <MapPin className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                                {previewAnswers[q.id] ? "Re-capture sample pin" : "Capture sample GPS pin"}
                              </button>
                              {Boolean(previewAnswers[q.id]) && (
                                <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                                  {(previewAnswers[q.id] as GpsAnswer).lat},{" "}
                                  {(previewAnswers[q.id] as GpsAnswer).lon}
                                </span>
                              )}
                            </div>
                          )}
                          {q.type === "number" && (
                            <input
                              type="number"
                              value={String(previewAnswers[q.id] ?? "")}
                              onChange={(e) =>
                                setPreviewAnswers((p) => ({
                                  ...p,
                                  [q.id]: e.target.value === "" ? "" : Number(e.target.value),
                                }))
                              }
                              className="w-40 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs"
                            />
                          )}
                          {q.type === "date" && (
                            <input
                              type="date"
                              value={String(previewAnswers[q.id] ?? "")}
                              onChange={(e) => setPreviewAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs"
                            />
                          )}
                          {(q.type === "short" || q.type === "long") && (
                            <input
                              type="text"
                              value={String(previewAnswers[q.id] ?? "")}
                              onChange={(e) => setPreviewAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                              placeholder="Type a sample answer…"
                              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs"
                            />
                          )}
                        </div>
                      ))}

                      <div className="flex justify-end pt-1">
                        <button type="submit" className="fieldly-pill-btn px-5 py-2 text-xs">
                          Submit sample response
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* 4. MAPS (Pan, Zoom, Basemaps, Filter by Survey/Status, Click Markers -> Submission) */}
              {activeSection === "maps" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Filter map by survey"
                        value={mapSurveyFilter}
                        onChange={(e) => setMapSurveyFilter(e.target.value)}
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold"
                      >
                        <option value="all">All surveys ({state.submissions.filter((s) => Boolean(getSubmissionGps(s))).length})</option>
                        {state.surveys.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Filter map by status"
                        value={mapStatusFilter}
                        onChange={(e) => setMapStatusFilter(e.target.value as SubmissionReviewStatus | "all")}
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold"
                      >
                        <option value="all">All statuses</option>
                        <option value="verified">Verified</option>
                        <option value="submitted">Submitted</option>
                        <option value="needs_review">Needs review</option>
                        <option value="flagged">Flagged</option>
                      </select>
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {isExpanded ? "Scroll or drag to navigate" : "Drag to pan · Use + / − to zoom"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                    <div className="lg:col-span-8">
                      <SurveyMap
                        height={isExpanded ? 460 : 370}
                        scrollZoom={isExpanded}
                        showBasemapSwitcher
                        showLegend
                        markers={mapMarkers}
                        onMarkerSelect={(pt) => setMapSelectedSubId(pt.id)}
                      />
                    </div>
                    <div className="lg:col-span-4 fieldly-card p-3.5 space-y-2.5 overflow-y-auto max-h-[370px] lg:max-h-[460px]">
                      {mapSelectedSubmission ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-blue)]">
                              Selected point
                            </span>
                            <button
                              type="button"
                              onClick={() => setMapSelectedSubId(null)}
                              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="text-xs font-bold">{mapSelectedSubmission.survey_title}</p>
                          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                            <span>{mapSelectedSubmission.collector_name}</span>
                            <StatusBadge status={mapSelectedSubmission.review_status} />
                          </div>
                          <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)] text-[11px]">
                            {mapSelectedSubmission.questions.map((q) => (
                              <div key={q.id}>
                                <p className="font-semibold text-[var(--text-secondary)]">{q.label}</p>
                                <p className="text-[var(--text-primary)]">
                                  {formatDemoAnswer(mapSelectedSubmission.answers[q.id])}
                                </p>
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setDetailSubId(mapSelectedSubmission.id);
                              setActiveSection("reports");
                            }}
                            className="w-full rounded-full bg-[var(--bg-soft-blue)] py-1.5 text-[11px] font-bold hover:opacity-90"
                          >
                            Open in Reports →
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="text-xs font-bold">
                            Visible markers ({mapFilteredSubs.length})
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            Click any pin on the map or pick a point below to inspect its submission.
                          </p>
                          {mapFilteredSubs.length === 0 ? (
                            <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                              No mapped records match these filters.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {mapFilteredSubs.map((sub) => (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={() => setMapSelectedSubId(sub.id)}
                                  className="w-full text-left rounded-xl bg-[var(--bg-surface-muted)] px-2.5 py-2 text-[11px] hover:bg-[var(--bg-soft-blue)]/60 transition"
                                >
                                  <p className="font-bold truncate">{sub.survey_title}</p>
                                  <p className="text-[var(--text-secondary)]">
                                    {sub.collector_name} · {sub.review_status}
                                  </p>
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 5. INTERVIEWS */}
              {activeSection === "interviews" && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold">Consent-Gated Interviews</h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Participant consent is required first, and interview locations can be automatically hidden for privacy.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSurveyId("demo-surv-interview");
                        setSurveyMode("preview");
                        setActiveSection("surveys");
                      }}
                      className="fieldly-pill-btn px-3.5 py-1.5 text-xs"
                    >
                      Try interview form →
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {interviewsList.map((iv) => (
                      <div key={iv.id} className="fieldly-card p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <UserAvatar name={iv.collector_name} size={28} />
                            <div>
                              <p className="text-xs font-bold">{iv.survey_title}</p>
                              <p className="text-[11px] text-[var(--text-secondary)]">
                                Conducted by {iv.collector_name} · {formatRelativeTime(iv.captured_at)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-verified-bg)] text-[var(--status-verified-text)] px-2.5 py-0.5 text-[10px] font-bold">
                              <ShieldCheck className="h-3 w-3" />
                              Location masked
                            </span>
                            <StatusBadge status={iv.review_status} />
                          </div>
                        </div>
                        <p className="text-xs text-[var(--text-primary)] bg-[var(--bg-surface-muted)] rounded-xl p-2.5">
                          “{formatDemoAnswer(iv.answers["iq-3"] ?? Object.values(iv.answers).at(-1))}”
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. TRAFFIC COUNTS (Faithful to Fieldly's live directional counter) */}
              {activeSection === "traffic" && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold">Traffic Count Session</h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Start the timer, choose a travel direction, and tap each category as vehicles pass.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveTrafficDemo}
                      className="fieldly-pill-btn px-4 py-1.5 text-xs"
                    >
                      Save sample tally ({totalTrafficVehicles})
                    </button>
                  </div>

                  {trafficSavedMsg && (
                    <div
                      role="status"
                      className="rounded-xl bg-[var(--status-verified-bg)] text-[var(--status-verified-text)] px-3 py-2 text-xs font-semibold flex items-center gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{trafficSavedMsg}</span>
                    </div>
                  )}

                  <div className="fieldly-card p-4 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-surface-muted)] p-3.5">
                      <div>
                        <p className="text-2xl font-bold font-mono">{formatTimer(trafficSeconds)}</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {trafficRunning ? "Counting active" : "Ready to count"} · {totalTrafficVehicles} total counted
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTrafficRunning((r) => !r)}
                        className="fieldly-pill-btn px-4 py-2 text-xs"
                      >
                        {trafficRunning ? (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Pause count
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" /> Start count
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Travel direction"
                        value={activeDirection}
                        onChange={(e) => setActiveDirection(e.target.value)}
                        className="flex-1 min-w-[160px] rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-1.5 text-xs font-semibold"
                      >
                        {trafficDirections.map((d) => (
                          <option key={d} value={d}>
                            Direction: {d}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newDirText}
                          onChange={(e) => setNewDirText(e.target.value)}
                          placeholder="Add direction…"
                          className="w-32 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const clean = newDirText.trim();
                            if (!clean || trafficDirections.includes(clean)) return;
                            setTrafficDirections((prev) => [...prev, clean]);
                            setActiveDirection(clean);
                            setNewDirText("");
                          }}
                          className="rounded-full border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                        >
                          + Direction
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleUndoTraffic}
                        disabled={trafficHistory.length === 0}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35"
                      >
                        <Undo2 className="h-3.5 w-3.5" /> Undo last
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {TRAFFIC_CATEGORIES.map((cat) => {
                        const count = trafficCounts[activeDirection]?.[cat] ?? 0;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleTapTraffic(cat)}
                            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5 text-left hover:border-[var(--accent-blue)] active:scale-[0.98] transition"
                          >
                            <div className="flex items-center justify-between">
                              <Car className="h-4 w-4 text-[var(--accent-blue)]" />
                              <span className="text-xl font-bold">{count}</span>
                            </div>
                            <p className="mt-2 text-xs font-bold">{cat}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 7. REPORTS / DATA (Search, Filter, Sort, Detail Drawer, CSV & GeoJSON Exports) */}
              {activeSection === "reports" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold">Reports &amp; Sample Data</h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Search, filter, inspect details, and download filtered fictional exports.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={filteredSubmissions.length === 0}
                        onClick={handleExportCsv}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-semibold hover:bg-[var(--bg-surface-muted)] disabled:opacity-40"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        Export CSV ({filteredSubmissions.length})
                      </button>
                      <button
                        type="button"
                        disabled={filteredSubmissions.length === 0}
                        onClick={handleExportGeoJson}
                        className="fieldly-pill-btn px-3 py-1.5 text-[11px]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export GeoJSON
                      </button>
                    </div>
                  </div>

                  {exportNotice && (
                    <div
                      role="status"
                      className="rounded-xl bg-[var(--status-verified-bg)] text-[var(--status-verified-text)] px-3 py-2 text-xs font-semibold flex items-center justify-between"
                    >
                      <span>{exportNotice}</span>
                      <button type="button" onClick={() => setExportNotice(null)} className="text-[11px] underline">
                        Dismiss
                      </button>
                    </div>
                  )}

                  {/* Filter toolbar */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[160px]">
                      <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={dataSearch}
                        onChange={(e) => setDataSearch(e.target.value)}
                        placeholder="Search responses…"
                        aria-label="Search sample responses"
                        className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 py-1.5 text-xs"
                      />
                    </div>
                    <select
                      aria-label="Filter by project"
                      value={dataProjectFilter}
                      onChange={(e) => setDataProjectFilter(e.target.value)}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
                    >
                      <option value="all">All projects</option>
                      {state.projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by review status"
                      value={dataStatusFilter}
                      onChange={(e) => setDataStatusFilter(e.target.value as SubmissionReviewStatus | "all")}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
                    >
                      <option value="all">All statuses</option>
                      <option value="verified">Verified</option>
                      <option value="submitted">Submitted</option>
                      <option value="needs_review">Needs review</option>
                      <option value="flagged">Flagged</option>
                    </select>
                    <select
                      aria-label="Sort submissions"
                      value={dataSort}
                      onChange={(e) => setDataSort(e.target.value as "newest" | "oldest" | "survey")}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
                    >
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="survey">Survey A–Z</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                    <div className={`${detailSubmission ? "lg:col-span-7" : "lg:col-span-12"} fieldly-card overflow-x-auto`}>
                      {filteredSubmissions.length === 0 ? (
                        <div className="p-6 text-center space-y-2">
                          <p className="text-xs font-semibold">No sample submissions match your filters.</p>
                          <button
                            type="button"
                            onClick={() => {
                              setDataSearch("");
                              setDataProjectFilter("all");
                              setDataStatusFilter("all");
                            }}
                            className="text-xs font-bold text-[var(--accent-blue)] underline"
                          >
                            Clear filters
                          </button>
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-[var(--border-subtle)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            <tr>
                              <th className="py-2.5 px-3">Survey</th>
                              <th className="py-2.5 px-3">Collector</th>
                              <th className="py-2.5 px-3">Status</th>
                              <th className="py-2.5 px-3 text-right">Captured</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)]">
                            {filteredSubmissions.map((sub) => {
                              const selected = sub.id === detailSubId;
                              return (
                                <tr
                                  key={sub.id}
                                  onClick={() => setDetailSubId(sub.id)}
                                  className={`cursor-pointer transition ${
                                    selected
                                      ? "bg-[var(--bg-soft-blue)]/65"
                                      : "hover:bg-[var(--bg-surface-muted)]"
                                  }`}
                                >
                                  <td className="py-2.5 px-3 font-semibold">{sub.survey_title}</td>
                                  <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                                    {sub.collector_name}
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <StatusBadge status={sub.review_status} />
                                  </td>
                                  <td className="py-2.5 px-3 text-right text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                                    {formatRelativeTime(sub.captured_at)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>

                    {detailSubmission && (
                      <div className="lg:col-span-5 fieldly-card p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold">{detailSubmission.survey_title}</p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {detailSubmission.project_title} · {detailSubmission.collector_name}
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label="Close response details"
                            onClick={() => setDetailSubId(null)}
                            className="rounded-lg p-1 hover:bg-[var(--bg-surface-muted)]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2">
                          <StatusBadge status={detailSubmission.review_status} />
                          <button
                            type="button"
                            onClick={() => handleCycleStatus(detailSubmission.id)}
                            className="text-[11px] font-bold text-[var(--accent-blue)] hover:underline"
                          >
                            Cycle review status
                          </button>
                        </div>

                        <div className="space-y-2 text-xs">
                          {detailSubmission.questions.map((q) => (
                            <div key={q.id} className="border-b border-[var(--border-subtle)] pb-1.5 last:border-b-0">
                              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                {q.label}
                              </p>
                              <p className="mt-0.5 text-[var(--text-primary)]">
                                {formatDemoAnswer(detailSubmission.answers[q.id])}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 8. TEAM (Clearly demo-only roles & invite simulator) */}
              {activeSection === "team" && (
                <div className="space-y-3.5">
                  <div>
                    <h3 className="text-lg font-bold">Team &amp; Permissions</h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Preview role assignments (Owner, Admin, Manager, Collector, Viewer). Demo changes never send real invites.
                    </p>
                  </div>

                  {teamNotice && (
                    <div role="status" className="rounded-xl bg-[var(--bg-soft-blue)] px-3 py-2 text-xs font-semibold">
                      {teamNotice}
                    </div>
                  )}

                  <form onSubmit={handleInviteDemoMember} className="fieldly-card p-3.5 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder="Sample member name (demo only)…"
                      className="flex-1 min-w-[160px] rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-1.5 text-xs"
                    />
                    <select
                      aria-label="Sample member role"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as ProjectRole)}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs font-semibold"
                    >
                      <option value="collector">Collector</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Admin</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <button type="submit" className="fieldly-pill-btn px-4 py-1.5 text-xs">
                      Simulate invite
                    </button>
                  </form>

                  <div className="fieldly-card divide-y divide-[var(--border-subtle)]">
                    {state.members.map((m) => (
                      <div key={m.id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar name={m.display_name} size={30} />
                          <div>
                            <p className="text-xs font-bold">
                              {m.display_name}
                              {m.status === "invited" && (
                                <span className="ml-2 rounded-full bg-[var(--bg-soft-blue)] px-2 py-0.5 text-[10px] font-semibold">
                                  Demo invite
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {m.email} · {m.submissions_count} sample submissions
                            </p>
                          </div>
                        </div>
                        <select
                          aria-label={`Role for ${m.display_name}`}
                          value={m.role}
                          disabled={m.role === "owner"}
                          onChange={(e) => {
                            const nextRole = e.target.value as ProjectRole;
                            setState((prev) => ({
                              ...prev,
                              members: prev.members.map((item) =>
                                item.id === m.id ? { ...item, role: nextRole } : item
                              ),
                            }));
                            setTeamNotice(`Updated ${m.display_name} to ${nextRole} (demo only).`);
                          }}
                          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1 text-xs font-semibold disabled:opacity-60"
                        >
                          <option value="owner">Owner</option>
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="collector">Collector</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 9. RESOURCES */}
              {activeSection === "resources" && (
                <div className="space-y-3.5">
                  <div>
                    <h3 className="text-lg font-bold">Fieldwork Guides &amp; Resources</h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Practical guidance for offline collection, interview privacy, and GIS exports.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        title: "Collect reliably without signal",
                        body: "Drafts, photos, and notes save on your device automatically and upload cleanly once you reconnect—with no duplicate records.",
                      },
                      {
                        title: "Update forms without breaking past data",
                        body: "Publish improved survey questions mid-study while keeping earlier responses accurate and readable.",
                      },
                      {
                        title: "Built-in interview privacy",
                        body: "Gate every interview on explicit consent and optionally hide participant coordinates automatically.",
                      },
                      {
                        title: "Ready for spreadsheets & QGIS",
                        body: "Export filtered datasets as clean CSV tables or GeoJSON spatial layers in one click.",
                      },
                    ].map((card) => (
                      <div key={card.title} className="fieldly-card p-3.5 space-y-1">
                        <p className="text-xs font-bold">{card.title}</p>
                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                          {card.body}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href="/resources" className="fieldly-pill-btn px-4 py-2 text-xs">
                      Open full field guide
                    </Link>
                    <Link
                      href="/register"
                      className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold"
                    >
                      Start a real project
                    </Link>
                  </div>
                </div>
              )}

              {/* 10. SETTINGS (Live Theme Preference + Safe Demo Project Privacy Toggles) */}
              {activeSection === "settings" && (
                <div className="space-y-3.5">
                  <div>
                    <h3 className="text-lg font-bold">Appearance &amp; Sample Project Settings</h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Switch Fieldly&apos;s live theme below—the homepage and laptop update smoothly without restarting the video.
                    </p>
                  </div>

                  <div className="fieldly-card p-4 space-y-3">
                    <p className="text-xs font-bold">Theme preference</p>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: "light", label: "Light", icon: Sun },
                          { id: "dark", label: "Dark", icon: Moon },
                          { id: "system", label: "System", icon: Monitor },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const active = appearance === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAppearance(opt.id)}
                            className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-semibold transition ${
                              active
                                ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="fieldly-card p-4 space-y-2.5">
                    <p className="text-xs font-bold">Sample project privacy (demo only)</p>
                    {state.projects.map((p) => (
                      <label
                        key={p.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2.5 text-xs cursor-pointer"
                      >
                        <div>
                          <p className="font-semibold">{p.title}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            Hide interview locations automatically
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={p.hide_interview_locations}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              projects: prev.projects.map((item) =>
                                item.id === p.id
                                  ? { ...item, hide_interview_locations: e.target.checked }
                                  : item
                              ),
                            }))
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function formatDemoAnswer(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (Array.isArray(val)) return val.join(", ");
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if (typeof obj.lat === "number" && typeof obj.lon === "number") {
      return `${obj.lat.toFixed(5)}, ${obj.lon.toFixed(5)}`;
    }
    if (obj.counts && typeof obj.counts === "object") {
      const total = Object.values(obj.counts as Record<string, Record<string, number>>).reduce(
        (sum, d) => sum + Object.values(d).reduce((a, b) => a + b, 0),
        0
      );
      return `${total} vehicles tallied`;
    }
    return JSON.stringify(val);
  }
  return String(val);
}
