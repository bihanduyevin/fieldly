"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Eye,
  GitBranch,
  Play,
  Plus,
  Save,
  Send,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { DangerZoneSection } from "@/components/DangerZoneModal";
import { useFieldly } from "@/context/FieldlyContext";
import {
  ConditionalRule,
  QUESTION_TYPES,
  QuestionType,
  SURVEY_TEMPLATES,
  SurveyAccessMode,
  SurveyQuestion,
  SurveyStatus,
  TRAFFIC_CATEGORIES,
  canDeletePermanently,
  canEditSurveys,
  createQuestion,
  getTemplateQuestions,
  getVisibleQuestions,
} from "@/lib/domain";

export default function SurveyBuilderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    projects,
    surveys,
    updateSurvey,
    publishSurvey,
    trashSurvey,
  } = useFieldly();

  const survey = surveys.find((s) => s.id === params.id);
  const project = projects.find((p) => p.id === survey?.project_id);

  const [mode, setMode] = useState<"edit" | "preview" | "settings">("edit");
  const [title, setTitle] = useState(survey?.title ?? "");
  const [description, setDescription] = useState(survey?.description ?? "");
  const [manualPin, setManualPin] = useState(survey?.manual_pin ?? false);
  const [accessMode, setAccessMode] = useState<SurveyAccessMode>(survey?.access_mode ?? "team");
  const [status, setStatus] = useState<SurveyStatus>(survey?.status ?? "draft");
  const [questions, setQuestions] = useState<SurveyQuestion[]>(survey?.draft_questions ?? []);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (!survey) return;
    setTitle(survey.title);
    setDescription(survey.description);
    setManualPin(survey.manual_pin);
    setAccessMode(survey.access_mode);
    setStatus(survey.status);
    setQuestions(survey.draft_questions);
    setDirty(false);
  }, [survey?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!survey || !project) {
    return (
      <AppShell breadcrumb="Survey Builder">
        <div className="fieldly-card p-10 text-center">
          <h1 className="text-xl font-bold">Survey not found</h1>
          <Link href="/surveys" className="fieldly-pill-btn mt-4 px-5 py-2.5 text-sm">
            Back to Surveys
          </Link>
        </div>
      </AppShell>
    );
  }

  const editable = canEditSurveys(project.role);
  const deletable = canDeletePermanently(project.role);

  const updateQuestion = (index: number, patch: Partial<SurveyQuestion>) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== index) return q;
        const updated = { ...q, ...patch };
        if (updated.type === "consent") updated.required = true;
        if (
          (updated.type === "single" || updated.type === "multi") &&
          (!updated.options || updated.options.length < 2)
        ) {
          updated.options = ["Option 1", "Option 2"];
        }
        if (updated.type === "traffic" && (!updated.options || updated.options.length === 0)) {
          updated.options = [...TRAFFIC_CATEGORIES];
        }
        return updated;
      })
    );
    setDirty(true);
  };

  const addQuestion = (type: QuestionType = "short") => {
    const q = createQuestion(
      type,
      type === "consent"
        ? "Does the participant agree to this interview?"
        : `New ${QUESTION_TYPES[type].label.toLowerCase()} question`,
      {
        options:
          type === "single" || type === "multi"
            ? ["Option A", "Option B"]
            : type === "traffic"
            ? [...TRAFFIC_CATEGORIES]
            : undefined,
        geometryMode: type === "geometry" ? "polygon" : undefined,
      }
    );
    setQuestions((prev) => {
      if (type === "consent") {
        // Consent must be first
        setSelectedIdx(0);
        return [q, ...prev];
      }
      const next = [...prev, q];
      setSelectedIdx(next.length - 1);
      return next;
    });
    setDirty(true);
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
    setSelectedIdx(target);
    setDirty(true);
  };

  const removeQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
    setSelectedIdx(null);
    setDirty(true);
  };

  const loadTemplate = (tpl: string) => {
    const qs = getTemplateQuestions(tpl);
    setQuestions(qs);
    setSelectedIdx(qs.length > 0 ? 0 : null);
    setDirty(true);
    setNotice(`Loaded "${tpl}" template into draft. Save or publish when ready.`);
  };

  const validateBuilder = (): string | null => {
    if (!title.trim()) return "Enter a survey title.";
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.label.trim()) return `Question ${i + 1} needs a label.`;
      if (q.type === "consent" && i !== 0) {
        return "Interview consent must be the first question in the survey.";
      }
      if ((q.type === "single" || q.type === "multi") && (q.options?.length ?? 0) < 2) {
        return `Question ${i + 1} ("${q.label}") needs at least 2 distinct choices.`;
      }
      if (q.type === "traffic" && (q.options?.length ?? 0) < 1) {
        return `Traffic counter question "${q.label}" needs at least 1 vehicle category.`;
      }
    }
    return null;
  };

  const handleSave = async (shouldPublish = false) => {
    const err = validateBuilder();
    if (err) {
      setNotice(err);
      return;
    }
    setBusy(true);
    setNotice(null);
    const saveRes = await updateSurvey(survey.id, {
      title: title.trim(),
      description: description.trim(),
      manual_pin: manualPin,
      access_mode: accessMode,
      status: shouldPublish ? "published" : status,
      draft_questions: questions,
    });
    if (saveRes.error) {
      setBusy(false);
      setNotice(saveRes.error);
      return;
    }
    if (shouldPublish) {
      const pubRes = await publishSurvey(survey.id);
      setBusy(false);
      if (pubRes.error) {
        setNotice(pubRes.error);
        return;
      }
      setDirty(false);
      setStatus("published");
      setNotice(`Published immutable version v${pubRes.versionNumber}. Existing submissions stay linked to their original version.`);
    } else {
      setBusy(false);
      setDirty(false);
      setNotice("Draft and settings saved.");
    }
  };

  const activeQ = selectedIdx !== null ? questions[selectedIdx] : null;
  const previewVisible = getVisibleQuestions(questions, previewAnswers);

  return (
    <AppShell breadcrumb={`Survey Builder · ${survey.title}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {project.title}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {survey.status === "published" && (
            <Link
              href={`/collect/${survey.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)]"
            >
              <Play className="h-3.5 w-3.5" />
              Collect response
            </Link>
          )}
          <button
            type="button"
            disabled={busy || !editable}
            onClick={() => void handleSave(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-surface-muted)] disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" />
            Save draft
          </button>
          <button
            type="button"
            disabled={busy || !editable || questions.length === 0}
            onClick={() => void handleSave(true)}
            className="fieldly-pill-btn px-5 py-2 text-xs"
          >
            <Send className="h-3.5 w-3.5" />
            {survey.published_version_number ? `Publish v${survey.published_version_number + 1}` : "Publish survey"}
          </button>
        </div>
      </div>

      {/* Header & Mode Switcher */}
      <div className="fieldly-card p-5 mb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <input
                type="text"
                aria-label="Survey title"
                disabled={!editable}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setDirty(true);
                }}
                className="text-xl sm:text-2xl font-bold bg-transparent border-b border-transparent focus:border-[var(--accent-blue)] outline-none w-full"
              />
              <StatusBadge status={status} />
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {survey.published_version_number
                ? `Latest published: v${survey.published_version_number} (immutable) · ${survey.submissions_count} submissions`
                : "Not yet published"}
              {dirty && " · Unsaved changes"}
            </p>
          </div>
          <div className="inline-flex rounded-full bg-[var(--bg-surface-muted)] p-1 border border-[var(--border-subtle)] self-start">
            <button
              type="button"
              onClick={() => setMode("edit")}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === "edit" ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]" : "text-[var(--text-secondary)]"
              }`}
            >
              Questions ({questions.length})
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === "preview" ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]" : "text-[var(--text-secondary)]"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => setMode("settings")}
              className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === "settings" ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]" : "text-[var(--text-secondary)]"
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              Settings
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div className="mb-5 rounded-2xl bg-[var(--bg-soft-blue)] px-4 py-3 text-sm font-medium flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--accent-blue)] shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* MODE: QUESTIONS BUILDER */}
      {mode === "edit" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Question List */}
          <div className="lg:col-span-5 space-y-3">
            <div className="fieldly-card p-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={!editable}
                onClick={() => addQuestion("short")}
                className="fieldly-pill-btn px-4 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add question
              </button>
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <select
                  aria-label="Load template"
                  disabled={!editable}
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) loadTemplate(e.target.value);
                    e.target.value = "";
                  }}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="" disabled>
                    Load template…
                  </option>
                  {SURVEY_TEMPLATES.filter((t) => t !== "Blank survey").map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              {questions.map((q, idx) => {
                const selected = selectedIdx === idx;
                return (
                  <div
                    key={q.id}
                    onClick={() => setSelectedIdx(idx)}
                    className={`fieldly-card p-4 cursor-pointer transition border ${
                      selected
                        ? "border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]"
                        : "hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {q.section && (
                          <span className="inline-block mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-blue)]">
                            {q.section}
                          </span>
                        )}
                        <p className="text-sm font-bold text-[var(--text-primary)]">
                          {idx + 1}. {q.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {QUESTION_TYPES[q.type]?.label ?? q.type}
                          {q.required ? " · Required" : ""}
                          {q.condition ? " · Conditional" : ""}
                        </p>
                      </div>
                      {editable && (
                        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            aria-label="Move up"
                            disabled={idx === 0}
                            onClick={() => moveQuestion(idx, -1)}
                            className="p-1.5 rounded-full hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Move down"
                            disabled={idx === questions.length - 1}
                            onClick={() => moveQuestion(idx, 1)}
                            className="p-1.5 rounded-full hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Remove question"
                            onClick={() => removeQuestion(idx)}
                            className="p-1.5 rounded-full hover:bg-red-50 text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {questions.length === 0 && (
                <div className="fieldly-card p-8 text-center text-sm text-[var(--text-secondary)]">
                  No questions yet. Add a question or load one of the 6 GIS survey templates above.
                </div>
              )}
            </div>
          </div>

          {/* Right: Question Inspector */}
          <div className="lg:col-span-7">
            {activeQ && selectedIdx !== null ? (
              <div className="fieldly-card p-6 space-y-5 sticky top-24">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">
                    Edit Question #{selectedIdx + 1}
                  </h2>
                  <span className="rounded-full bg-[var(--bg-soft-blue)] px-3 py-1 text-xs font-semibold">
                    {QUESTION_TYPES[activeQ.type]?.label}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Question label
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      disabled={!editable}
                      value={activeQ.label}
                      onChange={(e) => updateQuestion(selectedIdx, { label: e.target.value })}
                      className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Question type
                    </label>
                    <select
                      disabled={!editable}
                      value={activeQ.type}
                      onChange={(e) =>
                        updateQuestion(selectedIdx, { type: e.target.value as QuestionType })
                      }
                      className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm"
                    >
                      {Object.entries(QUESTION_TYPES).map(([key, meta]) => (
                        <option key={key} value={key}>
                          {meta.label}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      {QUESTION_TYPES[activeQ.type]?.description}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Section / Group (optional)
                    </label>
                    <input
                      type="text"
                      disabled={!editable}
                      value={activeQ.section ?? ""}
                      onChange={(e) => updateQuestion(selectedIdx, { section: e.target.value || undefined })}
                      placeholder="e.g. Site details"
                      className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Help text / field instructions (optional)
                    </label>
                    <input
                      type="text"
                      disabled={!editable}
                      value={activeQ.helpText ?? ""}
                      onChange={(e) => updateQuestion(selectedIdx, { helpText: e.target.value || undefined })}
                      placeholder="Guidance shown to collectors under the question"
                      className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
                    />
                  </div>
                </div>

                {/* Options for single / multi / traffic */}
                {(activeQ.type === "single" || activeQ.type === "multi" || activeQ.type === "traffic") && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      {activeQ.type === "traffic"
                        ? "Traffic counter categories (one per line, 1–30)"
                        : "Choice options (one per line, 2–30)"}
                    </label>
                    <textarea
                      rows={5}
                      disabled={!editable}
                      value={(activeQ.options ?? []).join("\n")}
                      onChange={(e) =>
                        updateQuestion(selectedIdx, {
                          options: e.target.value
                            .split("\n")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm font-mono"
                    />
                  </div>
                )}

                {/* Geometry mode */}
                {activeQ.type === "geometry" && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Geometry type
                    </label>
                    <select
                      value={activeQ.geometryMode ?? "polygon"}
                      onChange={(e) =>
                        updateQuestion(selectedIdx, {
                          geometryMode: e.target.value as "point" | "line" | "polygon",
                        })
                      }
                      className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm"
                    >
                      <option value="point">Point</option>
                      <option value="line">LineString (route / transect)</option>
                      <option value="polygon">Polygon (parcel / boundary)</option>
                    </select>
                  </div>
                )}

                {/* Number validation */}
                {activeQ.type === "number" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                        Minimum value
                      </label>
                      <input
                        type="number"
                        value={activeQ.validation?.min ?? ""}
                        onChange={(e) =>
                          updateQuestion(selectedIdx, {
                            validation: {
                              ...activeQ.validation,
                              min: e.target.value === "" ? undefined : Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                        Maximum value
                      </label>
                      <input
                        type="number"
                        value={activeQ.validation?.max ?? ""}
                        onChange={(e) =>
                          updateQuestion(selectedIdx, {
                            validation: {
                              ...activeQ.validation,
                              max: e.target.value === "" ? undefined : Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}

                {/* Required Toggle */}
                <label className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] px-4 py-3 cursor-pointer">
                  <div>
                    <p className="text-sm font-semibold">Required question</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {activeQ.type === "consent"
                        ? "Interview consent is always required and must remain first."
                        : "Collectors must provide an answer (or interview recording) before submitting."}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!editable || activeQ.type === "consent"}
                    checked={activeQ.required}
                    onChange={(e) => updateQuestion(selectedIdx, { required: e.target.checked })}
                    className="h-5 w-5 accent-[#111318]"
                  />
                </label>

                {/* Conditional Branching */}
                {selectedIdx > 0 && (
                  <div className="rounded-2xl border border-[var(--border-subtle)] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                        <GitBranch className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                        Conditional visibility (branching)
                      </span>
                      {activeQ.condition ? (
                        <button
                          type="button"
                          onClick={() => updateQuestion(selectedIdx, { condition: undefined })}
                          className="text-xs font-semibold text-red-600"
                        >
                          Clear rule
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateQuestion(selectedIdx, {
                              condition: {
                                questionId: questions[selectedIdx - 1].id,
                                operator: "equals",
                                value: "",
                              },
                            })
                          }
                          className="text-xs font-semibold text-[var(--accent-blue)]"
                        >
                          + Add condition
                        </button>
                      )}
                    </div>

                    {activeQ.condition && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={activeQ.condition.questionId}
                          onChange={(e) =>
                            updateQuestion(selectedIdx, {
                              condition: { ...activeQ.condition!, questionId: e.target.value },
                            })
                          }
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-2 text-xs"
                        >
                          {questions.slice(0, selectedIdx).map((pq, i) => (
                            <option key={pq.id} value={pq.id}>
                              Q{i + 1}: {pq.label.slice(0, 28)}
                            </option>
                          ))}
                        </select>
                        <select
                          value={activeQ.condition.operator}
                          onChange={(e) =>
                            updateQuestion(selectedIdx, {
                              condition: {
                                ...activeQ.condition!,
                                operator: e.target.value as ConditionalRule["operator"],
                              },
                            })
                          }
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2.5 py-2 text-xs"
                        >
                          <option value="equals">equals</option>
                          <option value="not_equals">does not equal</option>
                          <option value="contains">contains</option>
                          <option value="is_true">is Yes / True</option>
                          <option value="is_false">is No / False</option>
                        </select>
                        {activeQ.condition.operator !== "is_true" &&
                          activeQ.condition.operator !== "is_false" && (
                            <input
                              type="text"
                              placeholder="Expected value"
                              value={activeQ.condition.value ?? ""}
                              onChange={(e) =>
                                updateQuestion(selectedIdx, {
                                  condition: { ...activeQ.condition!, value: e.target.value },
                                })
                              }
                              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs"
                            />
                          )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="fieldly-card p-10 text-center text-sm text-[var(--text-secondary)]">
                Select a question on the left to configure its options, validation, and branching rules.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE: INTERACTIVE COLLECTOR PREVIEW */}
      {mode === "preview" && (
        <div className="max-w-xl mx-auto fieldly-card p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-blue)]">
                Collector Preview
              </span>
              <h2 className="text-xl font-bold">{title}</h2>
            </div>
            <button
              type="button"
              onClick={() => setPreviewAnswers({})}
              className="text-xs font-semibold text-[var(--text-secondary)] hover:underline"
            >
              Reset preview
            </button>
          </div>
          {previewVisible.map((q, idx) => (
            <div key={q.id} className="rounded-2xl border border-[var(--border-subtle)] p-4 space-y-2">
              <p className="text-sm font-bold">
                {idx + 1}. {q.label}
                {q.required && <span className="text-red-600 ml-1">*</span>}
              </p>
              {q.helpText && <p className="text-xs text-[var(--text-secondary)]">{q.helpText}</p>}
              {(q.type === "short" || q.type === "number" || q.type === "date") && (
                <input
                  type={q.type === "number" ? "number" : q.type === "date" ? "date" : "text"}
                  value={String(previewAnswers[q.id] ?? "")}
                  onChange={(e) =>
                    setPreviewAnswers((p) => ({ ...p, [q.id]: e.target.value }))
                  }
                  placeholder="Collector response…"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2 text-sm"
                />
              )}
              {q.type === "long" && (
                <textarea
                  rows={3}
                  value={String(previewAnswers[q.id] ?? "")}
                  onChange={(e) =>
                    setPreviewAnswers((p) => ({ ...p, [q.id]: e.target.value }))
                  }
                  placeholder="Long answer…"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2 text-sm"
                />
              )}
              {(q.type === "yesno" || q.type === "consent") && (
                <div className="flex gap-2">
                  {[true, false].map((val) => (
                    <button
                      key={String(val)}
                      type="button"
                      onClick={() => setPreviewAnswers((p) => ({ ...p, [q.id]: val }))}
                      className={`rounded-full px-5 py-2 text-xs font-semibold border transition ${
                        previewAnswers[q.id] === val
                          ? "bg-[var(--accent-pill)] text-[var(--bg-surface)] border-transparent"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
                      }`}
                    >
                      {val ? "Yes" : "No"}
                    </button>
                  ))}
                </div>
              )}
              {q.type === "single" && (
                <div className="space-y-1.5">
                  {(q.options ?? []).map((opt) => (
                    <label key={opt} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm cursor-pointer">
                      <span>{opt}</span>
                      <input
                        type="radio"
                        name={q.id}
                        checked={previewAnswers[q.id] === opt}
                        onChange={() => setPreviewAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className="accent-[#111318]"
                      />
                    </label>
                  ))}
                </div>
              )}
              {q.type === "multi" && (
                <div className="space-y-1.5">
                  {(q.options ?? []).map((opt) => {
                    const arr = (previewAnswers[q.id] as string[] | undefined) ?? [];
                    const checked = arr.includes(opt);
                    return (
                      <label key={opt} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm cursor-pointer">
                        <span>{opt}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked ? arr.filter((x) => x !== opt) : [...arr, opt];
                            setPreviewAnswers((p) => ({ ...p, [q.id]: next }));
                          }}
                          className="accent-[#111318]"
                        />
                      </label>
                    );
                  })}
                </div>
              )}
              {(q.type === "gps" || q.type === "photo" || q.type === "noise" || q.type === "traffic" || q.type === "geometry") && (
                <div className="rounded-xl bg-[var(--bg-surface-muted)] px-4 py-3 text-xs text-[var(--text-secondary)]">
                  Interactive <strong>{QUESTION_TYPES[q.type].label}</strong> capture control appears here during live field collection.
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MODE: SURVEY SETTINGS & DANGER ZONE */}
      {mode === "settings" && (
        <div className="max-w-3xl space-y-6">
          <div className="fieldly-card p-6 space-y-5">
            <h2 className="text-lg font-bold">Survey settings</h2>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Survey description
              </label>
              <textarea
                rows={2}
                disabled={!editable}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setDirty(true);
                }}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Availability status
                </label>
                <select
                  disabled={!editable}
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as SurveyStatus);
                    setDirty(true);
                  }}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published (collecting)</option>
                  <option value="closed">Closed (read-only)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Access policy
                </label>
                <select
                  disabled={!editable}
                  value={accessMode}
                  onChange={(e) => {
                    setAccessMode(e.target.value as SurveyAccessMode);
                    setDirty(true);
                  }}
                  className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm"
                >
                  <option value="team">Project members only</option>
                  <option value="invite">Project members + invite code guests</option>
                  <option value="public">Public collection link</option>
                </select>
              </div>
            </div>

            <label className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] p-4 cursor-pointer">
              <div>
                <p className="text-sm font-bold">Allow manual map pins</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Lets collectors drop a manual map pin when GPS signal is degraded indoors or in urban canyons.
                </p>
              </div>
              <input
                type="checkbox"
                disabled={!editable}
                checked={manualPin}
                onChange={(e) => {
                  setManualPin(e.target.checked);
                  setDirty(true);
                }}
                className="h-5 w-5 accent-[#111318] mt-0.5"
              />
            </label>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={busy || !editable}
                onClick={() => void handleSave(false)}
                className="fieldly-pill-btn px-6 py-2.5 text-sm"
              >
                Save survey settings
              </button>
            </div>
          </div>

          <DangerZoneSection
            kind="survey"
            projectId={project.id}
            surveyId={survey.id}
            itemName={survey.title}
            canDelete={deletable}
            onMoveToTrash={async () => {
              await trashSurvey(survey.id, false);
              router.push(`/projects/${project.id}`);
            }}
            onDeleted={() => router.push(`/projects/${project.id}`)}
          />
        </div>
      )}
    </AppShell>
  );
}
