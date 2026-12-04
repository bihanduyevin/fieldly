export type ProjectRole = "owner" | "admin" | "manager" | "collector" | "viewer";

export type ProjectStatus = "planning" | "collecting" | "in_progress" | "completed" | "archived";

export type SurveyStatus = "draft" | "published" | "closed";

export type SurveyAccessMode = "team" | "invite" | "public";

export type SubmissionReviewStatus = "submitted" | "verified" | "flagged" | "needs_review";

export type SyncState = "draft" | "waiting" | "syncing" | "synced" | "attention";

export type QuestionType =
  | "short"
  | "long"
  | "number"
  | "single"
  | "multi"
  | "yesno"
  | "date"
  | "gps"
  | "geometry"
  | "photo"
  | "consent"
  | "noise"
  | "traffic";

export const QUESTION_TYPES: Record<QuestionType, { label: string; description: string }> = {
  short: { label: "Short text", description: "Single-line response (up to 300 chars)" },
  long: { label: "Long text", description: "Multi-line notes or narrative (up to 8,000 chars)" },
  number: { label: "Number", description: "Numeric count or measurement" },
  single: { label: "Single choice", description: "Select one option from a list" },
  multi: { label: "Multiple choice", description: "Select one or more options" },
  yesno: { label: "Yes / No", description: "Simple boolean choice" },
  date: { label: "Date", description: "Calendar date selection" },
  gps: { label: "Location (GPS / Pin)", description: "Device GPS with accuracy or manual map pin" },
  geometry: { label: "Spatial Geometry", description: "Point, LineString, or Polygon on map" },
  photo: { label: "Photo", description: "EXIF-stripped JPEG capture or upload" },
  consent: { label: "Interview consent", description: "Required first question; gates interview & audio recording" },
  noise: { label: "Noise measurement", description: "Uncalibrated phone dBFS or external dB(A) meter" },
  traffic: { label: "Traffic counter", description: "Directional multi-category live vehicle/pedestrian tally" },
};

export interface ConditionalRule {
  questionId: string;
  operator: "equals" | "not_equals" | "contains" | "is_true" | "is_false";
  value?: string;
}

export interface QuestionValidation {
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

export interface SurveyQuestion {
  id: string;
  type: QuestionType;
  label: string;
  description?: string;
  helpText?: string;
  section?: string;
  required: boolean;
  options?: string[];
  defaultValue?: unknown;
  validation?: QuestionValidation;
  condition?: ConditionalRule;
  geometryMode?: "point" | "line" | "polygon";
}

export interface GpsAnswer {
  lat: number;
  lon: number;
  accuracy_m?: number;
  method: "gps" | "manual_pin";
  timestamp: string;
}

export interface GeometryAnswer {
  type: "Point" | "LineString" | "Polygon";
  coordinates: number[] | number[][] | number[][][];
  timestamp: string;
}

export interface NoiseAnswer {
  value: number;
  duration_s: number;
  device_model: string;
  method: "microphone_relative" | "external_meter";
  units: "dBFS" | "dB(A)";
  calibration: "uncalibrated" | "operator_reported" | "unknown";
  source?: string;
}

export interface TrafficAnswer {
  started_at: string;
  ended_at: string;
  active_ms: number;
  counts: Record<string, Record<string, number>>;
}

export interface TrafficSummary extends TrafficAnswer {
  active_seconds: number;
  counts_by_category: Record<string, number>;
  totals_by_direction: Record<string, number>;
  total: number;
}

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
  avatar_url?: string | null;
  appearance: "light" | "dark" | "system";
  google_linked?: boolean;
  has_password?: boolean;
  auth_providers?: string[];
  is_anonymous?: boolean;
}

export interface ProjectMember {
  project_id: string;
  user_id: string;
  role: ProjectRole;
  display_name: string;
  email?: string;
  bio?: string;
  avatar_path?: string | null;
  revoked: boolean;
  submissions_count: number;
  joined_at: string;
}

export interface SurveyVersion {
  id: string;
  project_id: string;
  survey_id: string;
  version_number: number;
  questions: SurveyQuestion[];
  manual_pin: boolean;
  created_at: string;
}

export interface Survey {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: SurveyStatus;
  access_mode: SurveyAccessMode;
  manual_pin: boolean;
  draft_questions: SurveyQuestion[];
  published_version_id: string | null;
  published_version_number: number | null;
  published_questions: SurveyQuestion[];
  submissions_count: number;
  trashed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: "mobility" | "spaces" | "coastal" | "buildings" | "environment" | "general";
  status: ProjectStatus;
  target_submissions: number;
  cover_path: string | null;
  hide_interview_locations: boolean;
  offline_bounds: [number, number, number, number] | null;
  invite_code: string | null;
  trashed_at: string | null;
  role: ProjectRole;
  surveys_count: number;
  submissions_count: number;
  verified_count: number;
  members_count: number;
  created_at: string;
  updated_at: string;
}

export interface SubmissionRecord {
  id: string;
  project_id: string;
  project_title?: string;
  survey_id: string;
  survey_title: string;
  version_id: string;
  version_number: number;
  collector_id: string;
  collector_name: string;
  collector_avatar?: string | null;
  captured_at: string;
  answers: Record<string, unknown>;
  questions: SurveyQuestion[];
  clips: Record<string, string>; // questionId -> clipId (only visible to collector & owner/admin)
  photos: Record<string, string>; // photoId -> storagePath or objectUrl
  review_status: SubmissionReviewStatus;
  review_notes?: string;
  location_hidden?: boolean;
  traffic_session?: {
    session_id: string;
    site: string;
    team_id: string;
    team: string;
    direction: string | null;
    comparison: boolean;
    planned_seconds: number;
    session_start: string | null;
    session_end: string | null;
    reported: boolean;
    report: {
      started_at: string;
      ended_at: string;
      counts: Record<string, Record<string, number>>;
      final: boolean;
    } | null;
  };
}

export interface LocalDraft {
  id: string; // stable client-generated UUID prevents duplicates
  owner_id: string;
  project_id: string;
  project_title: string;
  survey_id: string;
  survey_title: string;
  version_id: string;
  version_number: number;
  manual_pin: boolean;
  questions: SurveyQuestion[];
  answers: Record<string, unknown>;
  traffic_local: Record<string, { direction: string; directions: string[]; history: [string, string][] }>;
  photos: Record<string, string>; // photoId -> filename
  clips: Record<string, string>; // questionId -> clipId
  state: SyncState;
  error: string | null;
  captured_at: string;
  updated_at: string;
}

export interface TrafficSessionTeam {
  id: string;
  session_id: string;
  name: string;
  direction: string | null;
  comparison: boolean;
  claimed: boolean;
  mine: boolean;
  ready: boolean;
  joined_at: string | null;
  last_seen: string | null;
  revision: number;
  report: {
    started_at: string;
    ended_at: string;
    counts: Record<string, Record<string, number>>;
    final: boolean;
  } | null;
  reported_at: string | null;
}

export interface TrafficSession {
  id: string;
  project_id: string;
  survey_id: string;
  version_id: string;
  site: string;
  gps: GpsAnswer | null;
  categories: string[];
  directions: string[];
  seconds: number;
  comparison: boolean;
  created_at: string;
  starts_at: string | null;
  ends_at: string | null;
  teams: TrafficSessionTeam[];
}

export interface LiveTeamLocation {
  user_id: string;
  name: string;
  avatar_path?: string | null;
  lat: number;
  lon: number;
  accuracy_m: number;
  updated_at: string;
}

export interface ActivityItem {
  id: string;
  project_id: string;
  project_title: string;
  actor_id: string;
  actor_name: string;
  action: string;
  detail: string;
  kind: "survey" | "submission" | "map" | "team" | "project";
  created_at: string;
}

export interface DeletionImpact {
  title: string;
  surveys: number;
  submissions: number;
  sessions: number;
  photos: number;
  audio_clips: number;
}

export const TRAFFIC_CATEGORIES = [
  "Cars",
  "Motorcycles",
  "Three-wheelers",
  "Buses",
  "Trucks",
  "Bicycles",
  "Pedestrians",
];

export const DEFAULT_TRAFFIC_MOVEMENTS = ["Into town centre", "Out of town centre"];

export const TRAFFIC_DIRECTIONS = [
  "Northbound",
  "Southbound",
  "Eastbound",
  "Westbound",
  "Other",
];

export const SURVEY_TEMPLATES = [
  "Building Survey",
  "Land Use Survey",
  "Interviews",
  "Traffic Survey",
  "Campus Noise Survey",
  "Urban Mobility Survey",
  "Blank survey",
] as const;

export type SurveyTemplateName = (typeof SURVEY_TEMPLATES)[number];

export function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function createQuestion(
  type: QuestionType,
  label: string,
  extra: Partial<Omit<SurveyQuestion, "id" | "type" | "label">> = {}
): SurveyQuestion {
  return {
    id: makeId(),
    type,
    label,
    required: type === "consent" ? true : Boolean(extra.required),
    ...extra,
  };
}

export function getTemplateQuestions(name: string): SurveyQuestion[] {
  switch (name) {
    case "Traffic Survey":
      return [
        createQuestion("traffic", "Traffic count", {
          required: true,
          options: [...TRAFFIC_CATEGORIES],
          helpText: "Start the timer, choose the travel direction, and tap each category as vehicles pass.",
        }),
        createQuestion("short", "Road or junction name", { required: true }),
        createQuestion("gps", "Counting location"),
        createQuestion("long", "Notes"),
      ];
    case "Building Survey":
      return [
        createQuestion("short", "Building name or ID", { required: true }),
        createQuestion("number", "Number of storeys", { validation: { min: 1, max: 200 } }),
        createQuestion("single", "Building condition", { options: ["Good", "Fair", "Poor"] }),
        createQuestion("gps", "Building location"),
        createQuestion("photo", "Building photo"),
        createQuestion("long", "Observations"),
      ];
    case "Land Use Survey":
      return [
        createQuestion("single", "Primary land use", {
          required: true,
          options: [
            "Residential",
            "Commercial",
            "Industrial",
            "Institutional",
            "Open space",
            "Mixed",
            "Other",
          ],
        }),
        createQuestion("geometry", "Parcel or site boundary", { geometryMode: "polygon" }),
        createQuestion("gps", "Site location"),
        createQuestion("photo", "Site photo"),
        createQuestion("long", "Observations"),
      ];
    case "Campus Noise Survey":
      return [
        createQuestion("gps", "Measurement location", { required: true }),
        createQuestion("noise", "Sound level at this point", {
          required: true,
          helpText: "Use phone relative dBFS (uncalibrated) or enter a calibrated external dB(A) meter reading.",
        }),
        createQuestion("single", "Primary sound source", {
          options: ["Traffic", "People", "Construction", "Other"],
        }),
        createQuestion("long", "Field observations"),
        createQuestion("photo", "Photo of the surroundings"),
      ];
    case "Interviews":
    case "Community Interview":
      return [
        createQuestion("consent", "Does the participant agree to this interview?", {
          required: true,
          helpText: "If declined, remaining questions are hidden and only the consent decision is submitted.",
        }),
        createQuestion("long", "What would you improve in this area?", {
          required: true,
          helpText: "You may type the answer or record a private audio clip (up to 90s) after confirming recording consent.",
        }),
        createQuestion("long", "Additional observations"),
        createQuestion("gps", "Interview location", {
          helpText: "Protected automatically when 'Hide interview locations' is enabled in project settings.",
        }),
      ];
    case "Urban Mobility Survey":
      return [
        createQuestion("single", "How do you travel here?", {
          required: true,
          options: ["Walk", "Bicycle", "Public transport", "Car"],
        }),
        createQuestion("multi", "Which mobility challenges affect this corridor?", {
          options: ["Sidewalk quality", "Crossing safety", "Transit frequency", "Shade & lighting", "Parking"],
        }),
        createQuestion("gps", "Survey location", { required: true }),
        createQuestion("photo", "Add a photo"),
        createQuestion("long", "Field observations"),
      ];
    default:
      return [];
  }
}

export function normalizeInviteCode(raw: string): string | null {
  const trimmed = raw.trim();
  let extracted = trimmed;
  try {
    if (trimmed.includes("://")) {
      const url = new URL(trimmed);
      if ((url.protocol === "geocrew:" || url.protocol === "fieldly:") && url.hostname === "join") {
        extracted = url.pathname.replace(/^\/+/, "");
      } else if (url.searchParams.get("join")) {
        extracted = url.searchParams.get("join")!;
      } else if (url.searchParams.get("code")) {
        extracted = url.searchParams.get("code")!;
      }
    }
  } catch {
    // plain code string
  }
  const normalized = extracted.replace(/[\s-]/g, "").toUpperCase();
  return /^[A-F0-9]{32}$/.test(normalized) ? normalized : null;
}

export function isInterviewSurvey(questions: SurveyQuestion[]): boolean {
  return questions.length > 0 && questions[0].type === "consent";
}

export function isTrafficSurvey(questions: SurveyQuestion[]): boolean {
  return questions.some((q) => q.type === "traffic");
}

export function acceptsAudioClip(q: SurveyQuestion): boolean {
  return q.type === "short" || q.type === "long";
}

export function isQuestionVisible(
  q: SurveyQuestion,
  allQuestions: SurveyQuestion[],
  answers: Record<string, unknown>
): boolean {
  // Consent gating: if first question is consent and not explicitly true, only show consent question
  if (allQuestions.length > 0 && allQuestions[0].type === "consent") {
    if (q.id === allQuestions[0].id) return true;
    if (answers[allQuestions[0].id] !== true) return false;
  }

  if (!q.condition) return true;
  const targetVal = answers[q.condition.questionId];
  switch (q.condition.operator) {
    case "equals":
      return String(targetVal ?? "") === String(q.condition.value ?? "");
    case "not_equals":
      return String(targetVal ?? "") !== String(q.condition.value ?? "");
    case "contains":
      if (Array.isArray(targetVal)) {
        return targetVal.includes(q.condition.value ?? "");
      }
      return String(targetVal ?? "").toLowerCase().includes(String(q.condition.value ?? "").toLowerCase());
    case "is_true":
      return targetVal === true;
    case "is_false":
      return targetVal === false;
    default:
      return true;
  }
}

export function getVisibleQuestions(
  questions: SurveyQuestion[],
  answers: Record<string, unknown>
): SurveyQuestion[] {
  return questions.filter((q) => isQuestionVisible(q, questions, answers));
}

export function validateDraftAnswers(
  questions: SurveyQuestion[],
  answers: Record<string, unknown>,
  photos: Record<string, string>,
  clips: Record<string, string>
): Record<string, string> {
  const errors: Record<string, string> = {};
  const visible = getVisibleQuestions(questions, answers);
  const canRecord = isInterviewSurvey(questions) && answers[questions[0].id] === true;

  for (const q of visible) {
    const val = answers[q.id];
    const hasClip = canRecord && acceptsAudioClip(q) && Boolean(clips[q.id]);

    if (q.required && (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) && !hasClip) {
      errors[q.id] = "This answer is required.";
      continue;
    }
    if (val === undefined || val === null || val === "") continue;

    if (q.type === "number") {
      const n = typeof val === "number" ? val : Number(val);
      if (!Number.isFinite(n)) {
        errors[q.id] = "Enter a valid number.";
      } else {
        if (q.validation?.min !== undefined && n < q.validation.min) {
          errors[q.id] = `Value must be at least ${q.validation.min}.`;
        }
        if (q.validation?.max !== undefined && n > q.validation.max) {
          errors[q.id] = `Value must be at most ${q.validation.max}.`;
        }
      }
    } else if (q.type === "short" || q.type === "long") {
      const str = String(val);
      const maxLen = q.validation?.maxLength ?? (q.type === "short" ? 300 : 8000);
      if (q.validation?.minLength && str.trim().length < q.validation.minLength) {
        errors[q.id] = `Enter at least ${q.validation.minLength} characters.`;
      } else if (str.length > maxLen) {
        errors[q.id] = `Maximum length is ${maxLen} characters.`;
      }
    } else if (q.type === "photo") {
      if (typeof val !== "string" || !photos[val]) {
        errors[q.id] = "Capture or select this photo again.";
      }
    }
  }
  return errors;
}

export function summarizeTraffic(reading: TrafficAnswer): TrafficSummary {
  const byCategory: Record<string, number> = {};
  const byDirection: Record<string, number> = {};
  let total = 0;

  for (const [direction, cats] of Object.entries(reading.counts ?? {})) {
    let dirTotal = 0;
    for (const [cat, count] of Object.entries(cats ?? {})) {
      const n = Number(count) || 0;
      byCategory[cat] = (byCategory[cat] ?? 0) + n;
      dirTotal += n;
    }
    byDirection[direction] = dirTotal;
    total += dirTotal;
  }

  return {
    ...reading,
    active_seconds: Number((reading.active_ms / 1000).toFixed(2)),
    counts_by_category: byCategory,
    totals_by_direction: byDirection,
    total,
  };
}

export function calculateProjectProgress(project: Pick<Project, "submissions_count" | "target_submissions">): number {
  const target = Math.max(1, project.target_submissions || 100);
  return Math.min(100, Math.round((project.submissions_count / target) * 100));
}

export function canManageProject(role: ProjectRole): boolean {
  return role === "owner" || role === "admin";
}

export function canEditSurveys(role: ProjectRole): boolean {
  return role === "owner" || role === "admin" || role === "manager";
}

export function canCollect(role: ProjectRole): boolean {
  return role !== "viewer";
}

export function canDeletePermanently(role: ProjectRole): boolean {
  return role === "owner" || role === "admin";
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
