"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Lock,
  MessageSquare,
  Mic,
  Play,
  ShieldCheck,
  Volume2,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge, UserAvatar } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";
import { formatRelativeTime, isInterviewSurvey } from "@/lib/domain";
import { getAudioClipBlob } from "@/lib/offline-store";

export default function InterviewsPage() {
  const { projects, surveys, submissions } = useFieldly();
  const [playingClip, setPlayingClip] = useState<string | null>(null);
  const [audioMsg, setAudioMsg] = useState<string | null>(null);

  const interviewSurveys = useMemo(
    () => surveys.filter((s) => isInterviewSurvey(s.draft_questions) || isInterviewSurvey(s.published_questions)),
    [surveys]
  );

  const interviewSubmissions = useMemo(
    () => submissions.filter((sub) => isInterviewSurvey(sub.questions)),
    [submissions]
  );

  const handlePlayLocalClip = async (clipId: string) => {
    setAudioMsg(null);
    const blob = await getAudioClipBlob(clipId);
    if (!blob) {
      setAudioMsg("Private audio clip is stored in Supabase Storage or on the collector's device.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    setPlayingClip(clipId);
    audio.onended = () => {
      setPlayingClip(null);
      URL.revokeObjectURL(url);
    };
    await audio.play();
  };

  return (
    <AppShell breadcrumb="Interviews">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Field interviews</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Consent-gated community interviews with server-enforced location privacy and private audio recordings.
          </p>
        </div>
        {interviewSurveys[0] && (
          <Link
            href={`/collect/${interviewSurveys[0].id}`}
            className="fieldly-pill-btn px-5 py-2.5 text-sm self-start sm:self-auto"
          >
            <Play className="h-4 w-4" />
            Start interview
          </Link>
        )}
      </div>

      {/* Privacy Notice Banner */}
      <div className="fieldly-card p-5 mb-6 flex items-start gap-3.5 bg-[var(--bg-soft-blue)]/40 border-[#C6D8F0]">
        <ShieldCheck className="h-5 w-5 text-[var(--accent-blue)] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[var(--text-secondary)] space-y-1">
          <p className="font-bold text-[var(--text-primary)]">Interview Privacy Guarantees</p>
          <p>
            When <strong>Hide interview locations</strong> is enabled on a project, GPS coordinates are stripped on the server from maps and exports across all versions. Optional 90-second audio clips require separate recording consent, are playable only by the submitting collector and project owner/admin, and are never included in CSV or GeoJSON exports.
          </p>
        </div>
      </div>

      {/* Interview Surveys */}
      <section className="mb-8">
        <h2 className="text-base font-bold mb-3">Interview forms ({interviewSurveys.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {interviewSurveys.map((s) => {
            const proj = projects.find((p) => p.id === s.project_id);
            return (
              <div key={s.id} className="fieldly-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                      <MessageSquare className="h-5 w-5" />
                    </span>
                    <StatusBadge status={s.status} />
                  </div>
                  <h3 className="mt-3 text-base font-bold">{s.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {proj?.title} · {s.submissions_count} interviews
                  </p>
                  {proj?.hide_interview_locations && (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                      <Lock className="h-3 w-3" /> Locations masked
                    </span>
                  )}
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
                  <Link
                    href={`/surveys/${s.id}`}
                    className="rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                  >
                    Edit form
                  </Link>
                  {s.status === "published" && (
                    <Link href={`/collect/${s.id}`} className="fieldly-pill-btn px-4 py-1.5 text-xs">
                      Start interview
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
          {interviewSurveys.length === 0 && (
            <div className="fieldly-card p-6 col-span-full text-sm text-[var(--text-secondary)]">
              No interview forms yet. Create a survey using the <strong>Interviews</strong> template to enable consent gating and private recordings.
            </div>
          )}
        </div>
      </section>

      {/* Recorded Interviews */}
      <section>
        <h2 className="text-base font-bold mb-3">Completed interviews ({interviewSubmissions.length})</h2>
        {audioMsg && (
          <p className="mb-3 text-xs font-medium text-[var(--text-secondary)]">{audioMsg}</p>
        )}
        <div className="space-y-4">
          {interviewSubmissions.map((sub) => {
            const consentQ = sub.questions[0];
            const consented = sub.answers[consentQ?.id] === true;
            const clipEntries = Object.entries(sub.clips ?? {});
            return (
              <article key={sub.id} className="fieldly-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={sub.collector_name} size={36} />
                    <div>
                      <p className="text-sm font-bold">{sub.survey_title}</p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {sub.collector_name} · {formatRelativeTime(sub.captured_at)} · v{sub.version_number}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        consented
                          ? "bg-[var(--status-verified-bg)] text-[var(--status-verified-text)]"
                          : "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]"
                      }`}
                    >
                      {consented ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      {consented ? "Consent granted" : "Consent declined"}
                    </span>
                    {sub.location_hidden && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                        <Lock className="h-3 w-3" /> Location hidden
                      </span>
                    )}
                    <StatusBadge status={sub.review_status} />
                  </div>
                </div>

                {consented && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                    {sub.questions.slice(1).map((q) => {
                      const ans = sub.answers[q.id];
                      const clipId = sub.clips?.[q.id];
                      if (ans === undefined && !clipId) return null;
                      return (
                        <div key={q.id} className="rounded-2xl bg-[var(--bg-surface-muted)] p-3.5 text-sm">
                          <p className="text-xs font-semibold text-[var(--text-secondary)]">{q.label}</p>
                          {ans !== undefined && (
                            <p className="mt-1 text-[var(--text-primary)]">{String(ans)}</p>
                          )}
                          {clipId && (
                            <button
                              type="button"
                              onClick={() => void handlePlayLocalClip(clipId)}
                              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold"
                            >
                              {playingClip === clipId ? (
                                <Volume2 className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                              ) : (
                                <Mic className="h-3.5 w-3.5" />
                              )}
                              {playingClip === clipId ? "Playing private clip…" : "Play private recording"}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {clipEntries.length > 0 && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {clipEntries.length} private audio recording(s) attached — restricted to submitting collector and project owner/admin.
                  </p>
                )}
              </article>
            );
          })}
          {interviewSubmissions.length === 0 && (
            <div className="fieldly-card p-8 text-center text-sm text-[var(--text-secondary)]">
              No completed interviews recorded yet.
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}
