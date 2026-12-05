import {
  ProjectRole,
  ProjectStatus,
  SubmissionRecord,
  SubmissionReviewStatus,
  SurveyQuestion,
  SurveyStatus,
} from "@/lib/domain";

export interface ShowcaseProject {
  id: string;
  title: string;
  description: string;
  category: "mobility" | "spaces" | "coastal" | "environment" | "general";
  status: ProjectStatus;
  target_submissions: number;
  hide_interview_locations: boolean;
  updated_at: string;
}

export interface ShowcaseSurvey {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: SurveyStatus;
  version_number: number;
  questions: SurveyQuestion[];
  updated_at: string;
}

export interface ShowcaseMember {
  id: string;
  project_id: string;
  display_name: string;
  email: string;
  role: ProjectRole;
  submissions_count: number;
  status: "active" | "invited";
}

export interface ShowcaseState {
  projects: ShowcaseProject[];
  surveys: ShowcaseSurvey[];
  submissions: SubmissionRecord[];
  members: ShowcaseMember[];
}

export function createShowcaseSeed(): ShowcaseState {
  const now = Date.now();
  const hrsAgo = (h: number) => new Date(now - h * 3600_000).toISOString();

  const projects: ShowcaseProject[] = [
    {
      id: "demo-proj-green",
      title: "Urban Green Spaces Study",
      description: "Canopy cover, shaded seating, and pedestrian access audit across neighbourhood parks.",
      category: "spaces",
      status: "collecting",
      target_submissions: 120,
      hide_interview_locations: true,
      updated_at: hrsAgo(1.5),
    },
    {
      id: "demo-proj-traffic",
      title: "Arterial Corridor Traffic Audit",
      description: "Peak-hour directional vehicle tallies and transit stop waiting conditions.",
      category: "mobility",
      status: "in_progress",
      target_submissions: 80,
      hide_interview_locations: true,
      updated_at: hrsAgo(5),
    },
    {
      id: "demo-proj-coastal",
      title: "Coastal Promenade Resilience",
      description: "Shoreline erosion checkpoints, lighting coverage, and community intercept interviews.",
      category: "coastal",
      status: "planning",
      target_submissions: 60,
      hide_interview_locations: true,
      updated_at: hrsAgo(18),
    },
  ];

  const greenQuestions: SurveyQuestion[] = [
    {
      id: "gq-1",
      type: "single",
      label: "Primary park usage observed",
      helpText: "Select the most common activity visible at this checkpoint.",
      required: true,
      options: ["Walking & jogging", "Shaded seating", "Family play", "Commuter shortcut"],
    },
    {
      id: "gq-2",
      type: "multi",
      label: "Amenities present in good condition",
      required: false,
      options: ["Tree shade", "Drinking water", "Benches", "Path lighting", "Waste bins"],
    },
    {
      id: "gq-3",
      type: "gps",
      label: "Checkpoint location",
      helpText: "Capture GPS coordinates or place a manual pin.",
      required: true,
    },
    {
      id: "gq-4",
      type: "short",
      label: "Field observation summary",
      required: false,
    },
  ];

  const trafficQuestions: SurveyQuestion[] = [
    {
      id: "tq-1",
      type: "single",
      label: "Congestion level at junction",
      required: true,
      options: ["Free flowing", "Moderate queue", "Heavy congestion"],
    },
    {
      id: "tq-2",
      type: "number",
      label: "Waiting transit passengers",
      required: true,
    },
    {
      id: "tq-3",
      type: "gps",
      label: "Junction coordinates",
      required: true,
    },
    {
      id: "tq-4",
      type: "yesno",
      label: "Dedicated bus bay clear of obstructions?",
      required: true,
    },
  ];

  const interviewQuestions: SurveyQuestion[] = [
    {
      id: "iq-1",
      type: "consent",
      label: "Participant verbally consents to this field interview",
      helpText: "Required before recording any answers. Locations are masked automatically.",
      required: true,
    },
    {
      id: "iq-2",
      type: "single",
      label: "How often do you visit this promenade?",
      required: true,
      options: ["Daily", "Several times a week", "Weekends only", "First visit"],
    },
    {
      id: "iq-3",
      type: "long",
      label: "Top priority improvement suggested by resident",
      required: true,
    },
  ];

  const surveys: ShowcaseSurvey[] = [
    {
      id: "demo-surv-green",
      project_id: "demo-proj-green",
      title: "Park Accessibility & Shade Audit",
      description: "Standardized point checklist for tree shade, paths, and amenities.",
      status: "published",
      version_number: 2,
      questions: greenQuestions,
      updated_at: hrsAgo(2),
    },
    {
      id: "demo-surv-traffic",
      project_id: "demo-proj-traffic",
      title: "Junction Mobility & Queue Check",
      description: "Peak-hour transit wait times and kerbside clearance assessment.",
      status: "published",
      version_number: 1,
      questions: trafficQuestions,
      updated_at: hrsAgo(6),
    },
    {
      id: "demo-surv-interview",
      project_id: "demo-proj-coastal",
      title: "Resident Waterfront Interview",
      description: "Consent-gated community interview with automatic location privacy.",
      status: "published",
      version_number: 1,
      questions: interviewQuestions,
      updated_at: hrsAgo(14),
    },
  ];

  const submissions: SubmissionRecord[] = [
    {
      id: "demo-sub-101",
      project_id: "demo-proj-green",
      project_title: "Urban Green Spaces Study",
      survey_id: "demo-surv-green",
      survey_title: "Park Accessibility & Shade Audit",
      version_id: "demo-ver-green-2",
      version_number: 2,
      collector_id: "demo-mem-1",
      collector_name: "Amelia Bennett",
      captured_at: hrsAgo(1.2),
      review_status: "verified",
      review_notes: "Clear canopy coverage and accurate GPS fix.",
      questions: greenQuestions,
      answers: {
        "gq-1": "Walking & jogging",
        "gq-2": ["Tree shade", "Benches", "Path lighting"],
        "gq-3": { lat: 6.9147, lon: 79.8612, accuracy_m: 6, method: "gps" },
        "gq-4": "North loop heavily used at 08:30; east ramp accessible.",
      },
      clips: {},
      photos: {},
    },
    {
      id: "demo-sub-102",
      project_id: "demo-proj-green",
      project_title: "Urban Green Spaces Study",
      survey_id: "demo-surv-green",
      survey_title: "Park Accessibility & Shade Audit",
      version_id: "demo-ver-green-2",
      version_number: 2,
      collector_id: "demo-mem-2",
      collector_name: "Ravi Pratama",
      captured_at: hrsAgo(3.4),
      review_status: "submitted",
      questions: greenQuestions,
      answers: {
        "gq-1": "Shaded seating",
        "gq-2": ["Tree shade", "Waste bins"],
        "gq-3": { lat: 6.9278, lon: 79.8524, accuracy_m: 9, method: "gps" },
        "gq-4": "South pavilion benches need repainting; water fountain offline.",
      },
      clips: {},
      photos: {},
    },
    {
      id: "demo-sub-103",
      project_id: "demo-proj-traffic",
      project_title: "Arterial Corridor Traffic Audit",
      survey_id: "demo-surv-traffic",
      survey_title: "Junction Mobility & Queue Check",
      version_id: "demo-ver-traffic-1",
      version_number: 1,
      collector_id: "demo-mem-3",
      collector_name: "Tessa Laurent",
      captured_at: hrsAgo(4.8),
      review_status: "verified",
      questions: trafficQuestions,
      answers: {
        "tq-1": "Moderate queue",
        "tq-2": 24,
        "tq-3": { lat: 6.9324, lon: 79.8478, accuracy_m: 8, method: "gps" },
        "tq-4": true,
      },
      clips: {},
      photos: {},
    },
    {
      id: "demo-sub-104",
      project_id: "demo-proj-traffic",
      project_title: "Arterial Corridor Traffic Audit",
      survey_id: "demo-surv-traffic",
      survey_title: "Junction Mobility & Queue Check",
      version_id: "demo-ver-traffic-1",
      version_number: 1,
      collector_id: "demo-mem-2",
      collector_name: "Ravi Pratama",
      captured_at: hrsAgo(7.1),
      review_status: "needs_review",
      review_notes: "Double-check passenger queue count during peak wave.",
      questions: trafficQuestions,
      answers: {
        "tq-1": "Heavy congestion",
        "tq-2": 41,
        "tq-3": { lat: 6.9062, lon: 79.8705, accuracy_m: 14, method: "manual_pin" },
        "tq-4": false,
      },
      clips: {},
      photos: {},
    },
    {
      id: "demo-sub-105",
      project_id: "demo-proj-green",
      project_title: "Urban Green Spaces Study",
      survey_id: "demo-surv-green",
      survey_title: "Park Accessibility & Shade Audit",
      version_id: "demo-ver-green-2",
      version_number: 2,
      collector_id: "demo-mem-4",
      collector_name: "Kenji Sato",
      captured_at: hrsAgo(11),
      review_status: "flagged",
      review_notes: "Missing photo of damaged kerb cut — follow up requested.",
      questions: greenQuestions,
      answers: {
        "gq-1": "Commuter shortcut",
        "gq-2": ["Path lighting"],
        "gq-3": { lat: 6.9211, lon: 79.8689, accuracy_m: 11, method: "gps" },
        "gq-4": "West entrance drainage grate partially blocked after rain.",
      },
      clips: {},
      photos: {},
    },
    {
      id: "demo-sub-106",
      project_id: "demo-proj-coastal",
      project_title: "Coastal Promenade Resilience",
      survey_id: "demo-surv-interview",
      survey_title: "Resident Waterfront Interview",
      version_id: "demo-ver-int-1",
      version_number: 1,
      collector_id: "demo-mem-1",
      collector_name: "Amelia Bennett",
      captured_at: hrsAgo(15),
      review_status: "verified",
      location_hidden: true,
      questions: interviewQuestions,
      answers: {
        "iq-1": true,
        "iq-2": "Several times a week",
        "iq-3": "More evening LED lighting and sheltered benches along the sea wall.",
      },
      clips: {},
      photos: {},
    },
  ];

  const members: ShowcaseMember[] = [
    {
      id: "demo-mem-1",
      project_id: "demo-proj-green",
      display_name: "Amelia Bennett",
      email: "amelia@sample-fieldly.example",
      role: "owner",
      submissions_count: 28,
      status: "active",
    },
    {
      id: "demo-mem-2",
      project_id: "demo-proj-green",
      display_name: "Ravi Pratama",
      email: "ravi@sample-fieldly.example",
      role: "manager",
      submissions_count: 24,
      status: "active",
    },
    {
      id: "demo-mem-3",
      project_id: "demo-proj-traffic",
      display_name: "Tessa Laurent",
      email: "tessa@sample-fieldly.example",
      role: "collector",
      submissions_count: 19,
      status: "active",
    },
    {
      id: "demo-mem-4",
      project_id: "demo-proj-coastal",
      display_name: "Kenji Sato",
      email: "kenji@sample-fieldly.example",
      role: "viewer",
      submissions_count: 11,
      status: "active",
    },
  ];

  return { projects, surveys, submissions, members };
}

export function nextReviewStatus(current: SubmissionReviewStatus): SubmissionReviewStatus {
  const order: SubmissionReviewStatus[] = ["submitted", "verified", "needs_review", "flagged"];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}
