"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  ExternalLink,
  Layers,
  MapPin,
  Radio,
  Upload,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MapMarkerPoint, SurveyMap } from "@/components/SurveyMap";
import { UserAvatar } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";
import { GpsAnswer, GeometryAnswer, formatRelativeTime } from "@/lib/domain";
import { exportSubmissionsToGeoJson, triggerFileDownload } from "@/lib/exports";

function MapWorkspace() {
  const params = useSearchParams();
  const {
    projects,
    surveys,
    submissions,
    liveLocations,
    shareLiveLocation,
    stopLiveLocation,
  } = useFieldly();

  const [viewMode, setViewMode] = useState<"submissions" | "team">(
    params.get("mode") === "team" ? "team" : "submissions"
  );
  const [projectFilter, setProjectFilter] = useState(params.get("project") ?? "all");
  const [surveyFilter, setSurveyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [importedLayer, setImportedLayer] = useState<GeoJSON.FeatureCollection | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  // Live team sharing state (auto-stops on page hide / unmount)
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const activeProjectId = projectFilter !== "all" ? projectFilter : projects[0]?.id ?? "";

  useEffect(() => {
    const onHidden = () => {
      if (document.hidden && sharing && activeProjectId) {
        if (heartbeatRef.current) window.clearInterval(heartbeatRef.current);
        setSharing(false);
        void stopLiveLocation(activeProjectId);
      }
    };
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      if (heartbeatRef.current) window.clearInterval(heartbeatRef.current);
    };
  }, [sharing, activeProjectId, stopLiveLocation]);

  const sendFix = () => {
    if (!navigator.geolocation || !activeProjectId) {
      setShareError("Geolocation is unavailable in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setShareError(null);
        void shareLiveLocation(
          activeProjectId,
          pos.coords.latitude,
          pos.coords.longitude,
          pos.coords.accuracy
        );
      },
      (err) => {
        setShareError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Enable GPS to share live presence."
            : "Could not acquire GPS fix."
        );
        setSharing(false);
        if (heartbeatRef.current) window.clearInterval(heartbeatRef.current);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const toggleLiveSharing = () => {
    if (!activeProjectId) return;
    if (sharing) {
      if (heartbeatRef.current) window.clearInterval(heartbeatRef.current);
      setSharing(false);
      void stopLiveLocation(activeProjectId);
    } else {
      setSharing(true);
      sendFix();
      heartbeatRef.current = window.setInterval(sendFix, 15000);
    }
  };

  const filteredSubs = useMemo(() => {
    return submissions.filter((s) => {
      if (projectFilter !== "all" && s.project_id !== projectFilter) return false;
      if (surveyFilter !== "all" && s.survey_id !== surveyFilter) return false;
      if (statusFilter !== "all" && s.review_status !== statusFilter) return false;
      return true;
    });
  }, [submissions, projectFilter, surveyFilter, statusFilter]);

  const submissionMarkers = useMemo<MapMarkerPoint[]>(() => {
    const list: MapMarkerPoint[] = [];
    for (const sub of filteredSubs) {
      for (const q of sub.questions) {
        if (q.type === "gps") {
          const val = sub.answers[q.id] as GpsAnswer | undefined;
          if (val && typeof val.lat === "number") {
            list.push({
              id: `${sub.id}-${q.id}`,
              lat: val.lat,
              lon: val.lon,
              title: sub.survey_title,
              subtitle: `${sub.collector_name} · ${sub.review_status}`,
              status:
                sub.review_status === "flagged" || sub.review_status === "needs_review"
                  ? "pending"
                  : "collected",
              href: `/submissions?selected=${sub.id}`,
            });
          }
        }
      }
    }
    return list;
  }, [filteredSubs]);

  const combinedOverlay = useMemo<GeoJSON.FeatureCollection | null>(() => {
    const features: GeoJSON.Feature[] = [];
    if (importedLayer) features.push(...importedLayer.features);
    for (const sub of filteredSubs) {
      for (const q of sub.questions) {
        if (q.type === "geometry") {
          const g = sub.answers[q.id] as GeometryAnswer | undefined;
          if (g) {
            features.push({
              type: "Feature",
              geometry: { type: g.type, coordinates: g.coordinates } as GeoJSON.Geometry,
              properties: { survey: sub.survey_title, collector: sub.collector_name },
            });
          }
        }
      }
    }
    return features.length > 0 ? { type: "FeatureCollection", features } : null;
  }, [importedLayer, filteredSubs]);

  const teamMarkers = useMemo<MapMarkerPoint[]>(() => {
    return liveLocations.map((loc) => ({
      id: loc.user_id,
      lat: loc.lat,
      lon: loc.lon,
      title: loc.name,
      subtitle: `Updated ${formatRelativeTime(loc.updated_at)} · ±${Math.round(loc.accuracy_m)}m`,
      status: "team",
    }));
  }, [liveLocations]);

  const handleGeoJsonImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed.type === "FeatureCollection" && Array.isArray(parsed.features)) {
        setImportedLayer(parsed);
        setImportMsg(`Loaded ${parsed.features.length} spatial features from ${file.name}.`);
      } else {
        setImportMsg("Invalid GeoJSON: expected a FeatureCollection.");
      }
    } catch {
      setImportMsg("Could not parse GeoJSON file.");
    }
  };

  return (
    <AppShell breadcrumb="GIS Map">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">GIS & Field Map</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Inspect geotagged submissions, overlay GeoJSON layers, or coordinate live field teams.
          </p>
        </div>

        <div className="inline-flex rounded-full bg-[var(--bg-surface)] p-1 border border-[var(--border-subtle)] self-start">
          <button
            type="button"
            onClick={() => setViewMode("submissions")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              viewMode === "submissions"
                ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            Submissions ({submissionMarkers.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode("team")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              viewMode === "team"
                ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Live Team ({teamMarkers.length})
          </button>
        </div>
      </div>

      {/* Filters & Spatial Tools */}
      <div className="fieldly-card p-4 mb-5 flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => {
            setProjectFilter(e.target.value);
            setSurveyFilter("all");
          }}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs font-semibold"
        >
          <option value="all">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>

        {viewMode === "submissions" ? (
          <>
            <select
              aria-label="Filter by survey"
              value={surveyFilter}
              onChange={(e) => setSurveyFilter(e.target.value)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs font-semibold"
            >
              <option value="all">All surveys</option>
              {surveys
                .filter((s) => projectFilter === "all" || s.project_id === projectFilter)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
            </select>
            <select
              aria-label="Filter by review status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs font-semibold"
            >
              <option value="all">All statuses</option>
              <option value="verified">Verified</option>
              <option value="submitted">Submitted</option>
              <option value="needs_review">Needs review</option>
              <option value="flagged">Flagged</option>
            </select>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[var(--bg-surface-muted)]">
                <Upload className="h-3.5 w-3.5" />
                Import GeoJSON
                <input
                  type="file"
                  accept=".geojson,.json,application/geo+json"
                  className="sr-only"
                  onChange={(e) => void handleGeoJsonImport(e.target.files?.[0])}
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    "fieldly-map-export.geojson",
                    JSON.stringify(exportSubmissionsToGeoJson(filteredSubs), null, 2),
                    "application/geo+json"
                  )
                }
                className="fieldly-pill-btn px-4 py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Export GeoJSON
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-3 flex-1 justify-between">
            <p className="text-xs text-[var(--text-secondary)]">
              Positions expire automatically after 90 seconds, stop when leaving this page, and never enter survey exports.
            </p>
            <button
              type="button"
              onClick={toggleLiveSharing}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                sharing
                  ? "bg-red-600 text-white"
                  : "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${sharing ? "animate-pulse" : ""}`} />
              {sharing ? "Stop live sharing" : "Share my live location"}
            </button>
          </div>
        )}
      </div>

      {importMsg && (
        <div className="mb-4 rounded-2xl bg-[var(--bg-soft-blue)] px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <Layers className="h-3.5 w-3.5" />
            {importMsg}
          </span>
          <button
            type="button"
            onClick={() => {
              setImportedLayer(null);
              setImportMsg(null);
            }}
            className="underline"
          >
            Clear layer
          </button>
        </div>
      )}

      {shareError && (
        <div role="alert" className="mb-4 rounded-2xl bg-[var(--status-danger-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--status-danger-text)]">
          {shareError}
        </div>
      )}

      {/* Main Map Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={viewMode === "team" ? "lg:col-span-8" : "lg:col-span-12"}>
          <div className="fieldly-card p-3">
            <SurveyMap
              markers={viewMode === "submissions" ? submissionMarkers : teamMarkers}
              height={520}
              showLegend={viewMode === "submissions"}
              showBasemapSwitcher
              showLocate
              overlayGeoJson={viewMode === "submissions" ? combinedOverlay : null}
            />
          </div>
        </div>

        {viewMode === "team" && (
          <div className="lg:col-span-4 fieldly-card p-5 space-y-3">
            <h2 className="text-base font-bold">Active team members ({liveLocations.length})</h2>
            {liveLocations.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
                Nobody is sharing a live location right now.
              </p>
            ) : (
              liveLocations.map((m) => (
                <div
                  key={m.user_id}
                  className="rounded-2xl border border-[var(--border-subtle)] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={m.name} size={36} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{m.name}</p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        ±{Math.round(m.accuracy_m)}m · {formatRelativeTime(m.updated_at)}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-muted)] shrink-0"
                  >
                    Directions
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function MapPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <MapWorkspace />
    </Suspense>
  );
}
