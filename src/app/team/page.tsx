"use client";

import React from "react";
import Link from "next/link";
import { Shield, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { UserAvatar } from "@/components/StatusBadge";
import { useFieldly } from "@/context/FieldlyContext";
import { ProjectRole, canManageProject, formatRelativeTime } from "@/lib/domain";

export default function TeamPage() {
  const { user, projects, members, activities, updateMemberRole, revokeMember } = useFieldly();

  return (
    <AppShell breadcrumb="Team">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Team & Access</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage project roles, collector memberships, and review recent workspace activity.
          </p>
        </div>
        <Link href="/join" className="fieldly-pill-btn px-5 py-2.5 text-sm self-start sm:self-auto">
          Join via group code
        </Link>
      </div>

      {/* Role Matrix Summary */}
      <div className="fieldly-card p-5 mb-6">
        <h2 className="text-sm font-bold flex items-center gap-2 mb-3">
          <Shield className="h-4 w-4 text-[var(--accent-blue)]" />
          Role permissions matrix (enforced by Supabase RLS)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          {[
            { role: "Owner", desc: "Full control, permanent deletion, role assignment & privacy settings." },
            { role: "Admin", desc: "Manage project settings, team access, invite codes, surveys & deletions." },
            { role: "Manager", desc: "Build & publish surveys, run traffic sessions, review & export data." },
            { role: "Collector", desc: "Collect field responses offline, view own drafts & share live location." },
            { role: "Viewer", desc: "Read-only access to maps, submissions & exports (no private audio)." },
          ].map((item) => (
            <div key={item.role} className="rounded-2xl bg-[var(--bg-surface-muted)] p-3">
              <p className="font-bold text-[var(--text-primary)]">{item.role}</p>
              <p className="mt-1 text-[var(--text-secondary)]">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-5">
          {projects.map((proj) => {
            const projMembers = members.filter((m) => m.project_id === proj.id);
            const isAdmin = canManageProject(proj.role);
            return (
              <section key={proj.id} className="fieldly-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-base font-bold">{proj.title}</h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {projMembers.length} member(s) · Your role: <strong className="capitalize">{proj.role}</strong>
                    </p>
                  </div>
                  <Link
                    href={`/projects/${proj.id}`}
                    className="text-xs font-semibold text-[var(--accent-blue)] hover:underline"
                  >
                    Manage QR invite →
                  </Link>
                </div>

                <div className="divide-y divide-[var(--border-subtle)]">
                  {projMembers.map((m) => (
                    <div key={`${proj.id}-${m.user_id}`} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={m.display_name}
                          src={m.user_id === user?.id ? user?.avatar_url : undefined}
                          size={34}
                        />
                        <div>
                          <p className="text-sm font-bold">
                            {m.display_name}
                            {m.revoked && <span className="ml-2 text-xs text-red-600">Revoked</span>}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {m.email ? `${m.email} · ` : ""}
                            {m.submissions_count} submissions
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isAdmin && m.role !== "owner" ? (
                          <>
                            <select
                              aria-label={`Change role for ${m.display_name}`}
                              value={m.role}
                              onChange={(e) =>
                                void updateMemberRole(proj.id, m.user_id, e.target.value as ProjectRole)
                              }
                              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold"
                            >
                              <option value="admin">Admin</option>
                              <option value="manager">Manager</option>
                              <option value="collector">Collector</option>
                              <option value="viewer">Viewer</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => void revokeMember(proj.id, m.user_id, !m.revoked)}
                              className="rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold text-red-600"
                            >
                              {m.revoked ? "Restore" : "Revoke"}
                            </button>
                          </>
                        ) : (
                          <span className="rounded-full bg-[var(--bg-soft-blue)] px-3 py-1 text-xs font-semibold capitalize">
                            {m.role}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Full Team Activity Feed */}
        <aside className="lg:col-span-4 fieldly-card p-5 h-fit">
          <h2 className="text-base font-bold flex items-center gap-2 mb-4">
            <Users className="h-4 w-4" />
            Activity feed
          </h2>
          <div className="space-y-4">
            {activities.map((a) => (
              <div key={a.id} className="text-sm border-b border-[var(--border-subtle)] pb-3 last:border-0">
                <p>
                  <strong>{a.actor_name}</strong>{" "}
                  <span className="text-[var(--text-secondary)]">{a.action}</span>
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {a.detail} · {formatRelativeTime(a.created_at)}
                </p>
              </div>
            ))}
            {activities.length === 0 && (
              <p className="text-sm text-[var(--text-secondary)]">No activity yet.</p>
            )}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
