import {
  GpsAnswer,
  GeometryAnswer,
  NoiseAnswer,
  SubmissionRecord,
  TrafficAnswer,
  TrafficSummary,
  summarizeTraffic,
} from "./domain";

export function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const needsFormulaNeutralization =
    typeof value === "string" &&
    (/^\s*[=+@-]/.test(raw) || /^[\t\r\n＝＋＠－]/.test(raw));
  const safe = needsFormulaNeutralization ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function getTypedAnswers<T>(row: SubmissionRecord, type: string): T[] {
  const out: T[] = [];
  for (const q of row.questions ?? []) {
    const val = row.answers?.[q.id];
    if (q.type === type && val && typeof val === "object") {
      out.push(val as T);
    }
  }
  return out;
}

export function getTrafficSummaries(row: SubmissionRecord): TrafficSummary[] {
  const list: TrafficSummary[] = [];
  for (const reading of getTypedAnswers<TrafficAnswer>(row, "traffic")) {
    list.push(summarizeTraffic(reading));
  }
  if (row.traffic_session?.report) {
    const rep = row.traffic_session.report;
    const activeMs = Math.max(
      0,
      new Date(rep.ended_at).getTime() - new Date(rep.started_at).getTime()
    );
    list.push(
      summarizeTraffic({
        started_at: rep.started_at,
        ended_at: rep.ended_at,
        active_ms: activeMs,
        counts: rep.counts,
      })
    );
  }
  return list;
}

export function exportSubmissionsToCsv(rows: SubmissionRecord[]): string {
  // Collect distinct readable question labels across exported rows for human-friendly columns
  const extraQuestions = new Map<string, string>();
  for (const r of rows) {
    for (const q of r.questions ?? []) {
      if (!extraQuestions.has(q.id)) {
        extraQuestions.set(q.id, q.label);
      }
    }
  }
  const extraEntries = Array.from(extraQuestions.entries());

  const baseHeaders = [
    "id",
    "form_id",
    "form_title",
    "form_version",
    "form_version_id",
    "captured_at",
    "collector_id",
    "collector",
    "review_status",
    "longitude",
    "latitude",
    "gps_accuracy_m",
    "position_method",
    "position_timestamp",
    "noise_units",
    "noise_method",
    "noise_json",
    "answers_json",
    "questions_json",
    "traffic_active_seconds",
    "traffic_total",
    "traffic_json",
    "traffic_session_json",
    ...extraEntries.map(([, label]) => `q: ${label}`),
  ];

  const lines: string[] = [baseHeaders.map(csvCell).join(",")];

  for (const row of rows) {
    const positions = getTypedAnswers<GpsAnswer>(row, "gps");
    const noise = getTypedAnswers<NoiseAnswer>(row, "noise");
    const loc = positions[0];
    const traffic = getTrafficSummaries(row);
    const session = row.traffic_session;

    const trafficActive =
      traffic.length === 0
        ? null
        : traffic.reduce((sum, item) => sum + item.active_seconds, 0);

    const trafficTotal =
      traffic.length === 0 || session?.comparison === true
        ? null
        : traffic.reduce((sum, item) => sum + item.total, 0);

    const dynamicCells = extraEntries.map(([qid]) => {
      const v = row.answers?.[qid];
      if (v === null || v === undefined) return "";
      if (typeof v === "object") return JSON.stringify(v);
      return v;
    });

    const cells: unknown[] = [
      row.id,
      row.survey_id,
      row.survey_title,
      row.version_number,
      row.version_id,
      row.captured_at,
      row.collector_id,
      row.collector_name,
      row.review_status,
      loc?.lon ?? null,
      loc?.lat ?? null,
      loc?.accuracy_m ?? null,
      loc?.method ?? null,
      loc?.timestamp ?? null,
      noise.map((n) => n.units).join("|"),
      noise.map((n) => n.method).join("|"),
      JSON.stringify(noise),
      JSON.stringify(row.answers),
      JSON.stringify(row.questions),
      trafficActive,
      trafficTotal,
      traffic.length === 0 ? null : JSON.stringify(traffic),
      session ? JSON.stringify(session) : null,
      ...dynamicCells,
    ];

    lines.push(cells.map(csvCell).join(","));
  }

  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export interface GeoJsonFeature {
  type: "Feature";
  id: string;
  geometry:
    | { type: "Point"; coordinates: [number, number] }
    | { type: "LineString"; coordinates: number[][] }
    | { type: "Polygon"; coordinates: number[][][] }
    | null;
  properties: Record<string, unknown>;
}

export interface GeoJsonFeatureCollection {
  type: "FeatureCollection";
  features: GeoJsonFeature[];
}

export function exportSubmissionsToGeoJson(rows: SubmissionRecord[]): GeoJsonFeatureCollection {
  const features: GeoJsonFeature[] = [];

  for (const row of rows) {
    const positions = getTypedAnswers<GpsAnswer>(row, "gps");
    const geometries = getTypedAnswers<GeometryAnswer>(row, "geometry");
    const noise = getTypedAnswers<NoiseAnswer>(row, "noise");
    const traffic = getTrafficSummaries(row);

    // Strip private interview audio clips before export
    const { clips: _omittedClips, ...safeRow } = row;
    void _omittedClips;

    const baseProps: Record<string, unknown> = {
      ...safeRow,
      noise,
      ...(traffic.length > 0 ? { traffic } : {}),
      ...(row.traffic_session
        ? {
            traffic_main_total:
              row.traffic_session.comparison || !row.traffic_session.reported
                ? null
                : traffic.reduce((sum, r) => sum + r.total, 0),
          }
        : {}),
    };

    if (positions.length === 0 && geometries.length === 0) {
      features.push({
        type: "Feature",
        id: `${row.id}:0`,
        geometry: null,
        properties: {
          ...baseProps,
          gps_accuracy_m: null,
          position_method: null,
          position_timestamp: null,
        },
      });
      continue;
    }

    positions.forEach((p, idx) => {
      features.push({
        type: "Feature",
        id: `${row.id}:gps:${idx}`,
        geometry: {
          type: "Point",
          coordinates: [p.lon, p.lat],
        },
        properties: {
          ...baseProps,
          gps_accuracy_m: p.accuracy_m ?? null,
          position_method: p.method,
          position_timestamp: p.timestamp,
        },
      });
    });

    geometries.forEach((g, idx) => {
      features.push({
        type: "Feature",
        id: `${row.id}:geom:${idx}`,
        geometry: {
          type: g.type,
          coordinates: g.coordinates,
        } as GeoJsonFeature["geometry"],
        properties: {
          ...baseProps,
          geometry_timestamp: g.timestamp,
        },
      });
    });
  }

  return {
    type: "FeatureCollection",
    features,
  };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
