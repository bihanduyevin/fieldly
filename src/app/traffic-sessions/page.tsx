"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Play,
  Plus,
  Timer,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useFieldly } from "@/context/FieldlyContext";
import {
  DEFAULT_TRAFFIC_MOVEMENTS,
  TrafficSession,
  isTrafficSurvey,
} from "@/lib/domain";

export default function TrafficSessionsPage() {
  const {
    projects,
    surveys,
    trafficSessions,
    createTrafficSession,
    claimTrafficTeam,
    markTrafficReady,
    startTrafficSession,
    submitTrafficReport,
  } = useFieldly();

  const trafficSurveys = useMemo(
    () => surveys.filter((s) => s.status === "published" && isTrafficSurvey(s.published_questions)),
    [surveys]
  );

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    trafficSessions[0]?.id ?? null
  );
  const [createOpen, setCreateOpen] = useState(false);

  // Setup state
  const [surveyId, setSurveyId] = useState(trafficSurveys[0]?.id ?? "");
  const [site, setSite] = useState("");
  const [minutes, setMinutes] = useState(10);
  const [comparison, setComparison] = useState(false);
  const [directions, setDirections] = useState<string[]>([...DEFAULT_TRAFFIC_MOVEMENTS]);
  const [teams, setTeams] = useState<{ name: string; direction: string; comparison: boolean }[]>([
    { name: "Team 1", direction: DEFAULT_TRAFFIC_MOVEMENTS[0], comparison: false },
    { name: "Team 2", direction: DEFAULT_TRAFFIC_MOVEMENTS[1], comparison: false },
  ]);

  // Live session ticker & local tally
  const [nowMs, setNowMs] = useState(Date.now());
  const [localCounts, setLocalCounts] = useState<Record<string, Record<string, number>>>({});
  const [activeDirection, setActiveDirection] = useState<string>("");

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const session: TrafficSession | undefined = trafficSessions.find(
    (s) => s.id === selectedSessionId
  );
  const myTeam = session?.teams.find((t) => t.mine);

  const startMs = session?.starts_at ? new Date(session.starts_at).getTime() : null;
  const endMs = session?.ends_at ? new Date(session.ends_at).getTime() : null;
  const inCountdown = Boolean(startMs && nowMs < startMs);
  const isRunning = Boolean(startMs && endMs && nowMs >= startMs && nowMs < endMs);
  const hasEnded = Boolean(endMs && nowMs >= endMs);

  const handleTap = (cat: string) => {
    if (!session || !myTeam || !isRunning) return;
    const dir = myTeam.direction ?? activeDirection ?? session.directions[0];
    setLocalCounts((prev) => ({
      ...prev,
      [dir]: {
        ...(prev[dir] ?? {}),
        [cat]: ((prev[dir] ?? {})[cat] ?? 0) + 1,
      },
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenSurvey = trafficSurveys.find((s) => s.id === (surveyId || trafficSurveys[0]?.id));
    if (!chosenSurvey || !site.trim()) return;
    const res = await createTrafficSession({
      projectId: chosenSurvey.project_id,
      surveyId: chosenSurvey.id,
      site,
      seconds: Math.max(1, minutes) * 60,
      directions: directions.filter((d) => d.trim()),
      comparison,
      teams,
    });
    if (res.session) {
      setCreateOpen(false);
      setSite("");
      setSelectedSessionId(res.session.id);
    }
  };

  return (
    <AppShell breadcrumb="Traffic Count Sessions">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Shared Traffic Count Sessions</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Coordinate multi-team directional counts with a shared 3-second countdown, comparison QA mode, and offline resilience.
          </p>
        </div>
        <button
          type="button"
          disabled={trafficSurveys.length === 0}
          onClick={() => {
            setSurveyId(trafficSurveys[0]?.id ?? "");
            setCreateOpen(true);
          }}
          className="fieldly-pill-btn px-5 py-2.5 text-sm self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New traffic session
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Session List */}
        <div className="lg:col-span-4 space-y-3">
          {trafficSessions.map((ts) => {
            const proj = projects.find((p) => p.id === ts.project_id);
            const active = ts.id === selectedSessionId;
            return (
              <button
                key={ts.id}
                type="button"
                onClick={() => {
                  setSelectedSessionId(ts.id);
                  setActiveDirection(ts.directions[0] ?? "");
                }}
                className={`w-full text-left fieldly-card p-4 transition border ${
                  active ? "border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-blue)]">
                    <Timer className="h-3.5 w-3.5" />
                    {Math.round(ts.seconds / 60)} min
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    {ts.teams.length} teams
                  </span>
                </div>
                <p className="mt-1.5 text-base font-bold">{ts.site}</p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {proj?.title} · {ts.starts_at ? "Started" : "Waiting in lobby"}
                </p>
              </button>
            );
          })}
          {trafficSessions.length === 0 && (
            <div className="fieldly-card p-6 text-center text-sm text-[var(--text-secondary)]">
              No shared traffic sessions yet. Publish a Traffic Survey to create one.
            </div>
          )}
        </div>

        {/* Active Session Lobby & Live Counter */}
        <div className="lg:col-span-8">
          {session ? (
            <div className="fieldly-card p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">{session.site}</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Planned duration: {Math.round(session.seconds / 60)} min ·{" "}
                    {session.comparison ? "Comparison QA enabled" : "Standard movements"}
                  </p>
                </div>
                {!session.starts_at && (
                  <button
                    type="button"
                    onClick={() => void startTrafficSession(session.id)}
                    className="fieldly-pill-btn px-5 py-2.5 text-xs"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Start shared 3s countdown
                  </button>
                )}
              </div>

              {/* Live Timer Banner */}
              {session.starts_at && (
                <div className="rounded-2xl fieldly-hero-gradient border border-[#C6D8F0] p-5 text-center">
                  {inCountdown && startMs && (
                    <>
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-blue)]">
                        Get ready — starting in
                      </p>
                      <p className="text-5xl font-extrabold tabular-nums mt-1">
                        {Math.max(1, Math.ceil((startMs - nowMs) / 1000))}
                      </p>
                    </>
                  )}
                  {isRunning && endMs && (
                    <>
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                        Counting live — offline resilient
                      </p>
                      <p className="text-4xl font-extrabold tabular-nums mt-1">
                        {Math.floor((endMs - nowMs) / 60000)}:
                        {String(Math.floor(((endMs - nowMs) % 60000) / 1000)).padStart(2, "0")}
                      </p>
                    </>
                  )}
                  {hasEnded && (
                    <>
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Counting window complete
                      </p>
                      <p className="text-lg font-bold mt-1">
                        Review and submit your final count below
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* Team Assignments */}
              <div>
                <h3 className="text-sm font-bold mb-2.5 flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  Team assignments
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {session.teams.map((t) => (
                    <div
                      key={t.id}
                      className={`rounded-2xl border p-4 ${
                        t.mine
                          ? "border-[var(--text-primary)] bg-[var(--bg-soft-blue)]/30"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">
                            {t.name}
                            {t.comparison && (
                              <span className="ml-1.5 rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] px-2 py-0.5 text-[10px]">
                                Comparison
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {t.direction ?? "All movements (solo)"}
                          </p>
                        </div>
                        {t.ready && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        {!t.claimed && !myTeam && !hasEnded && (
                          <button
                            type="button"
                            onClick={() => void claimTrafficTeam(session.id, t.id)}
                            className="fieldly-pill-btn px-3.5 py-1.5 text-xs"
                          >
                            Claim team
                          </button>
                        )}
                        {t.mine && !t.ready && !session.starts_at && (
                          <button
                            type="button"
                            onClick={() => void markTrafficReady(session.id, t.id)}
                            className="fieldly-pill-btn px-3.5 py-1.5 text-xs"
                          >
                            Mark ready
                          </button>
                        )}
                        {t.report && (
                          <span className="text-xs font-semibold text-[var(--accent-blue)]">
                            {t.report.final ? "Final count submitted" : `Synced rev ${t.revision}`}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active Tally Pads when user has claimed a team */}
              {myTeam && session.starts_at && (
                <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">
                      Your tally ({myTeam.direction ?? activeDirection})
                    </h3>
                    {hasEnded && !myTeam.report?.final && (
                      <button
                        type="button"
                        onClick={() =>
                          void submitTrafficReport(
                            session.id,
                            myTeam.id,
                            localCounts,
                            session.starts_at!,
                            session.ends_at!,
                            true
                          )
                        }
                        className="fieldly-pill-btn px-4 py-2 text-xs"
                      >
                        Submit final count
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {session.categories.map((cat) => {
                      const dir = myTeam.direction ?? activeDirection ?? session.directions[0];
                      const count = (localCounts[dir] ?? {})[cat] ?? 0;
                      return (
                        <button
                          key={cat}
                          type="button"
                          disabled={!isRunning}
                          onClick={() => handleTap(cat)}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5 text-left hover:border-[var(--text-primary)] active:scale-[0.98] disabled:opacity-50 transition"
                        >
                          <p className="text-2xl font-bold tabular-nums">{count}</p>
                          <p className="text-xs font-semibold mt-0.5">{cat}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="fieldly-card p-10 text-center text-sm text-[var(--text-secondary)]">
              Select a traffic session on the left to open the lobby and synchronized counter.
            </div>
          )}
        </div>
      </div>

      {/* Create Traffic Session Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
          <div className="fieldly-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">New traffic count session</h2>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Published Traffic Survey
                </label>
                <select
                  value={surveyId}
                  onChange={(e) => setSurveyId(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm"
                >
                  {trafficSurveys.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Junction / Site name
                </label>
                <input
                  type="text"
                  required
                  value={site}
                  onChange={(e) => setSite(e.target.value)}
                  placeholder="e.g. Central Station North Approach"
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Duration (minutes)
                </label>
                <div className="flex flex-wrap gap-2">
                  {[5, 10, 15, 30].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinutes(m)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold border ${
                        minutes === m
                          ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      {m} min
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] p-3 text-xs font-semibold">
                <span>Enable comparison mode (double-observe movements)</span>
                <input
                  type="checkbox"
                  checked={comparison}
                  onChange={(e) => setComparison(e.target.checked)}
                  className="accent-[#111318]"
                />
              </label>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Movements (one per line)
                </label>
                <textarea
                  rows={2}
                  value={directions.join("\n")}
                  onChange={(e) => {
                    const nextDirs = e.target.value.split("\n");
                    setDirections(nextDirs);
                    setTeams((prev) =>
                      prev.map((t, i) => ({ ...t, direction: nextDirs[i] || nextDirs[0] || "" }))
                    );
                  }}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="fieldly-pill-btn px-5 py-2 text-xs">
                  Create session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
