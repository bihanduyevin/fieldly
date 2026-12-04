"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bike,
  Bus,
  Car,
  Footprints,
  Pause,
  Play,
  Plus,
  Truck,
  Undo2,
  Vibrate,
} from "lucide-react";
import { DEFAULT_TRAFFIC_MOVEMENTS, TrafficAnswer } from "@/lib/domain";

function categoryIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes("car")) return Car;
  if (n.includes("bus")) return Bus;
  if (n.includes("truck")) return Truck;
  if (n.includes("bicycle") || n.includes("bike") || n.includes("motor")) return Bike;
  if (n.includes("pedestrian") || n.includes("walk")) return Footprints;
  return Car;
}

export function TrafficCounterControl({
  categories,
  value,
  localState,
  onChange,
}: {
  categories: string[];
  value?: TrafficAnswer;
  localState?: { direction: string; directions: string[]; history: [string, string][] };
  onChange: (
    nextAnswer: TrafficAnswer | undefined,
    nextLocal: { direction: string; directions: string[]; history: [string, string][] }
  ) => void;
}) {
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState<string | null>(value?.started_at ?? null);
  const [endedAt, setEndedAt] = useState<string | null>(value?.ended_at ?? null);
  const [baseActiveMs, setBaseActiveMs] = useState<number>(value?.active_ms ?? 0);
  const [runStartEpoch, setRunStartEpoch] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState<number>(Date.now());
  const [counts, setCounts] = useState<Record<string, Record<string, number>>>(value?.counts ?? {});
  const [directions, setDirections] = useState<string[]>(
    localState?.directions?.length ? localState.directions : [...DEFAULT_TRAFFIC_MOVEMENTS]
  );
  const [direction, setDirection] = useState<string>(
    localState?.direction || DEFAULT_TRAFFIC_MOVEMENTS[0]
  );
  const [history, setHistory] = useState<[string, string][]>(localState?.history ?? []);
  const [vibration, setVibration] = useState(false);
  const [newDir, setNewDir] = useState("");
  const [showAddDir, setShowAddDir] = useState(false);

  const activeMs = baseActiveMs + (running && runStartEpoch ? Math.max(0, nowTick - runStartEpoch) : 0);

  const emit = (
    nextCounts: Record<string, Record<string, number>>,
    nextStarted: string | null,
    nextEnded: string | null,
    nextActiveMs: number,
    nextDir: string,
    nextDirs: string[],
    nextHist: [string, string][]
  ) => {
    const answer: TrafficAnswer | undefined = nextStarted
      ? {
          started_at: nextStarted,
          ended_at: nextEnded ?? new Date().toISOString(),
          active_ms: Math.round(nextActiveMs),
          counts: nextCounts,
        }
      : undefined;
    onChange(answer, { direction: nextDir, directions: nextDirs, history: nextHist });
  };

  const pauseRef = useRef<() => void>(() => {});
  pauseRef.current = () => {
    if (!running || !runStartEpoch) return;
    const delta = Date.now() - runStartEpoch;
    const totalMs = baseActiveMs + delta;
    const endIso = new Date().toISOString();
    setBaseActiveMs(totalMs);
    setRunStartEpoch(null);
    setEndedAt(endIso);
    setRunning(false);
    emit(counts, startedAt, endIso, totalMs, direction, directions, history);
  };

  // Auto-pause when tab is backgrounded (matches old app WidgetsBindingObserver behavior)
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) pauseRef.current();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [running]);

  const handleToggle = () => {
    if (running) {
      pauseRef.current();
    } else {
      const startIso = startedAt ?? new Date().toISOString();
      const epoch = Date.now();
      setStartedAt(startIso);
      setRunStartEpoch(epoch);
      setNowTick(epoch);
      setRunning(true);
      emit(counts, startIso, endedAt, baseActiveMs, direction, directions, history);
    }
  };

  const handleTap = (cat: string) => {
    if (!running) return;
    if (vibration && typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(20);
    }
    const dirCounts = { ...(counts[direction] ?? {}) };
    dirCounts[cat] = (dirCounts[cat] ?? 0) + 1;
    const nextCounts = { ...counts, [direction]: dirCounts };
    const nextHist: [string, string][] = [...history, [direction, cat] as [string, string]].slice(-1000);
    setCounts(nextCounts);
    setHistory(nextHist);
    emit(nextCounts, startedAt, new Date().toISOString(), activeMs, direction, directions, nextHist);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const nextHist = history.slice(0, -1);
    const [dir, cat] = history[history.length - 1];
    const dirCounts = { ...(counts[dir] ?? {}) };
    dirCounts[cat] = Math.max(0, (dirCounts[cat] ?? 1) - 1);
    const nextCounts = { ...counts, [dir]: dirCounts };
    setCounts(nextCounts);
    setHistory(nextHist);
    emit(nextCounts, startedAt, endedAt, activeMs, direction, directions, nextHist);
  };

  const totalCount = Object.values(counts).reduce(
    (sum, d) => sum + Object.values(d).reduce((a, b) => a + b, 0),
    0
  );
  const secs = Math.floor(activeMs / 1000);
  const formatted = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-3xl font-bold tabular-nums">{formatted}</p>
            <p className="text-xs text-[var(--text-secondary)]">
              {running ? "Counting active" : startedAt ? "Paused" : "Ready"} · {totalCount} total counted
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggle}
            className="fieldly-pill-btn px-5 py-2.5 text-xs"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? "Pause count" : startedAt ? "Resume count" : "Start count"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Travel direction"
          value={direction}
          onChange={(e) => {
            setDirection(e.target.value);
            emit(counts, startedAt, endedAt, activeMs, e.target.value, directions, history);
          }}
          className="flex-1 min-w-[180px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm font-semibold"
        >
          {directions.map((d) => (
            <option key={d} value={d}>
              Direction: {d}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowAddDir((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold"
        >
          <Plus className="h-3.5 w-3.5" />
          Direction
        </button>
      </div>

      {showAddDir && (
        <div className="flex gap-2">
          <input
            type="text"
            value={newDir}
            onChange={(e) => setNewDir(e.target.value)}
            placeholder="e.g. Northbound right turn"
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              const clean = newDir.trim();
              if (!clean) return;
              const nextDirs = Array.from(new Set([...directions, clean]));
              setDirections(nextDirs);
              setDirection(clean);
              setNewDir("");
              setShowAddDir(false);
              emit(counts, startedAt, endedAt, activeMs, clean, nextDirs, history);
            }}
            className="fieldly-pill-btn px-4 py-2 text-xs"
          >
            Add
          </button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={history.length === 0}
          onClick={handleUndo}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-35"
        >
          <Undo2 className="h-3.5 w-3.5" />
          Undo last count
        </button>
        <button
          type="button"
          onClick={() => setVibration((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition ${
            vibration
              ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent"
              : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
          }`}
        >
          <Vibrate className="h-3.5 w-3.5" />
          Haptic
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {categories.map((cat) => {
          const Icon = categoryIcon(cat);
          const count = counts[direction]?.[cat] ?? 0;
          return (
            <button
              key={cat}
              type="button"
              disabled={!running}
              onClick={() => handleTap(cat)}
              aria-label={`Add ${cat}, ${count} counted`}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left hover:border-[var(--text-primary)] active:scale-[0.98] disabled:opacity-50 transition"
            >
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-[var(--accent-blue)]" />
                <span className="text-2xl font-bold tabular-nums">{count}</span>
              </div>
              <p className="mt-1.5 text-xs font-semibold text-[var(--text-primary)] truncate">{cat}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
