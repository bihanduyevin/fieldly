import { describe, expect, it } from "vitest";
import { createShowcaseSeed, nextReviewStatus } from "../demo-data";
import { exportSubmissionsToCsv, exportSubmissionsToGeoJson } from "@/lib/exports";

describe("laptop showcase sample dataset & exports", () => {
  it("creates isolated fictional data with valid projects, surveys, submissions, and team members", () => {
    const seed = createShowcaseSeed();
    expect(seed.projects.length).toBeGreaterThanOrEqual(3);
    expect(seed.surveys.length).toBeGreaterThanOrEqual(3);
    expect(seed.submissions.length).toBeGreaterThanOrEqual(5);
    expect(seed.members.length).toBeGreaterThanOrEqual(4);
    // Ensure zero production email leakage
    for (const m of seed.members) {
      expect(m.email).toContain("@sample-fieldly.example");
    }
  });

  it("exports filtered sample submissions cleanly to CSV and GeoJSON", () => {
    const seed = createShowcaseSeed();
    const csv = exportSubmissionsToCsv(seed.submissions);
    expect(csv).toContain("Park Accessibility & Shade Audit");
    expect(csv).toContain("Amelia Bennett");

    const geojson = exportSubmissionsToGeoJson(seed.submissions);
    expect(geojson.type).toBe("FeatureCollection");
    expect(geojson.features.length).toBe(seed.submissions.length);
    const hiddenInterview = geojson.features.find(
      (f) => f.properties?.id === "demo-sub-106"
    );
    expect(hiddenInterview?.geometry).toBeNull();
  });

  it("cycles review statuses cleanly", () => {
    expect(nextReviewStatus("submitted")).toBe("verified");
    expect(nextReviewStatus("verified")).toBe("needs_review");
    expect(nextReviewStatus("needs_review")).toBe("flagged");
    expect(nextReviewStatus("flagged")).toBe("submitted");
  });
});
