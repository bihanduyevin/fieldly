"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bike,
  Bus,
  Camera,
  Car,
  CheckCircle2,
  Compass,
  Footprints,
  MapPin,
  Mic,
  Save,
  Square,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SurveyMap } from "@/components/SurveyMap";
import { TrafficCounterControl } from "@/components/TrafficCounterControl";
import { NoiseCaptureControl } from "@/components/NoiseCaptureControl";
import { useFieldly } from "@/context/FieldlyContext";
import {
  GeometryAnswer,
  GpsAnswer,
  LocalDraft,
  NoiseAnswer,
  SurveyQuestion,
  TrafficAnswer,
  acceptsAudioClip,
  getVisibleQuestions,
  isInterviewSurvey,
  makeId,
  validateDraftAnswers,
} from "@/lib/domain";
import {
  INTERVIEW_MAX_SECONDS,
  INTERVIEW_SAMPLE_RATE,
  encodeMonoWav,
  sanitizeImageToJpeg,
} from "@/lib/media";
import {
  deleteAudioClipBlob,
  deletePhotoBlob,
  getAudioClipBlob,
  getPhotoBlob,
  saveAudioClipBlob,
  savePhotoBlob,
} from "@/lib/offline-store";

function choiceOptionIcon(label: string) {
  const s = label.toLowerCase();
  if (s.includes("walk")) return Footprints;
  if (s.includes("bicycle") || s.includes("bike")) return Bike;
  if (s.includes("bus") || s.includes("public") || s.includes("transit")) return Bus;
  if (s.includes("car")) return Car;
  return null;
}

function CollectRunner() {
  const params = useParams<{ surveyId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const draftIdParam = searchParams.get("draft");

  const {
    user,
    projects,
    surveys,
    localDrafts,
    isOnline,
    saveDraft,
    queueDraftForSync,
  } = useFieldly();

  const survey = surveys.find((s) => s.id === params.surveyId);
  const project = projects.find((p) => p.id === survey?.project_id);

  const [draft, setDraft] = useState<LocalDraft | null>(null);
  const [stepMode, setStepMode] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecordId, setSubmittedRecordId] = useState<string | null>(null);
  const [locatingQ, setLocatingQ] = useState<string | null>(null);
  const [pinPickerQ, setPinPickerQ] = useState<string | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});

  // Interview audio recording state
  const [consentPromptQ, setConsentPromptQ] = useState<string | null>(null);
  const [recordingQ, setRecordingQ] = useState<string | null>(null);
  const [recSeconds, setRecSeconds] = useState(0);
  const stopAudioRef = useRef<(() => Promise<void>) | null>(null);

  // Initialize or restore draft
  useEffect(() => {
    if (!user || !survey || !project) return;
    if (draftIdParam) {
      const existing = localDrafts.find((d) => d.id === draftIdParam);
      if (existing) {
        setDraft(existing);
        return;
      }
    }
    const questions =
      survey.published_questions.length > 0
        ? survey.published_questions
        : survey.draft_questions;
    const fresh: LocalDraft = {
      id: makeId(),
      owner_id: user.id,
      project_id: project.id,
      project_title: project.title,
      survey_id: survey.id,
      survey_title: survey.title,
      version_id: survey.published_version_id ?? makeId(),
      version_number: survey.published_version_number ?? 1,
      manual_pin: survey.manual_pin,
      questions,
      answers: {},
      traffic_local: {},
      photos: {},
      clips: {},
      state: "draft",
      error: null,
      captured_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setDraft(fresh);
  }, [user?.id, survey?.id, project?.id, draftIdParam]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load photo previews from IndexedDB
  useEffect(() => {
    if (!draft) return;
    let active = true;
    const urls: string[] = [];
    async function hydrate() {
      const map: Record<string, string> = {};
      for (const pid of Object.keys(draft!.photos)) {
        const blob = await getPhotoBlob(pid);
        if (blob && active) {
          const url = URL.createObjectURL(blob);
          urls.push(url);
          map[pid] = url;
        }
      }
      if (active) setPhotoUrls(map);
    }
    void hydrate();
    return () => {
      active = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [draft?.photos]); // eslint-disable-line react-hooks/exhaustive-deps

  const visibleQuestions = useMemo(
    () => (draft ? getVisibleQuestions(draft.questions, draft.answers) : []),
    [draft]
  );

  if (!survey || !project || !draft) {
    return (
      <AppShell breadcrumb="Field Collection" hideMobileNav>
        <div className="fieldly-card p-10 text-center max-w-md mx-auto">
          <h1 className="text-lg font-bold">Survey unavailable</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Select a published survey to start collecting field responses.
          </p>
          <Link href="/surveys" className="fieldly-pill-btn mt-4 px-5 py-2.5 text-sm">
            Browse surveys
          </Link>
        </div>
      </AppShell>
    );
  }

  const interview = isInterviewSurvey(draft.questions);
  const consentGranted = interview && draft.answers[draft.questions[0].id] === true;
  const consentDeclined = interview && draft.answers[draft.questions[0].id] === false;

  const answeredCount = visibleQuestions.filter((q) => {
    const v = draft.answers[q.id];
    const hasClip = consentGranted && acceptsAudioClip(q) && Boolean(draft.clips[q.id]);
    return (v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)) || hasClip;
  }).length;
  const progressPct =
    visibleQuestions.length === 0
      ? 0
      : Math.round((answeredCount / visibleQuestions.length) * 100);

  const patchDraft = (updater: (prev: LocalDraft) => LocalDraft) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      void saveDraft(next);
      return next;
    });
  };

  const setAnswer = (qid: string, val: unknown) => {
    setErrors((e) => {
      const copy = { ...e };
      delete copy[qid];
      return copy;
    });
    patchDraft((prev) => {
      const nextAnswers = { ...prev.answers };
      if (val === undefined || val === null || val === "") {
        delete nextAnswers[qid];
      } else {
        nextAnswers[qid] = val;
      }
      // If interview consent switched to false, clear all other answers & media
      if (prev.questions[0]?.id === qid && prev.questions[0].type === "consent" && val === false) {
        for (const pid of Object.keys(prev.photos)) void deletePhotoBlob(pid);
        for (const cid of Object.values(prev.clips)) void deleteAudioClipBlob(cid);
        return {
          ...prev,
          answers: { [qid]: false },
          photos: {},
          clips: {},
        };
      }
      return { ...prev, answers: nextAnswers };
    });
  };

  const captureGps = (qid: string) => {
    if (!navigator.geolocation) {
      setErrors((e) => ({ ...e, [qid]: "Browser GPS is unavailable. Use manual pin if enabled." }));
      return;
    }
    setLocatingQ(qid);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingQ(null);
        const gps: GpsAnswer = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lon: Number(pos.coords.longitude.toFixed(6)),
          accuracy_m: Number(pos.coords.accuracy.toFixed(1)),
          method: "gps",
          timestamp: new Date(pos.timestamp).toISOString(),
        };
        setAnswer(qid, gps);
      },
      (err) => {
        setLocatingQ(null);
        setErrors((e) => ({
          ...e,
          [qid]:
            err.code === err.PERMISSION_DENIED
              ? "Location permission denied. Your draft is saved—allow GPS or drop a manual pin."
              : "Could not acquire GPS signal. Retry outdoors or drop a manual pin.",
        }));
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const handlePhotoSelect = async (qid: string, file: File | undefined) => {
    if (!file) return;
    try {
      const cleanJpeg = await sanitizeImageToJpeg(file);
      const photoId = makeId();
      await savePhotoBlob(photoId, cleanJpeg);
      const prevId = draft.answers[qid] as string | undefined;
      patchDraft((prev) => {
        const nextPhotos = { ...prev.photos, [photoId]: `photo-${photoId}.jpg` };
        if (prevId) delete nextPhotos[prevId];
        return {
          ...prev,
          photos: nextPhotos,
          answers: { ...prev.answers, [qid]: photoId },
        };
      });
      if (prevId) await deletePhotoBlob(prevId);
    } catch {
      setErrors((e) => ({ ...e, [qid]: "Could not process photo. Choose a JPEG, PNG, or WebP image." }));
    }
  };

  const startInterviewAudio = async (qid: string) => {
    setConsentPromptQ(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrors((e) => ({ ...e, [qid]: "Microphone unavailable. You can type the answer instead." }));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext({ sampleRate: INTERVIEW_SAMPLE_RATE });
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const chunks: Float32Array[] = [];
      let totalSamples = 0;
      const maxSamples = INTERVIEW_SAMPLE_RATE * INTERVIEW_MAX_SECONDS;

      processor.onaudioprocess = (ev) => {
        const input = ev.inputBuffer.getChannelData(0);
        if (totalSamples < maxSamples) {
          const slice = new Float32Array(input.subarray(0, Math.min(input.length, maxSamples - totalSamples)));
          chunks.push(slice);
          totalSamples += slice.length;
        }
      };

      source.connect(processor);
      processor.connect(ctx.destination);
      setRecordingQ(qid);
      setRecSeconds(0);
      const startEpoch = Date.now();
      const timer = window.setInterval(() => {
        const s = Math.floor((Date.now() - startEpoch) / 1000);
        setRecSeconds(s);
        if (s >= INTERVIEW_MAX_SECONDS) {
          void stopAudioRef.current?.();
        }
      }, 250);

      stopAudioRef.current = async () => {
        window.clearInterval(timer);
        processor.disconnect();
        source.disconnect();
        stream.getTracks().forEach((t) => t.stop());
        await ctx.close();
        setRecordingQ(null);
        stopAudioRef.current = null;

        if (totalSamples < INTERVIEW_SAMPLE_RATE / 2) {
          setErrors((e) => ({ ...e, [qid]: "Recording too short. Try again or type the answer." }));
          return;
        }
        const merged = new Float32Array(totalSamples);
        let offset = 0;
        for (const c of chunks) {
          merged.set(c, offset);
          offset += c.length;
        }
        const wavBlob = encodeMonoWav(merged, INTERVIEW_SAMPLE_RATE);
        const clipId = makeId();
        await saveAudioClipBlob(clipId, wavBlob);
        const prevClip = draft.clips[qid];
        patchDraft((prev) => ({
          ...prev,
          clips: { ...prev.clips, [qid]: clipId },
        }));
        if (prevClip) await deleteAudioClipBlob(prevClip);
      };
    } catch {
      setErrors((e) => ({ ...e, [qid]: "Microphone permission denied. You can still type the answer." }));
    }
  };

  const playClip = async (clipId: string) => {
    const blob = await getAudioClipBlob(clipId);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    await audio.play();
  };

  const handleSaveDraftExit = async () => {
    await saveDraft(draft);
    setNotice("Draft saved on this device.");
    setTimeout(() => router.push("/offline"), 500);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const validationErrors = validateDraftAnswers(
      draft.questions,
      draft.answers,
      draft.photos,
      draft.clips
    );
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setNotice("Please complete the highlighted required questions before submitting.");
      return;
    }
    setSubmitting(true);
    setNotice(null);
    await queueDraftForSync({ ...draft, captured_at: new Date().toISOString() });
    setSubmitting(false);
    setSubmittedRecordId(draft.id);
  };

  // Submission Confirmation Screen
  if (submittedRecordId) {
    return (
      <AppShell breadcrumb="Response Submitted" hideMobileNav>
        <div className="max-w-md mx-auto fieldly-card p-8 text-center mt-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--status-verified-bg)] text-[var(--status-verified-text)]">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-bold">
            {isOnline ? "Response submitted" : "Queued for offline sync"}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {isOnline
              ? `Your response to "${survey.title}" has been recorded with idempotent ID ${submittedRecordId.slice(0, 8)}…`
              : "You are offline. Your response and attachments are safely stored on this device and will sync automatically when you reconnect."}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSubmittedRecordId(null);
                setDraft({
                  ...draft,
                  id: makeId(),
                  answers: {},
                  photos: {},
                  clips: {},
                  traffic_local: {},
                  state: "draft",
                  captured_at: new Date().toISOString(),
                });
                setStepIdx(0);
              }}
              className="fieldly-pill-btn py-3 text-sm"
            >
              Collect another response
            </button>
            <Link
              href="/offline"
              className="rounded-full border border-[var(--border-subtle)] py-3 text-sm font-semibold hover:bg-[var(--bg-surface-muted)]"
            >
              View sync queue
            </Link>
            <Link href="/dashboard" className="text-xs font-semibold text-[var(--text-secondary)] mt-1 hover:underline">
              Return to Overview
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const questionsToRender: SurveyQuestion[] = stepMode
    ? visibleQuestions[stepIdx]
      ? [visibleQuestions[stepIdx]]
      : []
    : visibleQuestions;

  return (
    <AppShell breadcrumb={`Collect · ${survey.title}`} hideMobileNav>
      <div className="max-w-xl mx-auto">
        {/* Compact Collection Top Bar (matches mobile mockup right screen) */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <Link
            href={`/projects/${project.id}`}
            aria-label="Back to project"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="text-center min-w-0 flex-1">
            <h1 className="text-lg font-bold truncate">{survey.title}</h1>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {project.title} · v{draft.version_number}
            </p>
          </div>
          <button
            type="button"
            title="Save draft"
            onClick={() => void handleSaveDraftExit()}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-soft-blue)]"
          >
            <Save className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mb-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)] mb-2">
            <span>
              {stepMode
                ? `Question ${Math.min(stepIdx + 1, visibleQuestions.length)} of ${visibleQuestions.length}`
                : `${answeredCount} of ${visibleQuestions.length} answered`}
            </span>
            <button
              type="button"
              onClick={() => setStepMode((v) => !v)}
              className="text-[var(--accent-blue)] hover:underline"
            >
              {stepMode ? "Show all questions" : "Step-by-step mode"}
            </button>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-soft-blue)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--text-primary)] transition-all duration-300"
              style={{
                width: `${
                  stepMode && visibleQuestions.length > 0
                    ? Math.round(((stepIdx + 1) / visibleQuestions.length) * 100)
                    : progressPct
                }%`,
              }}
            />
          </div>
        </div>

        {notice && (
          <div role="status" className="mb-4 rounded-2xl bg-[var(--bg-soft-blue)] px-4 py-3 text-xs font-semibold">
            {notice}
          </div>
        )}

        {/* Question Cards */}
        <div className="space-y-4">
          {questionsToRender.map((q) => {
            const val = draft.answers[q.id];
            const qErr = errors[q.id];
            const clipId = draft.clips[q.id];
            const gpsVal = q.type === "gps" ? (val as GpsAnswer | undefined) : undefined;
            const geomVal = q.type === "geometry" ? (val as GeometryAnswer | undefined) : undefined;

            return (
              <section
                key={q.id}
                className={`fieldly-card p-5 space-y-3 ${
                  qErr ? "border-red-400 ring-1 ring-red-400" : ""
                }`}
              >
                <div>
                  {q.section && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-blue)]">
                      {q.section}
                    </span>
                  )}
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    {q.label}
                    {q.required && <span className="text-red-600 ml-1">*</span>}
                  </h2>
                  {q.helpText && (
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{q.helpText}</p>
                  )}
                </div>

                {/* SHORT / NUMBER / DATE */}
                {(q.type === "short" || q.type === "number" || q.type === "date") && (
                  <input
                    type={q.type === "number" ? "number" : q.type === "date" ? "date" : "text"}
                    step={q.type === "number" ? "any" : undefined}
                    value={val === undefined || val === null ? "" : String(val)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (q.type === "number") {
                        setAnswer(q.id, raw === "" ? undefined : Number(raw));
                      } else {
                        setAnswer(q.id, raw);
                      }
                    }}
                    placeholder={q.type === "number" ? "Enter number…" : "Type your answer…"}
                    className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm"
                  />
                )}

                {/* LONG TEXT */}
                {q.type === "long" && (
                  <textarea
                    rows={4}
                    maxLength={8000}
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder="Enter field observations or notes…"
                    className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm"
                  />
                )}

                {/* SINGLE CHOICE (styled like mobile mockup!) */}
                {q.type === "single" && (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {(q.options ?? []).map((opt) => {
                      const OptIcon = choiceOptionIcon(opt);
                      const checked = val === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnswer(q.id, opt)}
                          className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-80 transition"
                        >
                          <span className="flex items-center gap-3 text-sm font-medium text-[var(--text-primary)]">
                            {OptIcon && <OptIcon className="h-5 w-5 text-[var(--text-primary)]" strokeWidth={1.75} />}
                            {opt}
                          </span>
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${
                              checked
                                ? "border-[#111318] bg-[#111318]"
                                : "border-[var(--border-strong)] bg-transparent"
                            }`}
                          >
                            {checked && <span className="h-2 w-2 rounded-full bg-white" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* MULTI CHOICE */}
                {q.type === "multi" && (
                  <div className="space-y-2">
                    {(q.options ?? []).map((opt) => {
                      const arr = (val as string[] | undefined) ?? [];
                      const checked = arr.includes(opt);
                      return (
                        <label
                          key={opt}
                          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm cursor-pointer transition ${
                            checked
                              ? "border-[var(--text-primary)] bg-[var(--bg-soft-blue)]/40 font-semibold"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
                          }`}
                        >
                          <span>{opt}</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = checked ? arr.filter((x) => x !== opt) : [...arr, opt];
                              setAnswer(q.id, next.length > 0 ? next : undefined);
                            }}
                            className="h-4 w-4 accent-[#111318]"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* YES / NO or INTERVIEW CONSENT */}
                {(q.type === "yesno" || q.type === "consent") && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-3">
                      {[true, false].map((choice) => (
                        <button
                          key={String(choice)}
                          type="button"
                          onClick={() => setAnswer(q.id, choice)}
                          className={`rounded-full py-3 text-sm font-semibold border transition ${
                            val === choice
                              ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
                          }`}
                        >
                          {choice ? "Yes" : "No"}
                        </button>
                      ))}
                    </div>
                    {q.type === "consent" && consentDeclined && (
                      <p className="rounded-2xl bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] p-3 text-xs font-medium">
                        Consent declined. Remaining questions are hidden and only this decision will be submitted.
                      </p>
                    )}
                  </div>
                )}

                {/* GPS LOCATION CARD (styled like mobile mockup!) */}
                {q.type === "gps" && (
                  <div className="space-y-3">
                    <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      <div className="flex items-center justify-between px-4 py-2.5 bg-white/80 dark:bg-black/20">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-[var(--text-primary)]" />
                          <div>
                            <p className="text-xs font-bold">
                              {gpsVal ? "Location captured" : "No location captured yet"}
                            </p>
                            {gpsVal && (
                              <p className="text-[11px] text-[var(--text-secondary)] font-mono">
                                {gpsVal.lat.toFixed(5)}, {gpsVal.lon.toFixed(5)}
                                {gpsVal.accuracy_m !== undefined ? ` · ±${Math.round(gpsVal.accuracy_m)}m` : " · Manual pin"}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      <SurveyMap
                        height={170}
                        pickMode={pinPickerQ === q.id}
                        selectedPin={gpsVal ? { lat: gpsVal.lat, lon: gpsVal.lon } : null}
                        onPickLocation={(pt) => {
                          setAnswer(q.id, {
                            lat: pt.lat,
                            lon: pt.lon,
                            method: "manual_pin",
                            timestamp: new Date().toISOString(),
                          } satisfies GpsAnswer);
                          setPinPickerQ(null);
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={locatingQ === q.id}
                        onClick={() => captureGps(q.id)}
                        className="fieldly-pill-btn px-4 py-2 text-xs"
                      >
                        <Compass className={`h-3.5 w-3.5 ${locatingQ === q.id ? "animate-spin" : ""}`} />
                        {locatingQ === q.id ? "Getting GPS…" : gpsVal ? "Refresh GPS" : "Capture GPS"}
                      </button>
                      {draft.manual_pin && (
                        <button
                          type="button"
                          onClick={() => setPinPickerQ(pinPickerQ === q.id ? null : q.id)}
                          className="rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                        >
                          {pinPickerQ === q.id ? "Tap map above to place pin" : "Drop manual pin"}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* SPATIAL GEOMETRY (Point / LineString / Polygon) */}
                {q.type === "geometry" && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Tap the map to add vertices for a <strong>{q.geometryMode ?? "polygon"}</strong>.
                    </p>
                    <SurveyMap
                      height={210}
                      pickMode
                      onPickLocation={(pt) => {
                        const modeType = q.geometryMode ?? "polygon";
                        if (modeType === "point") {
                          setAnswer(q.id, {
                            type: "Point",
                            coordinates: [pt.lon, pt.lat],
                            timestamp: new Date().toISOString(),
                          } satisfies GeometryAnswer);
                        } else {
                          const existingCoords: number[][] =
                            geomVal?.type === "LineString"
                              ? (geomVal.coordinates as number[][])
                              : geomVal?.type === "Polygon"
                              ? (geomVal.coordinates as number[][][])[0].slice(0, -1)
                              : [];
                          const next = [...existingCoords, [pt.lon, pt.lat]];
                          if (modeType === "line") {
                            setAnswer(q.id, {
                              type: "LineString",
                              coordinates: next,
                              timestamp: new Date().toISOString(),
                            } satisfies GeometryAnswer);
                          } else {
                            setAnswer(q.id, {
                              type: "Polygon",
                              coordinates: [[...next, next[0]]],
                              timestamp: new Date().toISOString(),
                            } satisfies GeometryAnswer);
                          }
                        }
                      }}
                      overlayGeoJson={
                        geomVal
                          ? {
                              type: "FeatureCollection",
                              features: [
                                {
                                  type: "Feature",
                                  geometry: {
                                    type: geomVal.type,
                                    coordinates: geomVal.coordinates,
                                  } as GeoJSON.Geometry,
                                  properties: {},
                                },
                              ],
                            }
                          : null
                      }
                    />
                    {geomVal && (
                      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>
                          Captured {geomVal.type} (
                          {geomVal.type === "Point"
                            ? "1 point"
                            : geomVal.type === "LineString"
                            ? `${(geomVal.coordinates as number[][]).length} vertices`
                            : `${Math.max(0, (geomVal.coordinates as number[][][])[0].length - 1)} vertices`}
                          )
                        </span>
                        <button
                          type="button"
                          onClick={() => setAnswer(q.id, undefined)}
                          className="text-red-600 font-semibold"
                        >
                          Clear geometry
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* PHOTO UPLOAD (matches mobile mockup "Add a photo" dashed box!) */}
                {q.type === "photo" && (
                  <div className="space-y-3">
                    {typeof val === "string" && photoUrls[val] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photoUrls[val]}
                        alt="Captured field photo"
                        className="w-full max-h-56 object-cover rounded-2xl border border-[var(--border-subtle)]"
                      />
                    )}
                    <label className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] p-3 cursor-pointer hover:bg-[var(--bg-surface-muted)] transition">
                      <span className="flex items-center gap-3 text-sm font-semibold">
                        <Camera className="h-5 w-5 text-[var(--text-primary)]" />
                        {val ? "Replace photo" : "Add a photo"}
                      </span>
                      <span className="flex h-11 w-24 items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-strong)] text-[var(--text-secondary)]">
                        <Upload className="h-4 w-4" />
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only"
                        onChange={(e) => void handlePhotoSelect(q.id, e.target.files?.[0])}
                      />
                    </label>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Photos are sanitized to JPEG and stripped of EXIF metadata before local storage and upload.
                    </p>
                  </div>
                )}

                {/* NOISE MEASUREMENT */}
                {q.type === "noise" && (
                  <NoiseCaptureControl
                    value={val as NoiseAnswer | undefined}
                    onChange={(reading) => setAnswer(q.id, reading)}
                  />
                )}

                {/* TRAFFIC COUNTER */}
                {q.type === "traffic" && (
                  <TrafficCounterControl
                    categories={q.options ?? []}
                    value={val as TrafficAnswer | undefined}
                    localState={draft.traffic_local[q.id]}
                    onChange={(nextAns, nextLoc) => {
                      patchDraft((prev) => ({
                        ...prev,
                        answers: nextAns
                          ? { ...prev.answers, [q.id]: nextAns }
                          : prev.answers,
                        traffic_local: { ...prev.traffic_local, [q.id]: nextLoc },
                      }));
                    }}
                  />
                )}

                {/* PRIVATE INTERVIEW AUDIO RECORDING (short & long when interview consent granted) */}
                {consentGranted && acceptsAudioClip(q) && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
                    {recordingQ === q.id ? (
                      <button
                        type="button"
                        onClick={() => void stopAudioRef.current?.()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white"
                      >
                        <Square className="h-3 w-3" />
                        Stop recording ({recSeconds}s / {INTERVIEW_MAX_SECONDS}s)
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={recordingQ !== null}
                        onClick={() => setConsentPromptQ(q.id)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
                      >
                        <Mic className="h-3.5 w-3.5" />
                        {clipId ? "Replace private recording" : "Record private answer (max 90s)"}
                      </button>
                    )}
                    {clipId && (
                      <>
                        <button
                          type="button"
                          onClick={() => void playClip(clipId)}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-soft-blue)] px-3 py-1.5 text-xs font-semibold"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Play clip
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void deleteAudioClipBlob(clipId);
                            patchDraft((prev) => {
                              const nextClips = { ...prev.clips };
                              delete nextClips[q.id];
                              return { ...prev, clips: nextClips };
                            });
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                )}

                {qErr && (
                  <p role="alert" className="text-xs font-semibold text-red-600">
                    {qErr}
                  </p>
                )}
              </section>
            );
          })}
        </div>

        {/* Bottom Primary Actions (matches mobile mockup!) */}
        <div className="mt-6 space-y-3">
          {stepMode && stepIdx < visibleQuestions.length - 1 ? (
            <div className="flex gap-3">
              {stepIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-3.5 text-sm font-semibold"
                >
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(visibleQuestions.length - 1, i + 1))}
                className="fieldly-pill-btn flex-1 py-3.5 text-sm"
              >
                Continue
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={submitting || recordingQ !== null}
              onClick={() => void handleSubmit()}
              className="fieldly-pill-btn w-full py-3.5 text-sm"
            >
              {submitting ? "Saving response…" : isOnline ? "Submit response" : "Queue for offline sync"}
            </button>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => void handleSaveDraftExit()}
              className="text-sm font-semibold text-[var(--text-primary)] underline underline-offset-4 hover:opacity-75"
            >
              Save draft
            </button>
          </div>
        </div>
      </div>

      {/* Separate Recording Consent Modal */}
      {consentPromptQ && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="fieldly-card max-w-md w-full p-6">
            <h2 className="text-lg font-bold">Confirm recording consent</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Ask the interviewee for explicit permission to record this answer. The clip (up to 90 seconds) stays private to you and the project organizer and is excluded from maps and exports. You can type the answer instead.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConsentPromptQ(null)}
                className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
              >
                Type instead
              </button>
              <button
                type="button"
                onClick={() => void startInterviewAudio(consentPromptQ)}
                className="fieldly-pill-btn px-5 py-2 text-xs"
              >
                Consent confirmed · Record
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function CollectPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <CollectRunner />
    </Suspense>
  );
}
