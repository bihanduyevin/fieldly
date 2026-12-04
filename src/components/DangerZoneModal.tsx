"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { DeletionImpact } from "@/lib/domain";
import { useFieldly } from "@/context/FieldlyContext";

export function DangerZoneSection({
  kind,
  projectId,
  surveyId,
  itemName,
  canDelete,
  onMoveToTrash,
  onDeleted,
}: {
  kind: "project" | "survey";
  projectId: string;
  surveyId?: string | null;
  itemName: string;
  canDelete: boolean;
  onMoveToTrash?: () => Promise<void>;
  onDeleted: () => void;
}) {
  const { getDeletionImpact, deletePermanently } = useFieldly();
  const [modalOpen, setModalOpen] = useState(false);
  const [loadingCounts, setLoadingCounts] = useState(false);
  const [impact, setImpact] = useState<DeletionImpact | null>(null);
  const [typedName, setTypedName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const label = kind === "project" ? "Delete project" : "Delete survey";

  const openConfirmation = async () => {
    setModalOpen(true);
    setTypedName("");
    setError(null);
    setLoadingCounts(true);
    const res = await getDeletionImpact(projectId, surveyId ?? null);
    setLoadingCounts(false);
    if (res.error) {
      setError(res.error);
      setImpact(null);
    } else if (res.impact) {
      setImpact(res.impact);
    }
  };

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, submitting]);

  if (!canDelete) return null;

  const exactMatch = Boolean(impact && typedName === impact.title);

  const handleConfirmDelete = async () => {
    if (!exactMatch || submitting || !impact) return;
    setSubmitting(true);
    setError(null);
    const res = await deletePermanently(projectId, typedName, surveyId ?? null);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setModalOpen(false);
    onDeleted();
  };

  return (
    <section
      aria-labelledby={`danger-zone-${kind}`}
      className="mt-8 rounded-3xl border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 p-6"
    >
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-red-100 dark:bg-red-900/40 p-2.5 text-red-700 dark:text-red-300">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3
            id={`danger-zone-${kind}`}
            className="text-base font-bold text-red-900 dark:text-red-200"
          >
            Danger Zone
          </h3>
          <p className="mt-1 text-sm text-red-800/80 dark:text-red-300/80">
            {kind === "project"
              ? "Move this project to Trash for recovery, or permanently delete the project and all associated surveys, submissions, traffic sessions, photos, and private interview recordings."
              : "Move this survey to Trash for recovery, or permanently delete the survey, all published versions, submissions, and stored attachments."}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {onMoveToTrash && (
              <button
                type="button"
                onClick={onMoveToTrash}
                className="inline-flex items-center gap-2 rounded-full border border-red-300 dark:border-red-800 bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
              >
                Move to Trash (Recoverable)
              </button>
            )}
            <button
              type="button"
              onClick={openConfirmation}
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 transition"
            >
              <Trash2 className="h-4 w-4" />
              {label}
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
        >
          <div className="w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="rounded-2xl bg-red-100 dark:bg-red-900/40 p-2.5 text-red-600 dark:text-red-300">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h4 id="confirm-delete-title" className="text-lg font-bold text-[var(--text-primary)]">
                    Permanently {label.toLowerCase()}?
                  </h4>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Target: <strong className="text-[var(--text-primary)]">{impact?.title ?? itemName}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                aria-label="Close dialog"
                className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-[#7F1D1D] space-y-2">
              {loadingCounts ? (
                <p>Refreshing live affected item counts…</p>
              ) : impact ? (
                <>
                  <p className="font-bold text-[#7F1D1D]">
                    This action cannot be undone. The following records will be permanently removed:
                  </p>
                  <ul className="grid grid-cols-2 gap-2 pt-1 text-xs font-medium text-[#111318]">
                    <li className="rounded-xl bg-white border border-red-200/70 px-3 py-2">
                      Surveys: <strong>{impact.surveys}</strong>
                    </li>
                    <li className="rounded-xl bg-white border border-red-200/70 px-3 py-2">
                      Submissions: <strong>{impact.submissions}</strong>
                    </li>
                    <li className="rounded-xl bg-white border border-red-200/70 px-3 py-2">
                      Traffic sessions: <strong>{impact.sessions}</strong>
                    </li>
                    <li className="rounded-xl bg-white border border-red-200/70 px-3 py-2">
                      Attachments: <strong>{impact.photos} photos · {impact.audio_clips} audio clips</strong>
                    </li>
                  </ul>
                  <p className="text-xs text-[#991B1B] pt-1">
                    Stored photo and private interview audio attachments linked to these submissions will be queued for permanent storage removal. Unsynced local drafts on field devices remain on those devices but can no longer sync.
                  </p>
                </>
              ) : (
                <p>Could not load live affected counts. Verify permissions and retry.</p>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="danger-confirm-input"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Type <span className="font-mono font-bold select-all">{impact?.title ?? itemName}</span> to confirm:
              </label>
              <input
                id="danger-confirm-input"
                type="text"
                autoComplete="off"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                disabled={submitting || loadingCounts}
                placeholder={impact?.title ?? itemName}
                className="mt-2 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            {error && (
              <p role="alert" className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                className="rounded-full border border-[var(--border-subtle)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!exactMatch || submitting || loadingCounts}
                onClick={handleConfirmDelete}
                className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                {submitting ? "Deleting…" : `Permanently ${label.toLowerCase()}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
