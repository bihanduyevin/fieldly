"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityItem,
  DeletionImpact,
  LiveTeamLocation,
  LocalDraft,
  Project,
  ProjectMember,
  ProjectRole,
  ProjectStatus,
  SubmissionRecord,
  SubmissionReviewStatus,
  Survey,
  SurveyAccessMode,
  SurveyQuestion,
  SurveyStatus,
  TrafficSession,
  UserProfile,
  getTemplateQuestions,
  makeId,
  normalizeInviteCode,
} from "@/lib/domain";
import { createFictionalDemoDataset } from "@/lib/demo-seed";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { formatAuthProviderError, getBrowserAuthOrigin } from "@/lib/auth-urls";
import { sanitizeImageToJpeg } from "@/lib/media";
import {
  deleteAudioClipBlob,
  deleteLocalDraft,
  deletePhotoBlob,
  getAudioClipBlob,
  getPhotoBlob,
  listLocalDrafts,
  saveLocalDraft,
} from "@/lib/offline-store";

const DEMO_STORAGE_KEY = "fieldly_demo_workspace_v1";

interface FieldlyContextValue {
  mode: "supabase" | "demo" | "unconfigured";
  supabaseConfigured: boolean;
  loading: boolean;
  isOnline: boolean;
  syncing: boolean;
  user: UserProfile | null;
  projects: Project[];
  trashedProjects: Project[];
  surveys: Survey[];
  trashedSurveys: Survey[];
  members: ProjectMember[];
  submissions: SubmissionRecord[];
  trafficSessions: TrafficSession[];
  liveLocations: LiveTeamLocation[];
  activities: ActivityItem[];
  localDrafts: LocalDraft[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  appearance: "light" | "dark" | "system";
  setAppearance: (a: "light" | "dark" | "system") => void;

  // Auth & Demo Mode
  enterDemoWorkspace: () => void;
  exitDemoWorkspace: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  resendConfirmationEmail: (email: string) => Promise<{ error?: string }>;
  signInWithGoogle: (link?: boolean) => Promise<{ error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  joinProjectWithCode: (code: string, displayName: string, useSignedInAccount?: boolean) => Promise<{ projectId?: string; error?: string }>;
  updateProfile: (updates: Partial<Pick<UserProfile, "display_name" | "bio" | "avatar_url" | "avatar_path">>) => Promise<{ error?: string }>;
  uploadAvatar: (file: File, onProgress?: (percent: number) => void) => Promise<{ error?: string }>;
  removeAvatar: () => Promise<{ error?: string }>;
  refreshAvatarUrl: () => Promise<void>;

  // Projects
  createProject: (input: {
    title: string;
    description?: string;
    category?: Project["category"];
    target_submissions?: number;
  }) => Promise<{ project?: Project; error?: string }>;
  updateProject: (
    projectId: string,
    updates: Partial<
      Pick<
        Project,
        | "title"
        | "description"
        | "category"
        | "status"
        | "target_submissions"
        | "hide_interview_locations"
        | "offline_bounds"
        | "cover_path"
      >
    >
  ) => Promise<{ error?: string }>;
  duplicateProject: (projectId: string) => Promise<{ project?: Project; error?: string }>;
  rotateInviteCode: (projectId: string) => Promise<{ code?: string; error?: string }>;
  trashProject: (projectId: string, restore?: boolean) => Promise<{ error?: string }>;

  // Surveys
  createSurvey: (projectId: string, title: string, templateName?: string) => Promise<{ survey?: Survey; error?: string }>;
  updateSurvey: (
    surveyId: string,
    updates: Partial<Pick<Survey, "title" | "description" | "status" | "access_mode" | "manual_pin" | "draft_questions">>
  ) => Promise<{ error?: string }>;
  duplicateSurvey: (surveyId: string) => Promise<{ survey?: Survey; error?: string }>;
  publishSurvey: (surveyId: string) => Promise<{ versionNumber?: number; error?: string }>;
  trashSurvey: (surveyId: string, restore?: boolean) => Promise<{ error?: string }>;

  // Danger Zone Deletion
  getDeletionImpact: (projectId: string, surveyId?: string | null) => Promise<{ impact?: DeletionImpact; error?: string }>;
  deletePermanently: (
    projectId: string,
    confirmationName: string,
    surveyId?: string | null
  ) => Promise<{ error?: string }>;

  // Team
  addTeamMember: (projectId: string, displayName: string, email: string, role: ProjectRole) => Promise<{ error?: string }>;
  updateMemberRole: (projectId: string, userId: string, role: ProjectRole) => Promise<{ error?: string }>;
  revokeMember: (projectId: string, userId: string, revoke?: boolean) => Promise<{ error?: string }>;

  // Field Collection & Offline Sync
  saveDraft: (draft: LocalDraft) => Promise<void>;
  queueDraftForSync: (draft: LocalDraft) => Promise<void>;
  removeDraft: (draftId: string) => Promise<void>;
  syncNow: () => Promise<{ synced: number; failed: number }>;

  // Submissions Review
  updateSubmissionReview: (
    submissionId: string,
    reviewStatus: SubmissionReviewStatus,
    reviewNotes?: string
  ) => Promise<{ error?: string }>;
  deleteSubmission: (submissionId: string) => Promise<{ error?: string }>;

  // Traffic Sessions
  createTrafficSession: (input: {
    projectId: string;
    surveyId: string;
    site: string;
    seconds: number;
    directions: string[];
    comparison: boolean;
    teams: { name: string; direction: string | null; comparison: boolean }[];
  }) => Promise<{ session?: TrafficSession; error?: string }>;
  claimTrafficTeam: (sessionId: string, teamId: string) => Promise<{ error?: string }>;
  markTrafficReady: (sessionId: string, teamId: string) => Promise<{ error?: string }>;
  startTrafficSession: (sessionId: string) => Promise<{ error?: string }>;
  submitTrafficReport: (
    sessionId: string,
    teamId: string,
    counts: Record<string, Record<string, number>>,
    startedAt: string,
    endedAt: string,
    isFinal: boolean
  ) => Promise<{ error?: string }>;

  // Live Team Map
  shareLiveLocation: (projectId: string, lat: number, lon: number, accuracy: number) => Promise<void>;
  stopLiveLocation: (projectId: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

const FieldlyContext = createContext<FieldlyContextValue | null>(null);

function generateHexInvite(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

const AVATAR_SIGNED_URL_TTL_SECONDS = 3600;
const ALLOWED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_RAW_AVATAR_BYTES = 8 * 1024 * 1024;
const MAX_ENCODED_AVATAR_BYTES = 2 * 1024 * 1024;

async function resolveAvatarUrl(
  supabase: NonNullable<ReturnType<typeof getSupabaseBrowserClient>>,
  avatarPath: string | null | undefined
): Promise<string | null> {
  if (!avatarPath) return null;
  if (avatarPath.startsWith("https://")) return avatarPath;
  if (avatarPath.startsWith("account/")) {
    const { data, error } = await supabase.storage
      .from("fieldly-media")
      .createSignedUrl(avatarPath, AVATAR_SIGNED_URL_TTL_SECONDS);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  }
  return null;
}

export function FieldlyProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfigured = isSupabaseConfigured();
  const [mode, setMode] = useState<"supabase" | "demo" | "unconfigured">(
    supabaseConfigured ? "supabase" : "unconfigured"
  );
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [trashedProjects, setTrashedProjects] = useState<Project[]>([]);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [trashedSurveys, setTrashedSurveys] = useState<Survey[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [trafficSessions, setTrafficSessions] = useState<TrafficSession[]>([]);
  const [liveLocations, setLiveLocations] = useState<LiveTeamLocation[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [localDrafts, setLocalDrafts] = useState<LocalDraft[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [appearance, setAppearanceState] = useState<"light" | "dark" | "system">("dark");
  const hasExplicitThemeRef = useRef(false);

  const syncingRef = useRef(false);

  // Persist demo dataset whenever in demo mode
  const persistDemo = useCallback(
    (next: {
      profile: UserProfile;
      projects: Project[];
      trashedProjects?: Project[];
      surveys: Survey[];
      trashedSurveys?: Survey[];
      members: ProjectMember[];
      submissions: SubmissionRecord[];
      trafficSessions: TrafficSession[];
      liveLocations: LiveTeamLocation[];
      activities: ActivityItem[];
    }) => {
      if (typeof window === "undefined") return;
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
    },
    []
  );

  // Hydrate saved theme choice (defaults to Dark mode when no explicit choice is saved)
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem("fieldly_appearance");
      if (saved === "light" || saved === "dark" || saved === "system") {
        hasExplicitThemeRef.current = true;
        setAppearanceState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const useDark = appearance === "dark" || (appearance === "system" && Boolean(mq?.matches));
      root.classList.toggle("dark", useDark);
      root.style.colorScheme = useDark ? "dark" : "light";
    };

    applyTheme();

    if (appearance === "system" && mq?.addEventListener) {
      mq.addEventListener("change", applyTheme);
      return () => mq.removeEventListener("change", applyTheme);
    }
  }, [appearance]);

  const setAppearance = useCallback(
    (a: "light" | "dark" | "system") => {
      hasExplicitThemeRef.current = true;
      setAppearanceState(a);
      setUser((prev) => (prev ? { ...prev, appearance: a } : prev));
      try {
        localStorage.setItem("fieldly_appearance", a);
      } catch {
        // ignore storage errors
      }
      if (mode === "supabase" && user) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          void supabase
            .from("profiles")
            .update({ appearance: a, updated_at: new Date().toISOString() })
            .eq("id", user.id);
        }
      }
    },
    [mode, user]
  );

  // Online / offline listeners
  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const refreshDrafts = useCallback(async (ownerId?: string) => {
    try {
      const list = await listLocalDrafts(ownerId);
      setLocalDrafts(list);
    } catch {
      // IndexedDB unavailable in SSR
    }
  }, []);

  // Load Supabase workspace data
  const loadSupabaseData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      setUser(null);
      setProjects([]);
      setSurveys([]);
      setSubmissions([]);
      setLoading(false);
      return;
    }

    const { data: prof } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    const storedAvatarPath = prof?.avatar_path ?? null;
    const resolvedAvatarUrl = await resolveAvatarUrl(supabase, storedAvatarPath);
    const providers = (authUser.identities ?? []).map((i) => i.provider);

    const userProfile: UserProfile = {
      id: authUser.id,
      email: authUser.email ?? "",
      display_name:
        prof?.display_name ??
        (authUser.user_metadata?.full_name as string | undefined) ??
        (authUser.user_metadata?.name as string | undefined) ??
        authUser.email?.split("@")[0] ??
        "Fieldly User",
      bio: prof?.bio ?? "",
      avatar_path: storedAvatarPath,
      avatar_url: resolvedAvatarUrl,
      appearance: (prof?.appearance as UserProfile["appearance"]) ?? "dark",
      google_linked: providers.includes("google"),
      has_password: providers.includes("email"),
      auth_providers: providers,
      is_anonymous: Boolean(authUser.is_anonymous),
    };
    setUser(userProfile);

    // Fetch projects, memberships, surveys, submissions, traffic sessions, activity logs
    const [projRes, memRes, survRes, actRes, tsRes] = await Promise.all([
      supabase.from("projects").select("*").order("updated_at", { ascending: false }),
      supabase.from("project_members").select("*"),
      supabase.from("surveys").select("*, survey_versions!fk_surveys_published_version(*)").order("updated_at", { ascending: false }),
      supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(40),
      supabase.from("traffic_sessions").select("*, traffic_teams(*)").order("created_at", { ascending: false }),
    ]);

    const rawProjects = projRes.data ?? [];
    const rawMembers = memRes.data ?? [];
    const rawSurveys = survRes.data ?? [];

    // Fetch privacy-enforced records for each active project via RPC
    const activeProjectIds = rawProjects.filter((p) => !p.trashed_at).map((p) => p.id as string);
    const allRecords: SubmissionRecord[] = [];
    for (const pid of activeProjectIds) {
      const { data: recs } = await supabase.rpc("fl_get_project_records", { p_project_id: pid });
      if (Array.isArray(recs)) {
        for (const r of recs) {
          allRecords.push(r as SubmissionRecord);
        }
      }
    }

    const mappedSurveys: Survey[] = rawSurveys.map((s) => {
      const pubVer = Array.isArray(s.survey_versions) ? s.survey_versions[0] : s.survey_versions;
      return {
        id: s.id,
        project_id: s.project_id,
        title: s.title,
        description: s.description ?? "",
        status: s.status as SurveyStatus,
        access_mode: s.access_mode as SurveyAccessMode,
        manual_pin: Boolean(s.manual_pin),
        draft_questions: (s.draft_questions ?? []) as SurveyQuestion[],
        published_version_id: s.published_version_id,
        published_version_number: pubVer?.version_number ?? null,
        published_questions: (pubVer?.questions ?? s.draft_questions ?? []) as SurveyQuestion[],
        submissions_count: allRecords.filter((r) => r.survey_id === s.id).length,
        trashed_at: s.trashed_at,
        created_at: s.created_at,
        updated_at: s.updated_at,
      };
    });

    const mappedProjects: Project[] = rawProjects.map((p) => {
      const myMem = rawMembers.find((m) => m.project_id === p.id && m.user_id === authUser.id);
      const role: ProjectRole =
        p.owner_id === authUser.id ? "owner" : ((myMem?.role as ProjectRole) ?? "collector");
      const pRecords = allRecords.filter((r) => r.project_id === p.id);
      return {
        id: p.id,
        owner_id: p.owner_id,
        title: p.title,
        description: p.description ?? "",
        category: p.category ?? "general",
        status: p.status as ProjectStatus,
        target_submissions: p.target_submissions ?? 100,
        cover_path: p.cover_path,
        hide_interview_locations: Boolean(p.hide_interview_locations),
        offline_bounds: p.offline_bounds,
        invite_code: p.invite_code,
        trashed_at: p.trashed_at,
        role,
        surveys_count: mappedSurveys.filter((s) => s.project_id === p.id && !s.trashed_at).length,
        submissions_count: pRecords.length,
        verified_count: pRecords.filter((r) => r.review_status === "verified").length,
        members_count: rawMembers.filter((m) => m.project_id === p.id && !m.revoked).length,
        created_at: p.created_at,
        updated_at: p.updated_at,
      };
    });

    const mappedMembers: ProjectMember[] = rawMembers.map((m) => ({
      project_id: m.project_id,
      user_id: m.user_id,
      role: m.role as ProjectRole,
      display_name: m.display_name,
      bio: m.bio ?? "",
      avatar_path: m.avatar_path,
      revoked: Boolean(m.revoked),
      submissions_count: allRecords.filter(
        (r) => r.project_id === m.project_id && r.collector_id === m.user_id
      ).length,
      joined_at: m.joined_at,
    }));

    const mappedActivities: ActivityItem[] = (actRes.data ?? []).map((a) => ({
      id: a.id,
      project_id: a.project_id,
      project_title: mappedProjects.find((p) => p.id === a.project_id)?.title ?? "Project",
      actor_id: a.actor_id,
      actor_name: a.actor_name,
      action: a.action,
      detail: a.detail,
      kind: a.kind,
      created_at: a.created_at,
    }));

    const mappedTraffic: TrafficSession[] = (tsRes.data ?? []).map((ts) => ({
      id: ts.id,
      project_id: ts.project_id,
      survey_id: ts.survey_id,
      version_id: ts.version_id,
      site: ts.site,
      gps: ts.gps,
      categories: ts.categories ?? [],
      directions: ts.directions ?? [],
      seconds: ts.seconds,
      comparison: Boolean(ts.comparison),
      created_at: ts.created_at,
      starts_at: ts.starts_at,
      ends_at: ts.ends_at,
      teams: (ts.traffic_teams ?? []).map((t: Record<string, unknown>) => ({
        id: t.id as string,
        session_id: ts.id as string,
        name: t.name as string,
        direction: (t.direction as string) ?? null,
        comparison: Boolean(t.comparison),
        claimed: Boolean(t.actor_id),
        mine: t.actor_id === authUser.id,
        ready: Boolean(t.ready),
        joined_at: (t.joined_at as string) ?? null,
        last_seen: (t.last_seen as string) ?? null,
        revision: (t.revision as number) ?? 0,
        report: (t.report as TrafficSession["teams"][0]["report"]) ?? null,
        reported_at: (t.reported_at as string) ?? null,
      })),
    }));

    setProjects(mappedProjects.filter((p) => !p.trashed_at));
    setTrashedProjects(mappedProjects.filter((p) => Boolean(p.trashed_at)));
    setSurveys(mappedSurveys.filter((s) => !s.trashed_at));
    setTrashedSurveys(mappedSurveys.filter((s) => Boolean(s.trashed_at)));
    setMembers(mappedMembers);
    setSubmissions(allRecords);
    setActivities(mappedActivities);
    setTrafficSessions(mappedTraffic);
    await refreshDrafts(authUser.id);
    setLoading(false);
  }, [refreshDrafts]);

  // Load opt-in Demo Mode data
  const loadDemoData = useCallback(async () => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        setUser(parsed.profile);
        setProjects(parsed.projects ?? []);
        setTrashedProjects(parsed.trashedProjects ?? []);
        setSurveys(parsed.surveys ?? []);
        setTrashedSurveys(parsed.trashedSurveys ?? []);
        setMembers(parsed.members ?? []);
        setSubmissions(parsed.submissions ?? []);
        setTrafficSessions(parsed.trafficSessions ?? []);
        setLiveLocations(parsed.liveLocations ?? []);
        setActivities(parsed.activities ?? []);
        await refreshDrafts(parsed.profile?.id);
        setMode("demo");
        setLoading(false);
        return;
      } catch {
        // Fallback to fresh seed
      }
    }
    const seed = createFictionalDemoDataset();
    setUser(seed.profile);
    setProjects(seed.projects);
    setTrashedProjects([]);
    setSurveys(seed.surveys);
    setTrashedSurveys([]);
    setMembers(seed.members);
    setSubmissions(seed.submissions);
    setTrafficSessions(seed.trafficSessions);
    setLiveLocations(seed.liveLocations);
    setActivities(seed.activities);
    persistDemo({ ...seed, trashedProjects: [], trashedSurveys: [] });
    await refreshDrafts(seed.profile.id);
    setMode("demo");
    setLoading(false);
  }, [persistDemo, refreshDrafts]);

  // Initialize on mount
  useEffect(() => {
    const hasDemoFlag =
      typeof document !== "undefined" && document.cookie.includes("fieldly_demo_mode=1");

    if (hasDemoFlag) {
      void loadDemoData();
      return;
    }

    if (supabaseConfigured) {
      void loadSupabaseData();
      const supabase = getSupabaseBrowserClient();
      const sub = supabase?.auth.onAuthStateChange(() => {
        void loadSupabaseData();
      });
      return () => {
        sub?.data.subscription.unsubscribe();
      };
    } else {
      setMode("unconfigured");
      setLoading(false);
    }
  }, [supabaseConfigured, loadSupabaseData, loadDemoData]);

  // Helper to commit demo mutations
  const commitDemo = useCallback(
    (overrides: Partial<{
      profile: UserProfile;
      projects: Project[];
      trashedProjects: Project[];
      surveys: Survey[];
      trashedSurveys: Survey[];
      members: ProjectMember[];
      submissions: SubmissionRecord[];
      trafficSessions: TrafficSession[];
      liveLocations: LiveTeamLocation[];
      activities: ActivityItem[];
    }>) => {
      const nextProfile = overrides.profile ?? user!;
      const nextProjects = overrides.projects ?? projects;
      const nextTrashedProjects = overrides.trashedProjects ?? trashedProjects;
      const nextSurveys = overrides.surveys ?? surveys;
      const nextTrashedSurveys = overrides.trashedSurveys ?? trashedSurveys;
      const nextMembers = overrides.members ?? members;
      const nextSubmissions = overrides.submissions ?? submissions;
      const nextTraffic = overrides.trafficSessions ?? trafficSessions;
      const nextLive = overrides.liveLocations ?? liveLocations;
      const nextActivities = overrides.activities ?? activities;

      if (overrides.profile) setUser(nextProfile);
      if (overrides.projects) setProjects(nextProjects);
      if (overrides.trashedProjects) setTrashedProjects(nextTrashedProjects);
      if (overrides.surveys) setSurveys(nextSurveys);
      if (overrides.trashedSurveys) setTrashedSurveys(nextTrashedSurveys);
      if (overrides.members) setMembers(nextMembers);
      if (overrides.submissions) setSubmissions(nextSubmissions);
      if (overrides.trafficSessions) setTrafficSessions(nextTraffic);
      if (overrides.liveLocations) setLiveLocations(nextLive);
      if (overrides.activities) setActivities(nextActivities);

      persistDemo({
        profile: nextProfile,
        projects: nextProjects,
        trashedProjects: nextTrashedProjects,
        surveys: nextSurveys,
        trashedSurveys: nextTrashedSurveys,
        members: nextMembers,
        submissions: nextSubmissions,
        trafficSessions: nextTraffic,
        liveLocations: nextLive,
        activities: nextActivities,
      });
    },
    [
      user,
      projects,
      trashedProjects,
      surveys,
      trashedSurveys,
      members,
      submissions,
      trafficSessions,
      liveLocations,
      activities,
      persistDemo,
    ]
  );

  const enterDemoWorkspace = useCallback(() => {
    if (typeof document !== "undefined") {
      document.cookie = "fieldly_demo_mode=1; path=/; max-age=86400; SameSite=Lax";
    }
    void loadDemoData();
  }, [loadDemoData]);

  const exitDemoWorkspace = useCallback(() => {
    if (typeof document !== "undefined") {
      document.cookie = "fieldly_demo_mode=; path=/; max-age=0";
    }
    setUser(null);
    setProjects([]);
    setSurveys([]);
    setSubmissions([]);
    setMode(supabaseConfigured ? "supabase" : "unconfigured");
  }, [supabaseConfigured]);

  // Auth Actions
  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return { error: "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, or try the Demo Workspace." };
    }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { error: error.message };
    await loadSupabaseData();
    return {};
  }, [loadSupabaseData]);

  const registerWithEmail = useCallback(async (email: string, password: string, displayName: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return { error: "Supabase is not configured. Add environment variables in .env.local first." };
    }
    const origin = getBrowserAuthOrigin();
    const redirectTo = `${origin}/auth/callback`;
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: { full_name: displayName.trim() },
      },
    });
    if (error) return { error: error.message };
    if (!data.session) return { needsConfirmation: true };
    await loadSupabaseData();
    return {};
  }, [loadSupabaseData]);

  const resendConfirmationEmail = useCallback(async (email: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { error: "Supabase is not configured." };
    const cleanEmail = email.trim();
    if (!cleanEmail) return { error: "Enter your email address first." };
    const origin = getBrowserAuthOrigin();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: cleanEmail,
      options: {
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });
    if (error) return { error: error.message };
    return {};
  }, []);

  const signInWithGoogle = useCallback(async (link = false) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { error: "Supabase is not configured." };
    const origin = getBrowserAuthOrigin();
    const redirectTo = `${origin}/auth/callback`;
    if (link) {
      const { error } = await supabase.auth.linkIdentity({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) return { error: formatAuthProviderError(error.message) };
      return {};
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) return { error: formatAuthProviderError(error.message) };
    return {};
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { error: "Supabase is not configured." };
    const origin = getBrowserAuthOrigin();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${origin}/reset-password`,
    });
    if (error) return { error: error.message };
    return {};
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { error: "Supabase is not configured." };
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { error: error.message };
    return {};
  }, []);

  const signOut = useCallback(async () => {
    if (mode === "demo") {
      exitDemoWorkspace();
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setProjects([]);
    setSurveys([]);
    setSubmissions([]);
  }, [mode, exitDemoWorkspace]);

  const joinProjectWithCode = useCallback(
    async (rawCode: string, displayName: string, useSignedInAccount = false) => {
      const code = normalizeInviteCode(rawCode);
      if (!code) return { error: "Enter the full 32-character group invitation code or scan the QR code." };
      if (!displayName.trim()) return { error: "Enter a display name or collector ID." };

      if (mode === "demo" || !supabaseConfigured) {
        const match = projects.find((p) => p.invite_code === code);
        if (!match) {
          // If not in demo yet, check fresh demo dataset codes
          const seed = createFictionalDemoDataset();
          const seedMatch = seed.projects.find((p) => p.invite_code === code);
          if (!seedMatch) {
            return { error: "This invitation code is invalid or has been rotated." };
          }
          enterDemoWorkspace();
          return { projectId: seedMatch.id };
        }
        return { projectId: match.id };
      }

      const supabase = getSupabaseBrowserClient()!;
      const {
        data: { user: current },
      } = await supabase.auth.getUser();

      if (!current) {
        if (useSignedInAccount) return { error: "Sign in first to join with your organizer account." };
        const { error: anonErr } = await supabase.auth.signInAnonymously();
        if (anonErr) return { error: anonErr.message };
      }

      const { data, error } = await supabase.rpc("fl_join_project", {
        p_code: code,
        p_display_name: displayName.trim(),
      });
      if (error) return { error: error.message };
      if (data?.error) return { error: data.error as string };
      await loadSupabaseData();
      return { projectId: data?.project_id as string };
    },
    [mode, supabaseConfigured, projects, enterDemoWorkspace, loadSupabaseData]
  );

  const updateProfile = useCallback(
    async (updates: Partial<Pick<UserProfile, "display_name" | "bio" | "avatar_url" | "avatar_path">>) => {
      if (!user) return { error: "Not signed in." };
      if (mode === "demo") {
        commitDemo({ profile: { ...user, ...updates } });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const nextDisplayName = updates.display_name ?? user.display_name;
      const nextAvatarPath = updates.avatar_path !== undefined ? updates.avatar_path : user.avatar_path;
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: nextDisplayName,
          bio: updates.bio ?? user.bio,
          avatar_path: nextAvatarPath,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
      if (error) return { error: error.message };
      // Best-effort sync of display_name and avatar_path on active project memberships
      await supabase
        .from("project_members")
        .update({
          display_name: nextDisplayName,
          avatar_path: nextAvatarPath,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id);
      await loadSupabaseData();
      return {};
    },
    [user, mode, commitDemo, loadSupabaseData]
  );

  const refreshAvatarUrl = useCallback(async () => {
    if (mode !== "supabase" || !user?.avatar_path || !user.avatar_path.startsWith("account/")) {
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const freshUrl = await resolveAvatarUrl(supabase, user.avatar_path);
    if (freshUrl) {
      setUser((prev) => (prev && prev.id === user.id ? { ...prev, avatar_url: freshUrl } : prev));
    }
  }, [mode, user?.id, user?.avatar_path]);

  // Periodically refresh expiring private avatar signed URLs during long sessions
  useEffect(() => {
    if (mode !== "supabase" || !user?.avatar_path || !user.avatar_path.startsWith("account/")) {
      return;
    }
    const timer = window.setInterval(() => {
      void refreshAvatarUrl();
    }, 45 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [mode, user?.avatar_path, refreshAvatarUrl]);

  const uploadAvatar = useCallback(
    async (file: File, onProgress?: (percent: number) => void) => {
      if (!user) return { error: "Sign in to update your profile image." };
      if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
        return { error: "Unsupported image format. Please choose a JPEG, PNG, or WebP image." };
      }
      if (file.size > MAX_RAW_AVATAR_BYTES) {
        return { error: "Image is too large. Choose an image smaller than 8 MB." };
      }

      onProgress?.(20);
      let sanitizedBlob: Blob;
      try {
        sanitizedBlob = await sanitizeImageToJpeg(file, 512);
      } catch {
        return { error: "Could not read that image file. Please try another JPEG, PNG, or WebP image." };
      }

      if (sanitizedBlob.size > MAX_ENCODED_AVATAR_BYTES) {
        return { error: "Processed avatar exceeds the 2 MB storage limit. Choose a simpler or smaller image." };
      }

      onProgress?.(45);

      if (mode === "demo") {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Read failed")));
          reader.onerror = () => reject(new Error("Read failed"));
          reader.readAsDataURL(sanitizedBlob);
        });
        onProgress?.(90);
        commitDemo({
          profile: {
            ...user,
            avatar_path: `demo/${user.id}/avatar-${Date.now()}.jpg`,
            avatar_url: dataUrl,
          },
        });
        onProgress?.(100);
        return {};
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };

      const previousPath = user.avatar_path;
      const newPath = `account/${user.id}/avatar-${Date.now()}-${makeId().slice(0, 8)}.jpg`;

      // 1. Upload new object first — previous avatar stays intact if upload fails
      const { error: uploadErr } = await supabase.storage
        .from("fieldly-media")
        .upload(newPath, sanitizedBlob, {
          contentType: "image/jpeg",
          cacheControl: "3600",
          upsert: false,
        });
      if (uploadErr) {
        return { error: `Avatar upload failed: ${uploadErr.message}` };
      }
      onProgress?.(75);

      // 2. Persist durable storage path on profile — rollback uploaded file if DB write fails
      const { error: dbErr } = await supabase
        .from("profiles")
        .update({
          avatar_path: newPath,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (dbErr) {
        await supabase.storage.from("fieldly-media").remove([newPath]).catch(() => {});
        return { error: `Could not save profile avatar: ${dbErr.message}` };
      }

      // Best-effort sync on project memberships
      await supabase
        .from("project_members")
        .update({ avatar_path: newPath, updated_at: new Date().toISOString() })
        .eq("user_id", user.id);

      onProgress?.(90);

      // 3. Sign new private URL and update state immediately
      const freshUrl = await resolveAvatarUrl(supabase, newPath);
      setUser((prev) =>
        prev && prev.id === user.id
          ? { ...prev, avatar_path: newPath, avatar_url: freshUrl }
          : prev
      );

      // 4. Clean up replaced private avatar object after new one is confirmed live
      if (previousPath && previousPath.startsWith(`account/${user.id}/`) && previousPath !== newPath) {
        await supabase.storage.from("fieldly-media").remove([previousPath]).catch(() => {});
      }

      onProgress?.(100);
      return {};
    },
    [user, mode, commitDemo]
  );

  const removeAvatar = useCallback(async () => {
    if (!user) return { error: "Sign in to update your profile image." };

    if (mode === "demo") {
      commitDemo({
        profile: { ...user, avatar_path: null, avatar_url: null },
      });
      return {};
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { error: "Supabase not configured." };

    const previousPath = user.avatar_path;
    const { error: dbErr } = await supabase
      .from("profiles")
      .update({ avatar_path: null, updated_at: new Date().toISOString() })
      .eq("id", user.id);
    if (dbErr) {
      return { error: `Could not remove profile avatar: ${dbErr.message}` };
    }

    await supabase
      .from("project_members")
      .update({ avatar_path: null, updated_at: new Date().toISOString() })
      .eq("user_id", user.id);

    setUser((prev) =>
      prev && prev.id === user.id ? { ...prev, avatar_path: null, avatar_url: null } : prev
    );

    if (previousPath && previousPath.startsWith(`account/${user.id}/`)) {
      await supabase.storage.from("fieldly-media").remove([previousPath]).catch(() => {});
    }

    return {};
  }, [user, mode, commitDemo]);

  // Projects CRUD
  const createProject = useCallback(
    async (input: {
      title: string;
      description?: string;
      category?: Project["category"];
      target_submissions?: number;
    }) => {
      if (!user) return { error: "Sign in to create a project." };
      const title = input.title.trim();
      if (!title) return { error: "Project name is required." };

      if (mode === "demo") {
        const now = new Date().toISOString();
        const project: Project = {
          id: makeId(),
          owner_id: user.id,
          title,
          description: input.description?.trim() ?? "",
          category: input.category ?? "general",
          status: "planning",
          target_submissions: input.target_submissions ?? 50,
          cover_path: null,
          hide_interview_locations: true,
          offline_bounds: null,
          invite_code: generateHexInvite(),
          trashed_at: null,
          role: "owner",
          surveys_count: 0,
          submissions_count: 0,
          verified_count: 0,
          members_count: 1,
          created_at: now,
          updated_at: now,
        };
        const ownerMem: ProjectMember = {
          project_id: project.id,
          user_id: user.id,
          role: "owner",
          display_name: user.display_name,
          email: user.email,
          revoked: false,
          submissions_count: 0,
          joined_at: now,
        };
        const act: ActivityItem = {
          id: makeId(),
          project_id: project.id,
          project_title: project.title,
          actor_id: user.id,
          actor_name: user.display_name,
          action: "created a new project",
          detail: project.title,
          kind: "project",
          created_at: now,
        };
        commitDemo({
          projects: [project, ...projects],
          members: [ownerMem, ...members],
          activities: [act, ...activities],
        });
        return { project };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { data, error } = await supabase
        .from("projects")
        .insert({
          owner_id: user.id,
          title,
          description: input.description?.trim() ?? "",
          category: input.category ?? "general",
          target_submissions: input.target_submissions ?? 50,
        })
        .select("*")
        .single();
      if (error) return { error: error.message };
      await loadSupabaseData();
      return { project: data as Project };
    },
    [user, mode, projects, members, activities, commitDemo, loadSupabaseData]
  );

  const updateProject = useCallback(
    async (projectId: string, updates: Partial<Project>) => {
      if (mode === "demo") {
        const next = projects.map((p) =>
          p.id === projectId ? { ...p, ...updates, updated_at: new Date().toISOString() } : p
        );
        commitDemo({ projects: next });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("projects")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", projectId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, projects, commitDemo, loadSupabaseData]
  );

  const duplicateProject = useCallback(
    async (projectId: string) => {
      const source = projects.find((p) => p.id === projectId);
      if (!source || !user) return { error: "Project not found." };
      const res = await createProject({
        title: `${source.title} (Copy)`,
        description: source.description,
        category: source.category,
        target_submissions: source.target_submissions,
      });
      if (res.error || !res.project) return res;
      // Copy surveys in demo mode
      if (mode === "demo") {
        const sourceSurveys = surveys.filter((s) => s.project_id === projectId);
        const now = new Date().toISOString();
        const cloned: Survey[] = sourceSurveys.map((s) => ({
          ...s,
          id: makeId(),
          project_id: res.project!.id,
          status: "draft",
          published_version_id: null,
          published_version_number: null,
          submissions_count: 0,
          created_at: now,
          updated_at: now,
        }));
        commitDemo({
          projects: [
            { ...res.project, surveys_count: cloned.length },
            ...projects,
          ],
          surveys: [...cloned, ...surveys],
        });
      }
      return res;
    },
    [projects, user, createProject, mode, surveys, commitDemo]
  );

  const rotateInviteCode = useCallback(
    async (projectId: string) => {
      const code = generateHexInvite();
      if (mode === "demo") {
        commitDemo({
          projects: projects.map((p) => (p.id === projectId ? { ...p, invite_code: code } : p)),
        });
        return { code };
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("projects")
        .update({ invite_code: code, updated_at: new Date().toISOString() })
        .eq("id", projectId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return { code };
    },
    [mode, projects, commitDemo, loadSupabaseData]
  );

  const trashProject = useCallback(
    async (projectId: string, restore = false) => {
      if (mode === "demo") {
        if (restore) {
          const item = trashedProjects.find((p) => p.id === projectId);
          if (!item) return { error: "Trashed project not found." };
          commitDemo({
            projects: [{ ...item, trashed_at: null }, ...projects],
            trashedProjects: trashedProjects.filter((p) => p.id !== projectId),
          });
        } else {
          const item = projects.find((p) => p.id === projectId);
          if (!item) return { error: "Project not found." };
          commitDemo({
            projects: projects.filter((p) => p.id !== projectId),
            trashedProjects: [{ ...item, trashed_at: new Date().toISOString() }, ...trashedProjects],
          });
        }
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("projects")
        .update({ trashed_at: restore ? null : new Date().toISOString() })
        .eq("id", projectId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, projects, trashedProjects, commitDemo, loadSupabaseData]
  );

  // Surveys CRUD
  const createSurvey = useCallback(
    async (projectId: string, title: string, templateName?: string) => {
      const clean = title.trim();
      if (!clean) return { error: "Survey name is required." };
      const qs = templateName ? getTemplateQuestions(templateName) : [];

      if (mode === "demo") {
        const now = new Date().toISOString();
        const survey: Survey = {
          id: makeId(),
          project_id: projectId,
          title: clean,
          description: templateName && templateName !== "Blank survey" ? `Created from ${templateName} template.` : "",
          status: "draft",
          access_mode: "team",
          manual_pin: true,
          draft_questions: qs,
          published_version_id: null,
          published_version_number: null,
          published_questions: [],
          submissions_count: 0,
          trashed_at: null,
          created_at: now,
          updated_at: now,
        };
        const proj = projects.find((p) => p.id === projectId);
        const act: ActivityItem = {
          id: makeId(),
          project_id: projectId,
          project_title: proj?.title ?? "Project",
          actor_id: user?.id ?? "",
          actor_name: user?.display_name ?? "Organizer",
          action: "created a new survey",
          detail: `${proj?.title ?? "Project"} – ${clean}`,
          kind: "survey",
          created_at: now,
        };
        commitDemo({
          surveys: [survey, ...surveys],
          projects: projects.map((p) =>
            p.id === projectId ? { ...p, surveys_count: p.surveys_count + 1 } : p
          ),
          activities: [act, ...activities],
        });
        return { survey };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { data, error } = await supabase
        .from("surveys")
        .insert({
          project_id: projectId,
          title: clean,
          manual_pin: true,
          draft_questions: qs,
          created_by: user?.id ?? null,
        })
        .select("*")
        .single();
      if (error) return { error: error.message };
      await loadSupabaseData();
      return { survey: data as Survey };
    },
    [mode, projects, surveys, activities, user, commitDemo, loadSupabaseData]
  );

  const updateSurvey = useCallback(
    async (
      surveyId: string,
      updates: Partial<Pick<Survey, "title" | "description" | "status" | "access_mode" | "manual_pin" | "draft_questions">>
    ) => {
      if (mode === "demo") {
        commitDemo({
          surveys: surveys.map((s) =>
            s.id === surveyId ? { ...s, ...updates, updated_at: new Date().toISOString() } : s
          ),
        });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("surveys")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", surveyId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, surveys, commitDemo, loadSupabaseData]
  );

  const duplicateSurvey = useCallback(
    async (surveyId: string) => {
      const source = surveys.find((s) => s.id === surveyId);
      if (!source) return { error: "Survey not found." };
      const res = await createSurvey(source.project_id, `${source.title} (Copy)`);
      if (res.error || !res.survey) return res;
      await updateSurvey(res.survey.id, {
        description: source.description,
        manual_pin: source.manual_pin,
        access_mode: source.access_mode,
        draft_questions: source.draft_questions.map((q) => ({ ...q, id: makeId() })),
      });
      return res;
    },
    [surveys, createSurvey, updateSurvey]
  );

  const publishSurvey = useCallback(
    async (surveyId: string) => {
      const target = surveys.find((s) => s.id === surveyId);
      if (!target) return { error: "Survey not found." };
      if (target.draft_questions.length === 0) {
        return { error: "Add at least one question before publishing." };
      }
      if (mode === "demo") {
        const nextVer = (target.published_version_number ?? 0) + 1;
        const verId = makeId();
        const now = new Date().toISOString();
        const nextSurveys = surveys.map((s) =>
          s.id === surveyId
            ? {
                ...s,
                status: "published" as SurveyStatus,
                published_version_id: verId,
                published_version_number: nextVer,
                published_questions: structuredClone(s.draft_questions),
                updated_at: now,
              }
            : s
        );
        const nextProjects = projects.map((p) =>
          p.id === target.project_id
            ? {
                ...p,
                invite_code: p.invite_code ?? generateHexInvite(),
                status: p.status === "planning" ? ("collecting" as ProjectStatus) : p.status,
              }
            : p
        );
        const proj = projects.find((p) => p.id === target.project_id);
        const act: ActivityItem = {
          id: makeId(),
          project_id: target.project_id,
          project_title: proj?.title ?? "Project",
          actor_id: user?.id ?? "",
          actor_name: user?.display_name ?? "Organizer",
          action: `published survey v${nextVer}`,
          detail: target.title,
          kind: "survey",
          created_at: now,
        };
        commitDemo({
          surveys: nextSurveys,
          projects: nextProjects,
          activities: [act, ...activities],
        });
        return { versionNumber: nextVer };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { data, error } = await supabase.rpc("fl_publish_survey", { p_survey_id: surveyId });
      if (error) return { error: error.message };
      await loadSupabaseData();
      return { versionNumber: data?.version_number as number };
    },
    [surveys, mode, projects, user, activities, commitDemo, loadSupabaseData]
  );

  const trashSurvey = useCallback(
    async (surveyId: string, restore = false) => {
      if (mode === "demo") {
        if (restore) {
          const item = trashedSurveys.find((s) => s.id === surveyId);
          if (!item) return { error: "Trashed survey not found." };
          commitDemo({
            surveys: [{ ...item, trashed_at: null }, ...surveys],
            trashedSurveys: trashedSurveys.filter((s) => s.id !== surveyId),
          });
        } else {
          const item = surveys.find((s) => s.id === surveyId);
          if (!item) return { error: "Survey not found." };
          commitDemo({
            surveys: surveys.filter((s) => s.id !== surveyId),
            trashedSurveys: [{ ...item, trashed_at: new Date().toISOString() }, ...trashedSurveys],
          });
        }
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("surveys")
        .update({ trashed_at: restore ? null : new Date().toISOString() })
        .eq("id", surveyId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, surveys, trashedSurveys, commitDemo, loadSupabaseData]
  );

  // Danger Zone Deletion (Live Impact + Exact Name Confirmation)
  const getDeletionImpact = useCallback(
    async (projectId: string, surveyId?: string | null): Promise<{ impact?: DeletionImpact; error?: string }> => {
      if (mode === "demo") {
        const proj = [...projects, ...trashedProjects].find((p) => p.id === projectId);
        if (!proj) return { error: "Project not found." };
        if (surveyId) {
          const surv = [...surveys, ...trashedSurveys].find((s) => s.id === surveyId);
          if (!surv) return { error: "Survey not found." };
          const affectedSubs = submissions.filter((r) => r.survey_id === surveyId);
          return {
            impact: {
              title: surv.title,
              surveys: 1,
              submissions: affectedSubs.length,
              sessions: trafficSessions.filter((t) => t.survey_id === surveyId).length,
              photos: affectedSubs.reduce((acc, r) => acc + Object.keys(r.photos ?? {}).length, 0),
              audio_clips: affectedSubs.reduce((acc, r) => acc + Object.keys(r.clips ?? {}).length, 0),
            },
          };
        }
        const affectedSurveys = [...surveys, ...trashedSurveys].filter((s) => s.project_id === projectId);
        const affectedSubs = submissions.filter((r) => r.project_id === projectId);
        return {
          impact: {
            title: proj.title,
            surveys: affectedSurveys.length,
            submissions: affectedSubs.length,
            sessions: trafficSessions.filter((t) => t.project_id === projectId).length,
            photos: affectedSubs.reduce((acc, r) => acc + Object.keys(r.photos ?? {}).length, 0),
            audio_clips: affectedSubs.reduce((acc, r) => acc + Object.keys(r.clips ?? {}).length, 0),
          },
        };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { data, error } = await supabase.rpc("fl_deletion_impact", {
        p_project_id: projectId,
        p_survey_id: surveyId ?? null,
      });
      if (error) return { error: error.message };
      return { impact: data as DeletionImpact };
    },
    [mode, projects, trashedProjects, surveys, trashedSurveys, submissions, trafficSessions]
  );

  const deletePermanently = useCallback(
    async (projectId: string, confirmationName: string, surveyId?: string | null) => {
      if (mode === "demo") {
        if (surveyId) {
          const target = [...surveys, ...trashedSurveys].find((s) => s.id === surveyId);
          if (!target) return { error: "Survey not found." };
          if (target.title !== confirmationName) return { error: "Confirmation name does not match exactly." };
          const nextSurveys = surveys.filter((s) => s.id !== surveyId);
          const nextTrashedSurveys = trashedSurveys.filter((s) => s.id !== surveyId);
          const nextSubs = submissions.filter((r) => r.survey_id !== surveyId);
          const nextTraffic = trafficSessions.filter((t) => t.survey_id !== surveyId);
          commitDemo({
            surveys: nextSurveys,
            trashedSurveys: nextTrashedSurveys,
            submissions: nextSubs,
            trafficSessions: nextTraffic,
            projects: projects.map((p) =>
              p.id === projectId
                ? {
                    ...p,
                    surveys_count: nextSurveys.filter((s) => s.project_id === projectId).length,
                    submissions_count: nextSubs.filter((r) => r.project_id === projectId).length,
                  }
                : p
            ),
          });
          return {};
        } else {
          const target = [...projects, ...trashedProjects].find((p) => p.id === projectId);
          if (!target) return { error: "Project not found." };
          if (target.title !== confirmationName) return { error: "Confirmation name does not match exactly." };
          commitDemo({
            projects: projects.filter((p) => p.id !== projectId),
            trashedProjects: trashedProjects.filter((p) => p.id !== projectId),
            surveys: surveys.filter((s) => s.project_id !== projectId),
            trashedSurveys: trashedSurveys.filter((s) => s.project_id !== projectId),
            submissions: submissions.filter((r) => r.project_id !== projectId),
            members: members.filter((m) => m.project_id !== projectId),
            trafficSessions: trafficSessions.filter((t) => t.project_id !== projectId),
            activities: activities.filter((a) => a.project_id !== projectId),
          });
          return {};
        }
      }

      const resp = await fetch("/api/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, surveyId: surveyId ?? null, confirmationName }),
      });
      const json = await resp.json();
      if (!resp.ok) return { error: json.error ?? "Permanent deletion failed." };
      await loadSupabaseData();
      return {};
    },
    [
      mode,
      projects,
      trashedProjects,
      surveys,
      trashedSurveys,
      submissions,
      members,
      trafficSessions,
      activities,
      commitDemo,
      loadSupabaseData,
    ]
  );

  // Team Management
  const addTeamMember = useCallback(
    async (projectId: string, displayName: string, email: string, role: ProjectRole) => {
      if (mode === "demo") {
        const now = new Date().toISOString();
        const mem: ProjectMember = {
          project_id: projectId,
          user_id: makeId(),
          role,
          display_name: displayName.trim(),
          email: email.trim(),
          revoked: false,
          submissions_count: 0,
          joined_at: now,
        };
        commitDemo({
          members: [mem, ...members],
          projects: projects.map((p) =>
            p.id === projectId ? { ...p, members_count: p.members_count + 1 } : p
          ),
        });
        return {};
      }
      return { error: "Share the project invite code or QR link for new members to join securely." };
    },
    [mode, members, projects, commitDemo]
  );

  const updateMemberRole = useCallback(
    async (projectId: string, userId: string, role: ProjectRole) => {
      if (mode === "demo") {
        commitDemo({
          members: members.map((m) =>
            m.project_id === projectId && m.user_id === userId ? { ...m, role } : m
          ),
        });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("project_members")
        .update({ role, updated_at: new Date().toISOString() })
        .eq("project_id", projectId)
        .eq("user_id", userId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, members, commitDemo, loadSupabaseData]
  );

  const revokeMember = useCallback(
    async (projectId: string, userId: string, revoke = true) => {
      if (mode === "demo") {
        commitDemo({
          members: members.map((m) =>
            m.project_id === projectId && m.user_id === userId ? { ...m, revoked: revoke } : m
          ),
        });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("project_members")
        .update({ revoked: revoke, updated_at: new Date().toISOString() })
        .eq("project_id", projectId)
        .eq("user_id", userId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, members, commitDemo, loadSupabaseData]
  );

  // Offline Drafts & Idempotent Sync Engine
  const saveDraft = useCallback(
    async (draft: LocalDraft) => {
      const updated = { ...draft, updated_at: new Date().toISOString() };
      await saveLocalDraft(updated);
      await refreshDrafts(user?.id);
    },
    [refreshDrafts, user?.id]
  );

  const removeDraft = useCallback(
    async (draftId: string) => {
      const existing = localDrafts.find((d) => d.id === draftId);
      if (existing) {
        for (const pid of Object.keys(existing.photos)) {
          await deletePhotoBlob(pid).catch(() => {});
        }
        for (const cid of Object.values(existing.clips)) {
          await deleteAudioClipBlob(cid).catch(() => {});
        }
      }
      await deleteLocalDraft(draftId);
      await refreshDrafts(user?.id);
    },
    [localDrafts, refreshDrafts, user?.id]
  );

  const syncNow = useCallback(async () => {
    if (syncingRef.current || !user) return { synced: 0, failed: 0 };
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return { synced: 0, failed: 0 };
    }
    syncingRef.current = true;
    setSyncing(true);
    let synced = 0;
    let failed = 0;

    try {
      const drafts = await listLocalDrafts(user.id);
      const pending = drafts.filter((d) => d.state === "waiting" || d.state === "attention");

      for (const draft of pending) {
        const markSyncing: LocalDraft = { ...draft, state: "syncing", error: null };
        await saveLocalDraft(markSyncing);
        await refreshDrafts(user.id);

        try {
          if (mode === "demo") {
            // Idempotency check by stable submission UUID
            const alreadyExists = submissions.some((s) => s.id === draft.id);
            if (!alreadyExists) {
              const proj = projects.find((p) => p.id === draft.project_id);
              const hideLoc =
                Boolean(proj?.hide_interview_locations) &&
                draft.questions[0]?.type === "consent";
              const safeAnswers = { ...draft.answers };
              if (hideLoc) {
                for (const q of draft.questions) {
                  if (q.type === "gps" || q.type === "geometry") {
                    delete safeAnswers[q.id];
                  }
                }
              }
              const newRecord: SubmissionRecord = {
                id: draft.id,
                project_id: draft.project_id,
                project_title: draft.project_title,
                survey_id: draft.survey_id,
                survey_title: draft.survey_title,
                version_id: draft.version_id,
                version_number: draft.version_number,
                collector_id: user.id,
                collector_name: user.display_name,
                captured_at: draft.captured_at,
                answers: safeAnswers,
                questions: draft.questions,
                clips: draft.clips,
                photos: draft.photos,
                review_status: "submitted",
                location_hidden: hideLoc,
              };
              const act: ActivityItem = {
                id: makeId(),
                project_id: draft.project_id,
                project_title: draft.project_title,
                actor_id: user.id,
                actor_name: user.display_name,
                action: "submitted a response",
                detail: draft.survey_title,
                kind: "submission",
                created_at: new Date().toISOString(),
              };
              commitDemo({
                submissions: [newRecord, ...submissions],
                projects: projects.map((p) =>
                  p.id === draft.project_id
                    ? { ...p, submissions_count: p.submissions_count + 1, updated_at: new Date().toISOString() }
                    : p
                ),
                surveys: surveys.map((s) =>
                  s.id === draft.survey_id
                    ? { ...s, submissions_count: s.submissions_count + 1 }
                    : s
                ),
                activities: [act, ...activities],
              });
            }
            await saveLocalDraft({ ...draft, state: "synced", error: null, updated_at: new Date().toISOString() });
            synced++;
          } else {
            const supabase = getSupabaseBrowserClient();
            if (!supabase) throw new Error("Backend unconfigured.");
            const photoIds = Object.keys(draft.photos);
            const { error: stageErr } = await supabase.rpc("fl_stage_submission", {
              p_submission_id: draft.id,
              p_project_id: draft.project_id,
              p_survey_id: draft.survey_id,
              p_version_id: draft.version_id,
              p_captured_at: draft.captured_at,
              p_answers: draft.answers,
              p_photo_ids: photoIds,
              p_clips: draft.clips,
            });
            if (stageErr) throw new Error(stageErr.message);

            // Upload photos
            for (const photoId of photoIds) {
              const blob = await getPhotoBlob(photoId);
              if (!blob) throw new Error("A queued photo is missing from device storage.");
              const path = `${draft.project_id}/${user.id}/${draft.id}/${photoId}.jpg`;
              const { error: upErr } = await supabase.storage
                .from("fieldly-photos")
                .upload(path, blob, { contentType: "image/jpeg", upsert: false });
              if (upErr && !upErr.message.includes("already exists")) {
                throw new Error(`Photo upload failed: ${upErr.message}`);
              }
            }

            // Upload private interview audio clips
            for (const clipId of Object.values(draft.clips)) {
              const blob = await getAudioClipBlob(clipId);
              if (!blob) throw new Error("An interview recording is missing from device storage.");
              const path = `${draft.project_id}/${user.id}/${draft.id}/${clipId}.wav`;
              const { error: upErr } = await supabase.storage
                .from("fieldly-interviews")
                .upload(path, blob, { contentType: "audio/wav", upsert: false });
              if (upErr && !upErr.message.includes("already exists")) {
                throw new Error(`Audio upload failed: ${upErr.message}`);
              }
            }

            const { data: done, error: finishErr } = await supabase.rpc("fl_finish_submission", {
              p_submission_id: draft.id,
            });
            if (finishErr) throw new Error(finishErr.message);
            if (!done) throw new Error("Waiting for attachment confirmation.");

            await saveLocalDraft({ ...draft, state: "synced", error: null, updated_at: new Date().toISOString() });
            synced++;
          }
        } catch (err) {
          failed++;
          await saveLocalDraft({
            ...draft,
            state: "attention",
            error: err instanceof Error ? err.message : "Sync failed. Draft preserved on device.",
            updated_at: new Date().toISOString(),
          });
        }
      }

      if (synced > 0 && mode === "supabase") {
        await loadSupabaseData();
      }
      await refreshDrafts(user.id);
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }

    return { synced, failed };
  }, [user, mode, submissions, projects, surveys, activities, commitDemo, refreshDrafts, loadSupabaseData]);

  const queueDraftForSync = useCallback(
    async (draft: LocalDraft) => {
      const queued: LocalDraft = {
        ...draft,
        state: "waiting",
        error: null,
        updated_at: new Date().toISOString(),
      };
      await saveLocalDraft(queued);
      await refreshDrafts(user?.id);
      if (typeof navigator === "undefined" || navigator.onLine) {
        void syncNow();
      }
    },
    [refreshDrafts, user?.id, syncNow]
  );

  // Auto-sync when coming back online
  useEffect(() => {
    if (isOnline && user && localDrafts.some((d) => d.state === "waiting")) {
      void syncNow();
    }
  }, [isOnline, user, localDrafts, syncNow]);

  // Submission Review & Delete
  const updateSubmissionReview = useCallback(
    async (submissionId: string, reviewStatus: SubmissionReviewStatus, reviewNotes?: string) => {
      if (mode === "demo") {
        const nextSubs = submissions.map((s) =>
          s.id === submissionId
            ? { ...s, review_status: reviewStatus, review_notes: reviewNotes ?? s.review_notes }
            : s
        );
        commitDemo({
          submissions: nextSubs,
          projects: projects.map((p) => ({
            ...p,
            verified_count: nextSubs.filter(
              (s) => s.project_id === p.id && s.review_status === "verified"
            ).length,
          })),
        });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("submissions")
        .update({
          review_status: reviewStatus,
          ...(reviewNotes !== undefined ? { review_notes: reviewNotes } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", submissionId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, submissions, projects, commitDemo, loadSupabaseData]
  );

  const deleteSubmission = useCallback(
    async (submissionId: string) => {
      if (mode === "demo") {
        const target = submissions.find((s) => s.id === submissionId);
        const nextSubs = submissions.filter((s) => s.id !== submissionId);
        commitDemo({
          submissions: nextSubs,
          projects: projects.map((p) =>
            target && p.id === target.project_id
              ? { ...p, submissions_count: Math.max(0, p.submissions_count - 1) }
              : p
          ),
        });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase.from("submissions").delete().eq("id", submissionId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, submissions, projects, commitDemo, loadSupabaseData]
  );

  // Shared Traffic Count Sessions
  const createTrafficSession = useCallback(
    async (input: {
      projectId: string;
      surveyId: string;
      site: string;
      seconds: number;
      directions: string[];
      comparison: boolean;
      teams: { name: string; direction: string | null; comparison: boolean }[];
    }) => {
      const survey = surveys.find((s) => s.id === input.surveyId);
      const trafficQ = survey?.published_questions.find((q) => q.type === "traffic");
      const categories = trafficQ?.options ?? ["Cars", "Motorcycles", "Three-wheelers", "Buses", "Trucks", "Bicycles", "Pedestrians"];
      const sessionId = makeId();
      const now = new Date().toISOString();

      if (mode === "demo") {
        const session: TrafficSession = {
          id: sessionId,
          project_id: input.projectId,
          survey_id: input.surveyId,
          version_id: survey?.published_version_id ?? makeId(),
          site: input.site.trim(),
          gps: null,
          categories,
          directions: input.directions,
          seconds: input.seconds,
          comparison: input.comparison,
          created_at: now,
          starts_at: null,
          ends_at: null,
          teams: input.teams.map((t) => ({
            id: makeId(),
            session_id: sessionId,
            name: t.name.trim(),
            direction: t.direction,
            comparison: t.comparison,
            claimed: false,
            mine: false,
            ready: false,
            joined_at: null,
            last_seen: null,
            revision: 0,
            report: null,
            reported_at: null,
          })),
        };
        commitDemo({ trafficSessions: [session, ...trafficSessions] });
        return { session };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { data: created, error } = await supabase
        .from("traffic_sessions")
        .insert({
          project_id: input.projectId,
          survey_id: input.surveyId,
          version_id: survey?.published_version_id,
          site: input.site.trim(),
          categories,
          directions: input.directions,
          seconds: input.seconds,
          comparison: input.comparison,
          created_by: user?.id ?? null,
        })
        .select("*")
        .single();
      if (error || !created) return { error: error?.message ?? "Failed to create session." };
      await supabase.from("traffic_teams").insert(
        input.teams.map((t) => ({
          session_id: created.id,
          name: t.name.trim(),
          direction: t.direction,
          comparison: t.comparison,
        }))
      );
      await loadSupabaseData();
      return { session: created as TrafficSession };
    },
    [surveys, mode, trafficSessions, user?.id, commitDemo, loadSupabaseData]
  );

  const claimTrafficTeam = useCallback(
    async (sessionId: string, teamId: string) => {
      if (mode === "demo") {
        const now = new Date().toISOString();
        commitDemo({
          trafficSessions: trafficSessions.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  teams: s.teams.map((t) =>
                    t.id === teamId
                      ? { ...t, claimed: true, mine: true, joined_at: now, last_seen: now }
                      : t
                  ),
                }
          ),
        });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !user) return { error: "Authentication required." };
      const { error } = await supabase
        .from("traffic_teams")
        .update({
          actor_id: user.id,
          device_id: makeId(),
          joined_at: new Date().toISOString(),
          last_seen: new Date().toISOString(),
        })
        .eq("id", teamId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, trafficSessions, user, commitDemo, loadSupabaseData]
  );

  const markTrafficReady = useCallback(
    async (sessionId: string, teamId: string) => {
      if (mode === "demo") {
        commitDemo({
          trafficSessions: trafficSessions.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  teams: s.teams.map((t) => (t.id === teamId ? { ...t, ready: true } : t)),
                }
          ),
        });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("traffic_teams")
        .update({ ready: true, last_seen: new Date().toISOString() })
        .eq("id", teamId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, trafficSessions, commitDemo, loadSupabaseData]
  );

  const startTrafficSession = useCallback(
    async (sessionId: string) => {
      const target = trafficSessions.find((s) => s.id === sessionId);
      if (!target) return { error: "Session not found." };
      const startMs = Date.now() + 3000; // Shared 3-second countdown
      const startsAt = new Date(startMs).toISOString();
      const endsAt = new Date(startMs + target.seconds * 1000).toISOString();

      if (mode === "demo") {
        commitDemo({
          trafficSessions: trafficSessions.map((s) =>
            s.id === sessionId ? { ...s, starts_at: startsAt, ends_at: endsAt } : s
          ),
        });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("traffic_sessions")
        .update({ starts_at: startsAt, ends_at: endsAt })
        .eq("id", sessionId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [trafficSessions, mode, commitDemo, loadSupabaseData]
  );

  const submitTrafficReport = useCallback(
    async (
      sessionId: string,
      teamId: string,
      counts: Record<string, Record<string, number>>,
      startedAt: string,
      endedAt: string,
      isFinal: boolean
    ) => {
      const report = { started_at: startedAt, ended_at: endedAt, counts, final: isFinal };
      const now = new Date().toISOString();
      if (mode === "demo") {
        commitDemo({
          trafficSessions: trafficSessions.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  teams: s.teams.map((t) =>
                    t.id === teamId
                      ? { ...t, revision: t.revision + 1, report, reported_at: now }
                      : t
                  ),
                }
          ),
        });
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase not configured." };
      const { error } = await supabase
        .from("traffic_teams")
        .update({ report, reported_at: now, last_seen: now })
        .eq("id", teamId);
      if (error) return { error: error.message };
      await loadSupabaseData();
      return {};
    },
    [mode, trafficSessions, commitDemo, loadSupabaseData]
  );

  // Live Team Location Sharing
  const shareLiveLocation = useCallback(
    async (projectId: string, lat: number, lon: number, accuracy: number) => {
      if (!user) return;
      const entry: LiveTeamLocation = {
        user_id: user.id,
        name: user.display_name,
        avatar_path: user.avatar_path,
        lat,
        lon,
        accuracy_m: accuracy,
        updated_at: new Date().toISOString(),
      };
      if (mode === "demo") {
        commitDemo({
          liveLocations: [entry, ...liveLocations.filter((l) => l.user_id !== user.id)],
        });
        return;
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;
      await supabase.rpc("fl_share_location", {
        p_project_id: projectId,
        p_session_id: makeId(),
        p_lat: lat,
        p_lon: lon,
        p_accuracy_m: accuracy,
      });
      const { data } = await supabase.rpc("fl_team_locations", { p_project_id: projectId });
      if (Array.isArray(data)) setLiveLocations(data as LiveTeamLocation[]);
    },
    [user, mode, liveLocations, commitDemo]
  );

  const stopLiveLocation = useCallback(
    async (projectId: string) => {
      if (!user) return;
      if (mode === "demo") {
        commitDemo({
          liveLocations: liveLocations.filter((l) => l.user_id !== user.id),
        });
        return;
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;
      await supabase.rpc("fl_stop_location", { p_project_id: projectId });
      setLiveLocations((prev) => prev.filter((l) => l.user_id !== user.id));
    },
    [user, mode, liveLocations, commitDemo]
  );

  const refreshData = useCallback(async () => {
    if (mode === "supabase") {
      await loadSupabaseData();
    } else if (mode === "demo") {
      await refreshDrafts(user?.id);
    }
  }, [mode, loadSupabaseData, refreshDrafts, user?.id]);

  const value = useMemo<FieldlyContextValue>(
    () => ({
      mode,
      supabaseConfigured,
      loading,
      isOnline,
      syncing,
      user,
      projects,
      trashedProjects,
      surveys,
      trashedSurveys,
      members,
      submissions,
      trafficSessions,
      liveLocations,
      activities,
      localDrafts,
      searchQuery,
      setSearchQuery,
      appearance,
      setAppearance,
      enterDemoWorkspace,
      exitDemoWorkspace,
      signInWithEmail,
      registerWithEmail,
      resendConfirmationEmail,
      signInWithGoogle,
      sendPasswordReset,
      updatePassword,
      signOut,
      joinProjectWithCode,
      updateProfile,
      uploadAvatar,
      removeAvatar,
      refreshAvatarUrl,
      createProject,
      updateProject,
      duplicateProject,
      rotateInviteCode,
      trashProject,
      createSurvey,
      updateSurvey,
      duplicateSurvey,
      publishSurvey,
      trashSurvey,
      getDeletionImpact,
      deletePermanently,
      addTeamMember,
      updateMemberRole,
      revokeMember,
      saveDraft,
      queueDraftForSync,
      removeDraft,
      syncNow,
      updateSubmissionReview,
      deleteSubmission,
      createTrafficSession,
      claimTrafficTeam,
      markTrafficReady,
      startTrafficSession,
      submitTrafficReport,
      shareLiveLocation,
      stopLiveLocation,
      refreshData,
    }),
    [
      mode,
      supabaseConfigured,
      loading,
      isOnline,
      syncing,
      user,
      projects,
      trashedProjects,
      surveys,
      trashedSurveys,
      members,
      submissions,
      trafficSessions,
      liveLocations,
      activities,
      localDrafts,
      searchQuery,
      appearance,
      setAppearance,
      enterDemoWorkspace,
      exitDemoWorkspace,
      signInWithEmail,
      registerWithEmail,
      resendConfirmationEmail,
      signInWithGoogle,
      sendPasswordReset,
      updatePassword,
      signOut,
      joinProjectWithCode,
      updateProfile,
      uploadAvatar,
      removeAvatar,
      refreshAvatarUrl,
      createProject,
      updateProject,
      duplicateProject,
      rotateInviteCode,
      trashProject,
      createSurvey,
      updateSurvey,
      duplicateSurvey,
      publishSurvey,
      trashSurvey,
      getDeletionImpact,
      deletePermanently,
      addTeamMember,
      updateMemberRole,
      revokeMember,
      saveDraft,
      queueDraftForSync,
      removeDraft,
      syncNow,
      updateSubmissionReview,
      deleteSubmission,
      createTrafficSession,
      claimTrafficTeam,
      markTrafficReady,
      startTrafficSession,
      submitTrafficReport,
      shareLiveLocation,
      stopLiveLocation,
      refreshData,
    ]
  );

  return <FieldlyContext.Provider value={value}>{children}</FieldlyContext.Provider>;
}

export function useFieldly() {
  const ctx = useContext(FieldlyContext);
  if (!ctx) throw new Error("useFieldly must be used within FieldlyProvider.");
  return ctx;
}
