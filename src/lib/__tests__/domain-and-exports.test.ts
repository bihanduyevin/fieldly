import { describe, expect, it } from "vitest";
import {
  calculateProjectProgress,
  canDeletePermanently,
  canEditSurveys,
  canManageProject,
  getTemplateQuestions,
  getVisibleQuestions,
  normalizeInviteCode,
  summarizeTraffic,
  validateDraftAnswers,
  SubmissionRecord,
} from "../domain";
import {
  csvCell,
  exportSubmissionsToCsv,
  exportSubmissionsToGeoJson,
} from "../exports";
import { PcmEnergyMeter } from "../media";

describe("Fieldly domain logic", () => {
  it("normalizes raw 32-char hex codes, geocrew://, fieldly://, and web invite URLs", () => {
    const code = "A1B2C3D4E5F67890A1B2C3D4E5F67890";
    expect(normalizeInviteCode("a1b2-c3d4 e5f67890a1b2c3d4e5f67890")).toBe(code);
    expect(normalizeInviteCode(`geocrew://join/${code}`)).toBe(code);
    expect(normalizeInviteCode(`fieldly://join/${code}`)).toBe(code);
    expect(normalizeInviteCode(`https://fieldly.app/?join=${code}`)).toBe(code);
    expect(normalizeInviteCode("too-short")).toBeNull();
  });

  it("enforces interview consent gating and allows private audio clips to satisfy required short/long answers", () => {
    const qs = getTemplateQuestions("Interviews");
    expect(qs[0].type).toBe("consent");

    // Before consent is granted, only consent question is visible
    expect(getVisibleQuestions(qs, {})).toHaveLength(1);
    expect(getVisibleQuestions(qs, { [qs[0].id]: false })).toHaveLength(1);

    // When consent granted, all questions visible
    expect(getVisibleQuestions(qs, { [qs[0].id]: true })).toHaveLength(qs.length);

    // Required long question fails without text or clip
    const missingErrs = validateDraftAnswers(qs, { [qs[0].id]: true }, {}, {});
    expect(missingErrs[qs[1].id]).toBeDefined();

    // Satisfied when private audio clip is recorded for that question
    const withClipErrs = validateDraftAnswers(
      qs,
      { [qs[0].id]: true },
      {},
      { [qs[1].id]: "clip-uuid-1" }
    );
    expect(withClipErrs[qs[1].id]).toBeUndefined();
  });

  it("summarizes directional traffic counts accurately", () => {
    const summary = summarizeTraffic({
      started_at: "2026-12-04T08:00:00Z",
      ended_at: "2026-12-04T08:10:00Z",
      active_ms: 600000,
      counts: {
        Northbound: { Cars: 12, Buses: 3 },
        Southbound: { Cars: 8, Pedestrians: 5 },
      },
    });
    expect(summary.total).toBe(28);
    expect(summary.active_seconds).toBe(600);
    expect(summary.counts_by_category.Cars).toBe(20);
    expect(summary.totals_by_direction.Northbound).toBe(15);
  });

  it("computes uncalibrated relative dBFS from PCM energy", () => {
    const meter = new PcmEnergyMeter();
    meter.addFloat32(new Float32Array([0.5, -0.5, 0.5, -0.5]));
    expect(meter.relativeDbfs).not.toBeNull();
    expect(meter.relativeDbfs!).toBeCloseTo(-6.02, 1);
  });

  it("calculates progress percentages and role permissions accurately", () => {
    expect(calculateProjectProgress({ submissions_count: 18, target_submissions: 25 })).toBe(72);
    expect(calculateProjectProgress({ submissions_count: 150, target_submissions: 100 })).toBe(100);

    expect(canDeletePermanently("owner")).toBe(true);
    expect(canDeletePermanently("admin")).toBe(true);
    expect(canDeletePermanently("manager")).toBe(false);
    expect(canEditSurveys("manager")).toBe(true);
    expect(canEditSurveys("collector")).toBe(false);
    expect(canManageProject("viewer")).toBe(false);
  });
});

describe("Fieldly CSV & GeoJSON exports", () => {
  it("neutralizes CSV formula injection prefixes", () => {
    expect(csvCell("=CMD|'/C calc'!A0")).toBe(`"'=CMD|'/C calc'!A0"`);
    expect(csvCell("+1234")).toBe(`"'+1234"`);
    expect(csvCell("@SUM(A1:A2)")).toBe(`"'@SUM(A1:A2)"`);
    expect(csvCell('Normal "quoted" text')).toBe(`"Normal ""quoted"" text"`);
  });

  it("exports GeoJSON EPSG:4326 features, handles hidden null geometry, and strips private audio clips", () => {
    const qs = getTemplateQuestions("Building Survey");
    const gpsQ = qs.find((q) => q.type === "gps")!;
    const rows: SubmissionRecord[] = [
      {
        id: "sub-1",
        project_id: "proj-1",
        survey_id: "surv-1",
        survey_title: "Building Survey",
        version_id: "ver-1",
        version_number: 1,
        collector_id: "col-1",
        collector_name: "Amelia",
        captured_at: "2026-12-04T09:00:00Z",
        review_status: "verified",
        questions: qs,
        answers: {
          [qs[0].id]: "Library Block A",
          [gpsQ.id]: {
            lat: 6.9271,
            lon: 79.8612,
            accuracy_m: 5.5,
            method: "gps",
            timestamp: "2026-12-04T09:00:00Z",
          },
        },
        clips: { [qs[0].id]: "secret-clip-uuid" },
        photos: {},
      },
      {
        id: "sub-2",
        project_id: "proj-1",
        survey_id: "surv-2",
        survey_title: "Restricted Interview",
        version_id: "ver-2",
        version_number: 1,
        collector_id: "col-1",
        collector_name: "Amelia",
        captured_at: "2026-12-04T09:30:00Z",
        review_status: "verified",
        location_hidden: true,
        questions: [],
        answers: {},
        clips: { q1: "private-clip-2" },
        photos: {},
      },
    ];

    const geo = exportSubmissionsToGeoJson(rows);
    expect(geo.type).toBe("FeatureCollection");
    expect(geo.features).toHaveLength(2);
    expect(geo.features[0].geometry).toEqual({
      type: "Point",
      coordinates: [79.8612, 6.9271],
    });
    expect(geo.features[0].properties.clips).toBeUndefined();
    expect(geo.features[1].geometry).toBeNull();

    const csvText = exportSubmissionsToCsv(rows);
    expect(csvText).toContain(`"form_id","form_title","form_version"`);
    expect(csvText).toContain("Library Block A");
    expect(csvText).not.toContain("secret-clip-uuid");
  });
});
