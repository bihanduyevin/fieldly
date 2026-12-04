-- Fieldly Security Hardening (Migration 0003)
-- Revoke default PUBLIC/anon execute privileges on SECURITY DEFINER functions.

do $$
declare
  fn record;
begin
  for fn in
    select oid::regprocedure as sig, proname
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname like 'fl\_%' escape '\'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', fn.sig);
    if fn.proname in (
      'fl_publish_survey',
      'fl_join_project',
      'fl_stage_submission',
      'fl_finish_submission',
      'fl_get_project_records',
      'fl_deletion_impact',
      'fl_delete_permanently',
      'fl_share_location',
      'fl_stop_location',
      'fl_team_locations',
      'fl_user_role',
      'fl_is_member',
      'fl_is_admin',
      'fl_can_edit_surveys',
      'fl_storage_photo_allowed',
      'fl_storage_interview_allowed'
    ) then
      execute format('grant execute on function %s to authenticated', fn.sig);
    end if;
  end loop;
end $$;
