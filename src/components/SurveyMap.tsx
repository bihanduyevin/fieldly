"use client";

import React, { useEffect, useRef, useState } from "react";
import { Compass, Layers, Minus, Plus, AlertTriangle } from "lucide-react";
import type maplibregl from "maplibre-gl";

export interface MapMarkerPoint {
  id: string;
  lat: number;
  lon: number;
  title: string;
  subtitle?: string;
  status?: "collected" | "pending" | "team";
  href?: string;
}

type BasemapId = "light" | "osm" | "satellite";

function buildRasterStyle(basemap: BasemapId): maplibregl.StyleSpecification {
  const sources: Record<BasemapId, { tiles: string[]; attribution: string; paint?: Record<string, number> }> = {
    light: {
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      attribution: "© OpenStreetMap contributors",
      paint: { "raster-opacity": 0.9, "raster-saturation": -0.58, "raster-brightness-min": 0.08 },
    },
    osm: {
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      attribution: "© OpenStreetMap contributors",
      paint: { "raster-opacity": 0.98 },
    },
    satellite: {
      tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
      attribution: "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics",
      paint: { "raster-opacity": 0.96 },
    },
  };

  const chosen = sources[basemap];
  return {
    version: 8,
    sources: {
      basemap: {
        type: "raster",
        tiles: chosen.tiles,
        tileSize: 256,
        attribution: chosen.attribution,
        maxzoom: 19,
      },
    },
    layers: [
      {
        id: "bg",
        type: "background",
        paint: { "background-color": "#e5edf8" },
      },
      {
        id: "basemap-layer",
        type: "raster",
        source: "basemap",
        paint: chosen.paint ?? { "raster-opacity": 0.96 },
      },
    ],
  };
}

export function SurveyMap({
  markers = [],
  height = 340,
  showLegend = false,
  showBasemapSwitcher = false,
  showLocate = false,
  collectedCount,
  pendingCount,
  pickMode = false,
  selectedPin,
  onPickLocation,
  onMarkerSelect,
  overlayGeoJson,
  scrollZoom = true,
  className = "",
}: {
  markers?: MapMarkerPoint[];
  height?: number | string;
  showLegend?: boolean;
  showBasemapSwitcher?: boolean;
  showLocate?: boolean;
  collectedCount?: number;
  pendingCount?: number;
  pickMode?: boolean;
  selectedPin?: { lat: number; lon: number } | null;
  onPickLocation?: (point: { lat: number; lon: number }) => void;
  onMarkerSelect?: (marker: MapMarkerPoint) => void;
  overlayGeoJson?: GeoJSON.FeatureCollection | null;
  scrollZoom?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerInstancesRef = useRef<maplibregl.Marker[]>([]);
  const [basemap, setBasemap] = useState<BasemapId>("light");
  const [mapError, setMapError] = useState<string | null>(null);
  const [locateMsg, setLocateMsg] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const initialCenter: [number, number] =
    selectedPin
      ? [selectedPin.lon, selectedPin.lat]
      : markers.length > 0
      ? [markers[0].lon, markers[0].lat]
      : [79.8612, 6.9271];

  useEffect(() => {
    let active = true;
    let mapInstance: maplibregl.Map | null = null;

    async function init() {
      if (!containerRef.current) return;
      try {
        const ml = (await import("maplibre-gl")).default;
        if (!active || !containerRef.current) return;

        const customStyle = process.env.NEXT_PUBLIC_MAP_STYLE_URL;
        mapInstance = new ml.Map({
          container: containerRef.current,
          style: customStyle && basemap === "light" ? customStyle : buildRasterStyle(basemap),
          center: initialCenter,
          zoom: markers.length > 0 || selectedPin ? 12.6 : 11,
          scrollZoom,
          attributionControl: { compact: true },
        });

        mapInstance.on("error", () => {
          // Non-fatal tile errors are common offline; GPS and markers still function.
        });

        if (pickMode && onPickLocation) {
          mapInstance.getCanvas().style.cursor = "crosshair";
          mapInstance.on("click", (e) => {
            onPickLocation({
              lat: Number(e.lngLat.lat.toFixed(6)),
              lon: Number(e.lngLat.lng.toFixed(6)),
            });
          });
        }

        mapRef.current = mapInstance;
      } catch {
        if (active) {
          setMapError("Interactive basemap could not initialize. Coordinates and GPS capture still work.");
        }
      }
    }

    void init();

    return () => {
      active = false;
      markerInstancesRef.current.forEach((m) => m.remove());
      markerInstancesRef.current = [];
      mapInstance?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basemap, pickMode]);

  // Render markers and optional GeoJSON overlay whenever data changes
  useEffect(() => {
    let cancelled = false;
    async function syncMarkers() {
      const map = mapRef.current;
      if (!map) return;
      const ml = (await import("maplibre-gl")).default;
      if (cancelled) return;

      markerInstancesRef.current.forEach((m) => m.remove());
      markerInstancesRef.current = [];

      for (const pt of markers) {
        const el = document.createElement("button");
        el.type = "button";
        el.setAttribute("aria-label", `${pt.title}${pt.subtitle ? ` — ${pt.subtitle}` : ""}`);
        el.style.width = pt.status === "team" ? "18px" : "15px";
        el.style.height = pt.status === "team" ? "18px" : "15px";
        el.style.borderRadius = "9999px";
        el.style.border = "2.5px solid #ffffff";
        el.style.boxShadow = "0 3px 10px rgba(17,19,24,0.28)";
        el.style.cursor = "pointer";
        el.style.backgroundColor =
          pt.status === "team"
            ? "#16a34a"
            : pt.status === "pending"
            ? "#111318"
            : "#3B7BE5";

        const popupHtml = `
          <div style="font-family: inherit; min-width: 150px; padding: 2px 2px;">
            <div style="font-weight: 700; font-size: 13px; color: var(--text-primary);">${pt.title.replace(/</g, "&lt;")}</div>
            ${pt.subtitle ? `<div style="font-size: 11px; color: var(--text-secondary); margin-top: 2px;">${pt.subtitle.replace(/</g, "&lt;")}</div>` : ""}
            <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">${pt.lat.toFixed(5)}, ${pt.lon.toFixed(5)}</div>
            ${pt.href ? `<a href="${pt.href}" style="display:inline-block;margin-top:6px;font-size:11px;font-weight:600;color:var(--accent-blue);text-decoration:underline;">View details →</a>` : ""}
          </div>
        `;

        const popup = new ml.Popup({ offset: 12, closeButton: true }).setHTML(popupHtml);
        const m = new ml.Marker({ element: el })
          .setLngLat([pt.lon, pt.lat])
          .setPopup(popup)
          .addTo(map);

        el.addEventListener("click", () => {
          onMarkerSelect?.(pt);
        });
        markerInstancesRef.current.push(m);
      }

      if (selectedPin) {
        const pinEl = document.createElement("div");
        pinEl.style.width = "22px";
        pinEl.style.height = "22px";
        pinEl.style.borderRadius = "9999px";
        pinEl.style.backgroundColor = "#111318";
        pinEl.style.border = "3px solid #ffffff";
        pinEl.style.boxShadow = "0 6px 16px rgba(17,19,24,0.35)";
        const pm = new ml.Marker({ element: pinEl })
          .setLngLat([selectedPin.lon, selectedPin.lat])
          .addTo(map);
        markerInstancesRef.current.push(pm);
      }

      // Draw optional GeoJSON spatial overlay (Points / Lines / Polygons)
      const applyOverlay = () => {
        if (!map.isStyleLoaded()) return;
        const sourceId = "fieldly-overlay";
        if (map.getLayer("fieldly-overlay-fill")) map.removeLayer("fieldly-overlay-fill");
        if (map.getLayer("fieldly-overlay-line")) map.removeLayer("fieldly-overlay-line");
        if (map.getLayer("fieldly-overlay-pts")) map.removeLayer("fieldly-overlay-pts");
        if (map.getSource(sourceId)) map.removeSource(sourceId);

        if (overlayGeoJson && overlayGeoJson.features.length > 0) {
          map.addSource(sourceId, { type: "geojson", data: overlayGeoJson });
          map.addLayer({
            id: "fieldly-overlay-fill",
            type: "fill",
            source: sourceId,
            filter: ["==", ["geometry-type"], "Polygon"],
            paint: { "fill-color": "#3B7BE5", "fill-opacity": 0.22 },
          });
          map.addLayer({
            id: "fieldly-overlay-line",
            type: "line",
            source: sourceId,
            paint: { "line-color": "#2563C9", "line-width": 2.5 },
          });
          map.addLayer({
            id: "fieldly-overlay-pts",
            type: "circle",
            source: sourceId,
            filter: ["==", ["geometry-type"], "Point"],
            paint: {
              "circle-radius": 6,
              "circle-color": "#2563C9",
              "circle-stroke-width": 2,
              "circle-stroke-color": "#ffffff",
            },
          });
        }
      };

      if (map.isStyleLoaded()) {
        applyOverlay();
      } else {
        map.once("load", applyOverlay);
      }
    }

    void syncMarkers();
    return () => {
      cancelled = true;
    };
  }, [markers, selectedPin, overlayGeoJson, onMarkerSelect]);

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setLocateMsg("Browser geolocation is unavailable.");
      return;
    }
    setLocating(true);
    setLocateMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        mapRef.current?.flyTo({ center: [lon, lat], zoom: 15, duration: 800 });
        setLocateMsg(`${lat.toFixed(5)}, ${lon.toFixed(5)} (±${Math.round(pos.coords.accuracy)} m)`);
      },
      (err) => {
        setLocating(false);
        setLocateMsg(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Enable GPS in browser settings or drop a manual pin."
            : "Could not obtain GPS fix. Move outdoors and retry."
        );
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const collected = collectedCount ?? markers.filter((m) => m.status !== "pending").length;
  const pending = pendingCount ?? markers.filter((m) => m.status === "pending").length;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#E3ECF8] dark:bg-[#0b0e13] ${className}`}
      style={{ height }}
    >
      {mapError ? (
        <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center text-sm text-[var(--text-secondary)]">
          <AlertTriangle className="h-6 w-6 mb-2 text-amber-600" />
          <p className="font-medium text-[var(--text-primary)]">{mapError}</p>
          {markers.length > 0 && (
            <p className="mt-1 text-xs">{markers.length} geotagged records stored.</p>
          )}
        </div>
      ) : (
        <div ref={containerRef} className="h-full w-full" />
      )}

      {/* Basemap & Locate Controls (Top Left) */}
      {(showBasemapSwitcher || showLocate) && (
        <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
          {showBasemapSwitcher && (
            <div className="inline-flex items-center rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1 shadow-md">
              <Layers className="h-3.5 w-3.5 mx-2 text-[var(--text-secondary)]" />
              {(["light", "osm", "satellite"] as BasemapId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBasemap(id)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                    basemap === id
                      ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {id === "light" ? "Light" : id === "osm" ? "Streets" : "Satellite"}
                </button>
              ))}
            </div>
          )}

          {showLocate && (
            <button
              type="button"
              onClick={handleLocate}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-md hover:bg-[var(--bg-surface-muted)] transition"
            >
              <Compass className={`h-3.5 w-3.5 ${locating ? "animate-spin" : ""}`} />
              {locating ? "Locating…" : "My location"}
            </button>
          )}
        </div>
      )}

      {locateMsg && (
        <div className="absolute top-14 left-3 z-10 max-w-xs rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] shadow-md">
          {locateMsg}
        </div>
      )}

      {/* Floating Legend Pill (Bottom Left — matches desktop dashboard mockup) */}
      {showLegend && (
        <div className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-md">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3B7BE5]" />
            Collected ({collected})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--text-primary)]" />
            Pending ({pending})
          </span>
        </div>
      )}

      {/* Floating +/- Zoom Controls (Bottom Right, clear of MapLibre attribution) */}
      <div className="absolute bottom-11 right-3 z-10 flex flex-col overflow-hidden rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-md">
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => mapRef.current?.zoomIn()}
          className="flex h-8 w-8 items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)]"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => mapRef.current?.zoomOut()}
          className="flex h-8 w-8 items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
