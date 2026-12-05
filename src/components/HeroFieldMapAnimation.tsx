"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Droplets,
  Gauge,
  MapPin,
  Radio,
  TreePine,
  WifiOff,
} from "lucide-react";

interface FieldRecord {
  id: string;
  title: string;
  category: string;
  coordinates: string;
  precision: string;
  initialBadge: string;
  initialTone: "submitted" | "warning";
  finalBadge: string;
  detailLine: string;
  nodeX: number;
  nodeY: number;
  arcPath: string;
  icon: React.ComponentType<{ className?: string }>;
}

const VIEW_W = 560;
const VIEW_H = 400;

const FIELD_RECORDS: FieldRecord[] = [
  {
    id: "canopy-14",
    title: "Urban Canopy #14",
    category: "Tree & Shade Survey",
    coordinates: "6.9184°N, 79.8641°E",
    precision: "GPS ±1.4m",
    initialBadge: "Live GPS",
    initialTone: "submitted",
    finalBadge: "Mapped",
    detailLine: "Shade index 84% · 3 photos attached",
    nodeX: 378,
    nodeY: 118,
    arcPath: "M 164 338 Q 252 168 378 118",
    icon: TreePine,
  },
  {
    id: "drain-b08",
    title: "Storm Drain B-08",
    category: "Infrastructure Inspection",
    coordinates: "6.9112°N, 79.8710°E",
    precision: "GPS ±1.8m",
    initialBadge: "Offline queued",
    initialTone: "warning",
    finalBadge: "Synced",
    detailLine: "Grate partially blocked · flagged for crew",
    nodeX: 448,
    nodeY: 238,
    arcPath: "M 164 338 Q 318 292 448 238",
    icon: Droplets,
  },
  {
    id: "traffic-48",
    title: "Arterial Traffic Count",
    category: "Corridor Mobility",
    coordinates: "6.9241°N, 79.8562°E",
    precision: "GPS ±1.6m",
    initialBadge: "48 vehicles/hr",
    initialTone: "submitted",
    finalBadge: "Mapped",
    detailLine: "Northbound lane · 15 min tally complete",
    nodeX: 212,
    nodeY: 120,
    arcPath: "M 164 338 Q 146 210 212 120",
    icon: Gauge,
  },
];

const AMBIENT_NODES = [
  { id: "amb-1", x: 132, y: 214, delay: "0.4s" },
  { id: "amb-2", x: 332, y: 286, delay: "1.9s" },
  { id: "amb-3", x: 472, y: 126, delay: "3.1s" },
];

const CONTOUR_PATHS = [
  {
    d: "M 46 276 C 72 194, 140 120, 232 82 C 324 44, 434 52, 496 112 C 542 158, 536 254, 480 308 C 424 362, 304 366, 210 342 C 122 320, 26 336, 46 276 Z",
    delay: "0s",
    strokeWidth: 1.2,
  },
  {
    d: "M 92 254 C 114 188, 174 128, 250 100 C 326 72, 412 80, 460 130 C 498 170, 490 246, 442 288 C 392 332, 298 334, 224 312 C 154 292, 74 302, 92 254 Z",
    delay: "1.4s",
    strokeWidth: 1.25,
  },
  {
    d: "M 142 232 C 162 178, 210 136, 272 118 C 334 100, 396 112, 428 152 C 454 186, 444 242, 404 272 C 362 302, 288 302, 232 284 C 180 268, 126 270, 142 232 Z",
    delay: "2.8s",
    strokeWidth: 1.35,
  },
  {
    d: "M 192 214 C 206 174, 244 146, 290 138 C 336 130, 380 144, 398 174 C 414 202, 400 238, 368 256 C 334 276, 278 274, 240 258 C 206 244, 180 242, 192 214 Z",
    delay: "4.1s",
    strokeWidth: 1.4,
  },
  {
    d: "M 236 198 C 246 174, 272 158, 302 156 C 332 154, 356 168, 362 188 C 368 208, 352 228, 326 236 C 300 244, 266 238, 248 224 C 234 214, 230 210, 236 198 Z",
    delay: "5.4s",
    strokeWidth: 1.45,
  },
  {
    d: "M 346 86 C 382 68, 434 72, 462 96 C 484 116, 480 146, 452 160 C 424 174, 376 168, 350 146 C 328 128, 322 98, 346 86 Z",
    delay: "2.1s",
    strokeWidth: 1.15,
  },
];

export function HeroFieldMapAnimation({
  reducedMotion = false,
}: {
  reducedMotion?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [phaseSynced, setPhaseSynced] = useState(false);
  const [syncedCount, setSyncedCount] = useState(142);
  const [cycleNonce, setCycleNonce] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeRecord = FIELD_RECORDS[activeIndex];
  const ActiveIcon = activeRecord.icon;

  // Trigger mid-cycle arrival & status transition (e.g. Offline queued -> Synced)
  useEffect(() => {
    if (reducedMotion) {
      setPhaseSynced(true);
      return;
    }

    setPhaseSynced(false);
    const arrivalMs = activeRecord.initialTone === "warning" ? 950 : 750;
    const arrivalTimer = window.setTimeout(() => {
      setPhaseSynced(true);
      setSyncedCount((c) => (c >= 199 ? 142 : c + 1));
    }, arrivalMs);

    return () => window.clearTimeout(arrivalTimer);
  }, [activeIndex, cycleNonce, activeRecord.initialTone, reducedMotion]);

  // Automatic 2.8s loop (pauses on hover or reduced motion)
  useEffect(() => {
    if (reducedMotion || isHovered) return;
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % FIELD_RECORDS.length);
      setCycleNonce((n) => n + 1);
    }, 2800);
    return () => window.clearInterval(interval);
  }, [reducedMotion, isHovered]);

  const handleSelectRecord = useCallback((idx: number) => {
    setActiveIndex(idx);
    setCycleNonce((n) => n + 1);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion || e.pointerType !== "mouse") return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const maxDeg = 4;
      setTilt({
        rx: Number((-ny * maxDeg * 2).toFixed(2)),
        ry: Number((nx * maxDeg * 2).toFixed(2)),
      });
    },
    [reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    setIsHovered(false);
    setTilt({ rx: 0, ry: 0 });
  }, []);

  const showWarningStyle = !phaseSynced && activeRecord.initialTone === "warning";
  const badgeText = phaseSynced ? activeRecord.finalBadge : activeRecord.initialBadge;

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Interactive field-to-map survey pipeline animation showing live topographic contours, radar sweep, and geotagged field observations syncing onto a GIS map"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setIsHovered(true);
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative w-full max-w-[580px] pb-14 sm:pb-8 select-none ${
        reducedMotion ? "fieldly-hero-static" : ""
      }`}
    >
      {/* Subtle ambient glow behind frosted map viewport */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-[38px] bg-gradient-to-tr from-[#3B7BE5]/20 via-[#789BC7]/15 to-white/30 dark:from-[#3B7BE5]/18 dark:via-[#1e3a5f]/20 dark:to-transparent blur-2xl"
      />

      {/* 3D Tilt Wrapper */}
      <div
        className="relative transition-transform duration-300 ease-out will-change-transform"
        style={
          reducedMotion
            ? undefined
            : {
                transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }
        }
      >
        {/* LAYER 1: Frosted Glass Living Topographic Map & Radar Viewport */}
        <div className="relative overflow-hidden rounded-[30px] bg-white/75 dark:bg-[#0b0f17]/86 backdrop-blur-xl border border-white/85 dark:border-[#243045] shadow-[0_26px_70px_-20px_rgba(24,56,104,0.26),inset_0_1px_0_rgba(255,255,255,0.92)] dark:shadow-[0_30px_80px_-22px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]">
          {/* Subtle top glass sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/55 via-transparent to-[#DCE8F7]/35 dark:from-[#3B7BE5]/10 dark:via-transparent dark:to-[#0f172a]/50"
          />

          {/* Topographic SVG Canvas */}
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            aria-hidden="true"
            className="relative block w-full h-auto"
          >
            <defs>
              <radialGradient id="fieldlyRadarSweepGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity="0.34" />
                <stop offset="65%" stopColor="var(--accent-blue)" stopOpacity="0.1" />
                <stop offset="100%" stopColor="var(--accent-blue)" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="fieldlyArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity="0.4" />
                <stop offset="55%" stopColor="var(--accent-blue)" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#16a34a" stopOpacity="1" />
              </linearGradient>
              <filter id="fieldlyArcGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Faint coordinate grid */}
            <g stroke="var(--accent-blue-soft)" strokeOpacity="0.2" strokeWidth="1">
              {[80, 160, 240, 320, 400, 480].map((x) => (
                <line key={`gx-${x}`} x1={x} y1={0} x2={x} y2={VIEW_H} />
              ))}
              {[80, 160, 240, 320].map((y) => (
                <line key={`gy-${y}`} x1={0} y1={y} x2={VIEW_W} y2={y} />
              ))}
            </g>

            {/* Micro GIS coordinate labels */}
            <g
              fill="var(--text-muted)"
              fontSize="9.5"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              opacity="0.72"
            >
              <text x="18" y="26">6.926°N</text>
              <text x="18" y="256">6.912°N</text>
              <text x="488" y="384">79.87°E</text>
            </g>

            {/* Study area GIS polygon overlay */}
            <path
              d="M 212 120 L 378 118 L 448 238 L 332 286 L 132 214 Z"
              fill="var(--accent-blue)"
              fillOpacity="0.065"
              stroke="var(--accent-blue)"
              strokeOpacity="0.32"
              strokeWidth="1.25"
              strokeDasharray="5 5"
            />

            {/* Connecting survey route lines */}
            <path
              d="M 132 214 L 212 120 L 292 190 L 378 118 L 448 238 L 332 286"
              fill="none"
              stroke="var(--accent-blue)"
              strokeOpacity="0.28"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Layered living topographic elevation contours */}
            <g fill="none">
              {CONTOUR_PATHS.map((contour, idx) => (
                <path
                  key={`contour-${idx}`}
                  d={contour.d}
                  stroke={idx % 2 === 0 ? "var(--accent-blue-soft)" : "var(--accent-blue)"}
                  strokeOpacity={idx % 2 === 0 ? 0.42 : 0.32}
                  strokeWidth={contour.strokeWidth}
                  className="fieldly-hero-contour"
                  style={{ animationDelay: contour.delay }}
                />
              ))}
            </g>

            {/* Sweeping radar sector centered on anchor pin (292, 190) */}
            <g className="fieldly-hero-radar-sweep">
              <path
                d="M 292 190 L 292 54 A 136 136 0 0 1 408 118 Z"
                fill="url(#fieldlyRadarSweepGrad)"
              />
            </g>

            {/* Concentric expanding radar rings */}
            {[0, 1.2, 2.4].map((delaySec) => (
              <circle
                key={`ring-${delaySec}`}
                cx="292"
                cy="190"
                r="46"
                fill="none"
                stroke="var(--accent-blue)"
                strokeWidth="1.5"
                className="fieldly-hero-radar-ring"
                style={{ animationDelay: `${delaySec}s` }}
              />
            ))}

            {/* Central anchor pin */}
            <g>
              <circle cx="292" cy="190" r="10" fill="var(--accent-blue)" fillOpacity="0.18" />
              <circle
                cx="292"
                cy="190"
                r="5.5"
                fill="var(--accent-blue)"
                stroke="var(--bg-surface)"
                strokeWidth="2.2"
              />
            </g>

            {/* Secondary ambient geospatial nodes */}
            {AMBIENT_NODES.map((node) => (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="10"
                  fill="var(--accent-blue)"
                  fillOpacity="0.16"
                  className="fieldly-hero-ambient-node"
                  style={{ animationDelay: node.delay }}
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="4"
                  fill="var(--accent-blue-soft)"
                  stroke="var(--bg-surface)"
                  strokeWidth="1.8"
                />
              </g>
            ))}

            {/* Glowing curved Field-to-Map telemetry arc */}
            <g key={`arc-${activeRecord.id}-${cycleNonce}`}>
              {/* Subtle persistent guide arc */}
              <path
                d={activeRecord.arcPath}
                fill="none"
                stroke="var(--accent-blue)"
                strokeOpacity="0.18"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Animated glowing telemetry arc */}
              <path
                d={activeRecord.arcPath}
                fill="none"
                stroke="url(#fieldlyArcGrad)"
                strokeWidth="2.6"
                strokeLinecap="round"
                filter="url(#fieldlyArcGlow)"
                className="fieldly-hero-arc-line"
              />
              {/* Traveling signal packet */}
              {!reducedMotion && (
                <path
                  d={activeRecord.arcPath}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  className="fieldly-hero-arc-packet"
                />
              )}
            </g>

            {/* Arrival pin pulse ripple at the active node */}
            {phaseSynced && !reducedMotion && (
              <circle
                key={`ripple-${activeRecord.id}-${cycleNonce}`}
                cx={activeRecord.nodeX}
                cy={activeRecord.nodeY}
                r="11"
                fill="none"
                stroke="#16a34a"
                strokeWidth="2.2"
                className="fieldly-hero-pin-ripple"
              />
            )}
          </svg>

          {/* Interactive Primary Survey Node Hit Targets (aligned with SVG % coordinates) */}
          {FIELD_RECORDS.map((record, idx) => {
            const isActive = idx === activeIndex;
            const leftPct = `${(record.nodeX / VIEW_W) * 100}%`;
            const topPct = `${(record.nodeY / VIEW_H) * 100}%`;
            return (
              <button
                key={record.id}
                type="button"
                onClick={() => handleSelectRecord(idx)}
                onMouseEnter={() => {
                  setIsHovered(true);
                  handleSelectRecord(idx);
                }}
                aria-label={`Inspect ${record.title} (${record.coordinates})`}
                aria-pressed={isActive}
                style={{ left: leftPct, top: topPct }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center h-9 w-9 rounded-full focus-visible:outline-2 focus-visible:outline-[var(--accent-blue)]"
              >
                <span
                  className={`flex items-center justify-center rounded-full border-2 border-white dark:border-[#0b0f17] shadow-md transition-all duration-200 ${
                    isActive
                      ? "h-5 w-5 bg-[#16a34a] scale-110 ring-4 ring-[#16a34a]/25"
                      : "h-3.5 w-3.5 bg-[var(--accent-blue)] group-hover:scale-125 group-hover:ring-4 group-hover:ring-[var(--accent-blue)]/25"
                  }`}
                />
                {/* Compact tooltip pill on active or hover (hidden on very tiny widths if near edge) */}
                <span
                  className={`pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold border shadow-xs transition-all duration-200 ${
                    isActive
                      ? "opacity-100 translate-y-0 bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)]"
                      : "opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)]"
                  }`}
                >
                  {record.title}
                </span>
              </button>
            );
          })}

          {/* LAYER 2: Top-Right Live Layer Telemetry Pill */}
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 inline-flex items-center gap-2 rounded-full bg-[var(--bg-surface)]/92 backdrop-blur-md border border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] shadow-sm">
            <span className="relative flex h-2 w-2 shrink-0">
              {!reducedMotion && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16a34a] opacity-70" />
              )}
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#16a34a]" />
            </span>
            <span className="tabular-nums">{syncedCount} synced</span>
            <span aria-hidden="true" className="h-3 w-px bg-[var(--border-subtle)]" />
            <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
              <Radio className="h-3 w-3 text-[var(--accent-blue)]" />
              {activeRecord.precision}
            </span>
          </div>

          {/* Subtle top-left map layer badge */}
          <div className="hidden sm:inline-flex absolute top-4 left-4 z-20 items-center gap-1.5 rounded-full bg-[var(--bg-surface)]/80 backdrop-blur-md border border-[var(--border-subtle)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-secondary)]">
            <MapPin className="h-3 w-3 text-[var(--accent-blue)]" />
            Live GIS Layer
          </div>
        </div>

        {/* LAYER 3: Floating Glass Field Capture Card (Overlapping Bottom-Left Edge) */}
        <div
          key={`card-${activeRecord.id}`}
          className="fieldly-hero-card-enter absolute left-3 right-3 sm:left-4 sm:right-auto sm:w-[322px] -bottom-11 sm:-bottom-5 z-30 rounded-[22px] bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-subtle)] p-3.5 sm:p-4 shadow-[0_18px_42px_-12px_rgba(17,28,52,0.28)] dark:shadow-[0_20px_48px_-12px_rgba(0,0,0,0.92)]"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-soft-blue)] text-[var(--accent-blue)]">
                <ActiveIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                  {activeRecord.title}
                </p>
                <p className="text-[10px] sm:text-[11px] text-[var(--text-secondary)] truncate">
                  {activeRecord.category}
                </p>
              </div>
            </div>

            {/* Live Status Transition Pill */}
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors duration-300"
              style={{
                backgroundColor: phaseSynced
                  ? "var(--status-verified-bg)"
                  : showWarningStyle
                  ? "var(--status-warning-bg)"
                  : "var(--status-submitted-bg)",
                color: phaseSynced
                  ? "var(--status-verified-text)"
                  : showWarningStyle
                  ? "var(--status-warning-text)"
                  : "var(--status-submitted-text)",
              }}
            >
              {phaseSynced ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : showWarningStyle ? (
                <WifiOff className="h-3 w-3" />
              ) : (
                <Radio className="h-3 w-3" />
              )}
              {badgeText}
            </span>
          </div>

          <p className="mt-2 text-[11px] text-[var(--text-secondary)] truncate">
            {activeRecord.detailLine}
          </p>

          <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono text-[var(--text-muted)] truncate">
              {activeRecord.coordinates}
            </span>

            {/* Interactive Record Step Dots */}
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Sample field observations">
              {FIELD_RECORDS.map((rec, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`Show ${rec.title}`}
                    onClick={() => handleSelectRecord(idx)}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      selected
                        ? "w-5 bg-[var(--accent-blue)]"
                        : "w-1.5 bg-[var(--border-strong)] hover:bg-[var(--text-muted)]"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
