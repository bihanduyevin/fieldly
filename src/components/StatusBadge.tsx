"use client";

import React, { useEffect, useState } from "react";

const STYLES: Record<string, { bg: string; text: string; label: string }> = {
  submitted: { bg: "var(--status-submitted-bg)", text: "var(--status-submitted-text)", label: "Submitted" },
  verified: { bg: "var(--status-verified-bg)", text: "var(--status-verified-text)", label: "Verified" },
  flagged: { bg: "var(--status-danger-bg)", text: "var(--status-danger-text)", label: "Flagged" },
  needs_review: { bg: "var(--status-warning-bg)", text: "var(--status-warning-text)", label: "Needs review" },
  in_progress: { bg: "var(--status-submitted-bg)", text: "var(--status-submitted-text)", label: "In progress" },
  collecting: { bg: "var(--bg-soft-blue)", text: "var(--text-primary)", label: "Collecting" },
  planning: { bg: "var(--bg-surface-muted)", text: "var(--text-secondary)", label: "Planning" },
  completed: { bg: "var(--status-verified-bg)", text: "var(--status-verified-text)", label: "Completed" },
  archived: { bg: "var(--bg-surface-muted)", text: "var(--text-secondary)", label: "Archived" },
  published: { bg: "var(--status-verified-bg)", text: "var(--status-verified-text)", label: "Active" },
  draft: { bg: "var(--bg-surface-muted)", text: "var(--text-secondary)", label: "Draft" },
  closed: { bg: "var(--status-warning-bg)", text: "var(--status-warning-text)", label: "Closed" },
  waiting: { bg: "var(--status-warning-bg)", text: "var(--status-warning-text)", label: "Waiting to sync" },
  syncing: { bg: "var(--status-submitted-bg)", text: "var(--status-submitted-text)", label: "Syncing" },
  synced: { bg: "var(--status-verified-bg)", text: "var(--status-verified-text)", label: "Synced" },
  attention: { bg: "var(--status-danger-bg)", text: "var(--status-danger-text)", label: "Sync failed" },
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const cfg = STYLES[status] ?? {
    bg: "var(--bg-surface-muted)",
    text: "var(--text-secondary)",
    label: status,
  };
  return (
    <span
      className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold leading-none whitespace-nowrap"
      style={{ backgroundColor: cfg.bg, color: cfg.text }}
    >
      {label ?? cfg.label}
    </span>
  );
}

export function UserAvatar({
  name,
  src,
  size = 36,
  onImageError,
}: {
  name: string;
  src?: string | null;
  size?: number;
  onImageError?: () => void;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initials = (name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={`${name || "User"} profile picture`}
        referrerPolicy="no-referrer"
        onError={() => {
          setFailed(true);
          onImageError?.();
        }}
        style={{ width: size, height: size }}
        className="rounded-full object-cover border border-[var(--border-subtle)] bg-[var(--bg-soft-blue)] shrink-0"
      />
    );
  }

  return (
    <span
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
      className="inline-flex items-center justify-center rounded-full bg-[#DCE8F7] text-[#111318] font-bold shrink-0 border border-[#C6D8F0]"
      aria-label={`${name || "User"} initials`}
    >
      {initials || "F"}
    </span>
  );
}
