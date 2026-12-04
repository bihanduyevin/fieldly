-- Fieldly RLS Fix (Migration 0004)
-- Allow project owners to directly pass SELECT RLS during INSERT ... RETURNING *
-- because STABLE SECURITY DEFINER helpers (fl_is_member) cannot see the uncommitted
-- tuple being inserted in the same statement snapshot.

drop policy if exists "Members read active projects" on public.projects;

create policy "Members read active projects" on public.projects
  for select to authenticated
  using (
    owner_id = auth.uid()
    or (trashed_at is null and public.fl_is_member(id))
  );
