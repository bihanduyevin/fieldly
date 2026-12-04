-- Fieldly Row Level Security, Storage Buckets, Validation & Atomic RPCs (Migration 0002)

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.join_attempts enable row level security;
alter table public.surveys enable row level security;
alter table public.survey_versions enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_attachments enable row level security;
alter table public.traffic_sessions enable row level security;
alter table public.traffic_teams enable row level security;
alter table public.live_locations enable row level security;
alter table public.activity_logs enable row level security;

-- Helper authorization functions (SECURITY DEFINER to avoid recursive RLS)
create or replace function public.fl_user_role(p_project uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1 from public.projects p
      where p.id = p_project and p.owner_id = auth.uid() and p.trashed_at is null
    ) then 'owner'
    else (
      select pm.role
      from public.project_members pm
      join public.projects p on p.id = pm.project_id
      where pm.project_id = p_project
        and pm.user_id = auth.uid()
        and not pm.revoked
        and p.trashed_at is null
      limit 1
    )
  end;
$$;

create or replace function public.fl_is_member(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.fl_user_role(p_project) is not null;
$$;

create or replace function public.fl_is_admin(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.fl_user_role(p_project) in ('owner', 'admin');
$$;

create or replace function public.fl_can_edit_surveys(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.fl_user_role(p_project) in ('owner', 'admin', 'manager');
$$;

-- RLS Policies: Profiles
create policy "Users read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "Users update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "Users insert own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());

-- RLS Policies: Projects
create policy "Members read active projects" on public.projects
  for select to authenticated
  using (
    (trashed_at is null and public.fl_is_member(id))
    or (trashed_at is not null and owner_id = auth.uid())
  );
create policy "Non-anonymous users create projects" on public.projects
  for insert to authenticated
  with check (
    owner_id = auth.uid()
    and coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true'
  );
create policy "Owners and admins update projects" on public.projects
  for update to authenticated
  using (public.fl_is_admin(id))
  with check (public.fl_is_admin(id));
create policy "Owners and admins delete projects" on public.projects
  for delete to authenticated
  using (owner_id = auth.uid() or public.fl_is_admin(id));

-- RLS Policies: Project Members
create policy "Members read project team" on public.project_members
  for select to authenticated
  using (public.fl_is_member(project_id));
create policy "Admins manage team members" on public.project_members
  for all to authenticated
  using (public.fl_is_admin(project_id))
  with check (public.fl_is_admin(project_id));
create policy "Members update own display name" on public.project_members
  for update to authenticated
  using (user_id = auth.uid() and not revoked)
  with check (user_id = auth.uid() and not revoked);

-- RLS Policies: Surveys & Versions
create policy "Members read active surveys" on public.surveys
  for select to authenticated
  using (
    (trashed_at is null and public.fl_is_member(project_id))
    or (trashed_at is not null and public.fl_is_admin(project_id))
  );
create policy "Managers create and edit surveys" on public.surveys
  for all to authenticated
  using (public.fl_can_edit_surveys(project_id))
  with check (public.fl_can_edit_surveys(project_id));

create policy "Members read survey versions" on public.survey_versions
  for select to authenticated
  using (public.fl_is_member(project_id));
create policy "Managers insert survey versions" on public.survey_versions
  for insert to authenticated
  with check (public.fl_can_edit_surveys(project_id));

-- RLS Policies: Submissions
create policy "Authorized read submissions" on public.submissions
  for select to authenticated
  using (
    public.fl_is_member(project_id)
    and complete
    and (
      public.fl_user_role(project_id) in ('owner', 'admin', 'manager', 'viewer')
      or collector_id = auth.uid()
    )
  );
create policy "Collectors insert own submissions" on public.submissions
  for insert to authenticated
  with check (
    public.fl_user_role(project_id) in ('owner', 'admin', 'manager', 'collector')
    and collector_id = auth.uid()
  );
create policy "Authorized update submissions" on public.submissions
  for update to authenticated
  using (
    public.fl_can_edit_surveys(project_id)
    or (collector_id = auth.uid() and public.fl_is_member(project_id))
  );
create policy "Admins delete submissions" on public.submissions
  for delete to authenticated
  using (public.fl_is_admin(project_id));

-- RLS Policies: Submission Attachments (strict interview audio privacy)
create policy "Authorized read attachments" on public.submission_attachments
  for select to authenticated
  using (
    public.fl_is_member(project_id)
    and (
      collector_id = auth.uid()
      or (kind = 'photo' and public.fl_user_role(project_id) in ('owner', 'admin', 'manager', 'viewer'))
      or (kind = 'interview_audio' and public.fl_is_admin(project_id))
    )
  );

-- RLS Policies: Traffic Sessions & Teams
create policy "Members read traffic sessions" on public.traffic_sessions
  for select to authenticated using (public.fl_is_member(project_id));
create policy "Managers manage traffic sessions" on public.traffic_sessions
  for all to authenticated
  using (public.fl_can_edit_surveys(project_id))
  with check (public.fl_can_edit_surveys(project_id));

create policy "Members read traffic teams" on public.traffic_teams
  for select to authenticated
  using (exists (
    select 1 from public.traffic_sessions ts
    where ts.id = session_id and public.fl_is_member(ts.project_id)
  ));

-- RLS Policies: Live Locations & Activity Logs
create policy "Members read fresh live locations" on public.live_locations
  for select to authenticated
  using (public.fl_is_member(project_id) and updated_at > now() - interval '90 seconds');

create policy "Members read activity logs" on public.activity_logs
  for select to authenticated using (public.fl_is_member(project_id));
create policy "Members insert activity logs" on public.activity_logs
  for insert to authenticated with check (public.fl_is_member(project_id));

-- Storage Buckets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('fieldly-media', 'fieldly-media', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('fieldly-photos', 'fieldly-photos', false, 10485760, array['image/jpeg']),
  ('fieldly-interviews', 'fieldly-interviews', false, 5242880, array['audio/wav', 'audio/webm'])
on conflict (id) do nothing;

-- Storage Authorization Helpers
create or replace function public.fl_storage_photo_allowed(object_path text, writing boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.submission_attachments a
    join public.submissions s on s.id = a.submission_id
    where a.storage_path = object_path
      and a.kind = 'photo'
      and public.fl_is_member(s.project_id)
      and (
        case when writing then s.collector_id = auth.uid() and not s.complete
        else s.collector_id = auth.uid() or (s.complete and public.fl_user_role(s.project_id) in ('owner', 'admin', 'manager', 'viewer'))
        end
      )
  );
$$;

create or replace function public.fl_storage_interview_allowed(object_path text, writing boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.submission_attachments a
    join public.submissions s on s.id = a.submission_id
    where a.storage_path = object_path
      and a.kind = 'interview_audio'
      and public.fl_is_member(s.project_id)
      and (
        case when writing then s.collector_id = auth.uid() and not s.complete
        else s.collector_id = auth.uid() or (s.complete and public.fl_is_admin(s.project_id))
        end
      )
  );
$$;

create policy "Fieldly media own avatar and covers" on storage.objects
  for all to authenticated
  using (bucket_id = 'fieldly-media' and (split_part(name, '/', 1) = 'account' and split_part(name, '/', 2) = auth.uid()::text))
  with check (bucket_id = 'fieldly-media' and (split_part(name, '/', 1) = 'account' and split_part(name, '/', 2) = auth.uid()::text));

create policy "Fieldly photos read" on storage.objects
  for select to authenticated
  using (bucket_id = 'fieldly-photos' and public.fl_storage_photo_allowed(name, false));
create policy "Fieldly photos upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fieldly-photos' and public.fl_storage_photo_allowed(name, true));

create policy "Fieldly interview audio read" on storage.objects
  for select to authenticated
  using (bucket_id = 'fieldly-interviews' and public.fl_storage_interview_allowed(name, false));
create policy "Fieldly interview audio upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fieldly-interviews' and public.fl_storage_interview_allowed(name, true));

-- RPC: Publish immutable survey version & generate invite code if absent
create or replace function public.fl_publish_survey(p_survey_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.surveys%rowtype;
  next_ver integer;
  ver_id uuid;
  actor text;
begin
  select * into s from public.surveys where id = p_survey_id and trashed_at is null for update;
  if not found or not public.fl_can_edit_surveys(s.project_id) then
    raise exception 'Permission denied or survey unavailable' using errcode = '42501';
  end if;
  if jsonb_typeof(s.draft_questions) is distinct from 'array' or jsonb_array_length(s.draft_questions) = 0 then
    raise exception 'Add at least one question before publishing';
  end if;

  select coalesce(max(version_number), 0) + 1 into next_ver
  from public.survey_versions where survey_id = p_survey_id;

  insert into public.survey_versions (project_id, survey_id, version_number, questions, manual_pin, created_by)
  values (s.project_id, s.id, next_ver, s.draft_questions, s.manual_pin, auth.uid())
  returning id into ver_id;

  update public.surveys
  set status = 'published', published_version_id = ver_id, updated_at = now()
  where id = s.id;

  update public.projects
  set invite_code = coalesce(invite_code, upper(replace(gen_random_uuid()::text, '-', ''))),
      status = case when status = 'planning' then 'collecting' else status end,
      updated_at = now()
  where id = s.project_id;

  select display_name into actor from public.profiles where id = auth.uid();
  insert into public.activity_logs (project_id, actor_id, actor_name, action, detail, kind)
  values (s.project_id, auth.uid(), coalesce(actor, 'Organizer'), 'published survey v' || next_ver, s.title, 'survey');

  return jsonb_build_object('version_id', ver_id, 'version_number', next_ver);
end;
$$;

-- RPC: Rate-limited Invite Code Join
create or replace function public.fl_join_project(p_code text, p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  who uuid := auth.uid();
  normalized text;
  proj public.projects%rowtype;
  clean_label text;
  current_hits integer;
begin
  if who is null then
    raise exception 'Authentication session required' using errcode = '42501';
  end if;

  -- Rate limit: 15 attempts per 15 min per user
  insert into public.join_attempts (actor_key, window_start, hits)
  values ('user:' || who::text, now(), 1)
  on conflict (actor_key) do update set
    hits = case when public.join_attempts.window_start <= now() - interval '15 minutes' then 1 else public.join_attempts.hits + 1 end,
    window_start = case when public.join_attempts.window_start <= now() - interval '15 minutes' then now() else public.join_attempts.window_start end
  returning hits into current_hits;

  if current_hits > 15 then
    return jsonb_build_object('error', 'Too many join attempts. Please wait 15 minutes and try again.');
  end if;

  normalized := upper(regexp_replace(left(coalesce(p_code, ''), 128), '[[:space:]-]', '', 'g'));
  select * into proj from public.projects where invite_code = normalized and trashed_at is null;
  if not found then
    return jsonb_build_object('error', 'This invitation code is invalid or has been rotated.');
  end if;

  if exists (select 1 from public.project_members where project_id = proj.id and user_id = who and revoked) then
    return jsonb_build_object('error', 'Your membership was revoked. Ask the project administrator for access.');
  end if;

  clean_label := coalesce(nullif(trim(left(p_display_name, 60)), ''), 'Collector ' || upper(left(who::text, 8)));

  insert into public.project_members (project_id, user_id, role, display_name)
  values (proj.id, who, 'collector', clean_label)
  on conflict (project_id, user_id) do update
  set display_name = excluded.display_name, updated_at = now();

  insert into public.activity_logs (project_id, actor_id, actor_name, action, detail, kind)
  values (proj.id, who, clean_label, 'joined the project', 'via group invite code', 'team');

  return jsonb_build_object('project_id', proj.id, 'title', proj.title);
end;
$$;

-- RPC: Idempotent Submission Staging + Attachment Reservation
create or replace function public.fl_stage_submission(
  p_submission_id uuid,
  p_project_id uuid,
  p_survey_id uuid,
  p_version_id uuid,
  p_captured_at timestamptz,
  p_answers jsonb,
  p_photo_ids uuid[] default '{}',
  p_clips jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  who uuid := auth.uid();
  ver public.survey_versions%rowtype;
  existing public.submissions%rowtype;
  collector_label text;
  first_gps jsonb;
  first_geom jsonb;
  photo_id uuid;
  clip_entry record;
begin
  if public.fl_user_role(p_project_id) not in ('owner', 'admin', 'manager', 'collector') then
    raise exception 'Project collection access denied' using errcode = '42501';
  end if;

  select * into ver from public.survey_versions where id = p_version_id and project_id = p_project_id and survey_id = p_survey_id;
  if not found then
    raise exception 'Published survey version not found';
  end if;

  -- Consent declined guard
  if ver.questions->0->>'type' = 'consent' and p_answers->(ver.questions->0->>'id') = 'false'::jsonb then
    if p_answers <> jsonb_build_object(ver.questions->0->>'id', false) then
      raise exception 'Declined interviews may only contain the consent decision';
    end if;
  end if;

  select coalesce(pm.display_name, pr.display_name, 'Collector')
  into collector_label
  from public.profiles pr
  left join public.project_members pm on pm.project_id = p_project_id and pm.user_id = who
  where pr.id = who;

  -- Extract first GPS & geometry for spatial indexing
  select p_answers->(q->>'id') into first_gps
  from jsonb_array_elements(ver.questions) q
  where q->>'type' = 'gps' and jsonb_typeof(p_answers->(q->>'id')) = 'object'
  limit 1;

  select p_answers->(q->>'id') into first_geom
  from jsonb_array_elements(ver.questions) q
  where q->>'type' = 'geometry' and jsonb_typeof(p_answers->(q->>'id')) = 'object'
  limit 1;

  insert into public.submissions (
    id, project_id, survey_id, version_id, collector_id, collector_name,
    captured_at, answers, location_lat, location_lon, location_accuracy_m, location_method,
    geometry, complete
  )
  values (
    p_submission_id, p_project_id, p_survey_id, p_version_id, who, coalesce(collector_label, 'Collector'),
    p_captured_at, p_answers,
    (first_gps->>'lat')::double precision,
    (first_gps->>'lon')::double precision,
    (first_gps->>'accuracy_m')::double precision,
    first_gps->>'method',
    first_geom,
    false
  )
  on conflict (id) do nothing;

  select * into existing from public.submissions where id = p_submission_id for update;
  if existing.collector_id <> who or existing.project_id <> p_project_id then
    raise exception 'Submission identifier already belongs to another record' using errcode = '42501';
  end if;

  -- Reserve photo attachment paths
  foreach photo_id in array coalesce(p_photo_ids, '{}') loop
    insert into public.submission_attachments (
      id, submission_id, project_id, collector_id, question_id, kind, storage_bucket, storage_path, mime_type
    )
    values (
      photo_id, p_submission_id, p_project_id, who, photo_id::text, 'photo',
      'fieldly-photos',
      p_project_id::text || '/' || who::text || '/' || p_submission_id::text || '/' || photo_id::text || '.jpg',
      'image/jpeg'
    )
    on conflict (id) do nothing;
  end loop;

  -- Reserve private interview audio clip paths
  for clip_entry in select * from jsonb_each_text(coalesce(p_clips, '{}'::jsonb)) loop
    insert into public.submission_attachments (
      id, submission_id, project_id, collector_id, question_id, kind, storage_bucket, storage_path, mime_type
    )
    values (
      clip_entry.value::uuid, p_submission_id, p_project_id, who, clip_entry.key, 'interview_audio',
      'fieldly-interviews',
      p_project_id::text || '/' || who::text || '/' || p_submission_id::text || '/' || clip_entry.value || '.wav',
      'audio/wav'
    )
    on conflict (id) do nothing;
  end loop;
end;
$$;

-- RPC: Complete staged submission once all reserved attachments exist
create or replace function public.fl_finish_submission(p_submission_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec public.submissions%rowtype;
  survey_title text;
begin
  select * into rec from public.submissions where id = p_submission_id and collector_id = auth.uid() for update;
  if not found or not public.fl_is_member(rec.project_id) then
    raise exception 'Submission not found or access revoked' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.submission_attachments a
    where a.submission_id = p_submission_id
      and not exists (
        select 1 from storage.objects o
        where o.bucket_id = a.storage_bucket and o.name = a.storage_path
      )
  ) then
    return false;
  end if;

  if not rec.complete then
    update public.submissions set complete = true, updated_at = now() where id = p_submission_id;
    select title into survey_title from public.surveys where id = rec.survey_id;
    insert into public.activity_logs (project_id, actor_id, actor_name, action, detail, kind)
    values (rec.project_id, rec.collector_id, rec.collector_name, 'submitted a response', coalesce(survey_title, 'Survey'), 'submission');
  end if;
  return true;
end;
$$;

-- RPC: Privacy-enforced Authorized Records Query (hides interview GPS server-side)
create or replace function public.fl_get_project_records(p_project_id uuid)
returns setof jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  role_name text := public.fl_user_role(p_project_id);
begin
  if role_name is null then
    raise exception 'Project access denied' using errcode = '42501';
  end if;

  return query
  select jsonb_build_object(
    'id', s.id,
    'project_id', s.project_id,
    'project_title', p.title,
    'survey_id', s.survey_id,
    'survey_title', sv.title,
    'version_id', s.version_id,
    'version_number', v.version_number,
    'collector_id', s.collector_id,
    'collector_name', s.collector_name,
    'captured_at', s.captured_at,
    'review_status', s.review_status,
    'review_notes', s.review_notes,
    'location_hidden', (p.hide_interview_locations and v.questions->0->>'type' = 'consent'),
    'questions', v.questions,
    'answers', case
      when p.hide_interview_locations and v.questions->0->>'type' = 'consent' then
        s.answers - array(select q->>'id' from jsonb_array_elements(v.questions) q where q->>'type' in ('gps', 'geometry'))
      else s.answers
    end,
    'clips', case
      when role_name in ('owner', 'admin') or s.collector_id = auth.uid() then
        coalesce((select jsonb_object_agg(a.question_id, a.id::text) from public.submission_attachments a where a.submission_id = s.id and a.kind = 'interview_audio'), '{}'::jsonb)
      else '{}'::jsonb
    end,
    'photos', coalesce((select jsonb_object_agg(a.id::text, a.storage_path) from public.submission_attachments a where a.submission_id = s.id and a.kind = 'photo'), '{}'::jsonb)
  )
  from public.submissions s
  join public.projects p on p.id = s.project_id
  join public.surveys sv on sv.id = s.survey_id
  join public.survey_versions v on v.id = s.version_id
  where s.project_id = p_project_id
    and sv.trashed_at is null
    and s.complete = true
    and (role_name in ('owner', 'admin', 'manager', 'viewer') or s.collector_id = auth.uid())
  order by s.captured_at desc;
end;
$$;

-- RPC: Live Deletion Impact Counts (Danger Zone)
create or replace function public.fl_deletion_impact(p_project_id uuid, p_survey_id uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  item_title text;
begin
  if not public.fl_is_admin(p_project_id) and not exists (
    select 1 from public.projects where id = p_project_id and owner_id = auth.uid()
  ) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_survey_id is null then
    select title into item_title from public.projects where id = p_project_id;
  else
    select title into item_title from public.surveys where id = p_survey_id and project_id = p_project_id;
  end if;

  if item_title is null then
    raise exception 'Target item not found';
  end if;

  return jsonb_build_object(
    'title', item_title,
    'surveys', (select count(*) from public.surveys where project_id = p_project_id and (p_survey_id is null or id = p_survey_id)),
    'submissions', (select count(*) from public.submissions where project_id = p_project_id and complete and (p_survey_id is null or survey_id = p_survey_id)),
    'sessions', (select count(*) from public.traffic_sessions where project_id = p_project_id and (p_survey_id is null or survey_id = p_survey_id)),
    'photos', (
      select count(*) from public.submission_attachments a
      join public.submissions s on s.id = a.submission_id
      where a.project_id = p_project_id and a.kind = 'photo' and (p_survey_id is null or s.survey_id = p_survey_id)
    ),
    'audio_clips', (
      select count(*) from public.submission_attachments a
      join public.submissions s on s.id = a.submission_id
      where a.project_id = p_project_id and a.kind = 'interview_audio' and (p_survey_id is null or s.survey_id = p_survey_id)
    )
  );
end;
$$;

-- RPC: Permanent Deletion with Exact Name Verification (returns storage paths for server cleanup)
create or replace function public.fl_delete_permanently(
  p_project_id uuid,
  p_confirmation_name text,
  p_survey_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  expected_title text;
  storage_items jsonb;
begin
  if not public.fl_is_admin(p_project_id) and not exists (
    select 1 from public.projects where id = p_project_id and owner_id = auth.uid()
  ) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_survey_id is null then
    select title into expected_title from public.projects where id = p_project_id for update;
  else
    select title into expected_title from public.surveys where id = p_survey_id and project_id = p_project_id for update;
  end if;

  if expected_title is null then
    raise exception 'Item no longer exists';
  end if;

  if expected_title is distinct from p_confirmation_name then
    raise exception 'Confirmation name does not match exactly';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('bucket', a.storage_bucket, 'path', a.storage_path)), '[]'::jsonb)
  into storage_items
  from public.submission_attachments a
  join public.submissions s on s.id = a.submission_id
  where a.project_id = p_project_id and (p_survey_id is null or s.survey_id = p_survey_id);

  if p_survey_id is null then
    delete from public.projects where id = p_project_id;
  else
    delete from public.surveys where id = p_survey_id and project_id = p_project_id;
  end if;

  return jsonb_build_object('deleted', true, 'storage_cleanup', storage_items);
end;
$$;

-- RPCs: Live Team Location Sharing (90s TTL)
create or replace function public.fl_share_location(
  p_project_id uuid,
  p_session_id uuid,
  p_lat double precision,
  p_lon double precision,
  p_accuracy_m double precision
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.fl_is_member(p_project_id) then
    raise exception 'Project access denied' using errcode = '42501';
  end if;
  delete from public.live_locations where updated_at <= clock_timestamp() - interval '90 seconds';
  insert into public.live_locations (project_id, user_id, session_id, lat, lon, accuracy_m, updated_at)
  values (p_project_id, auth.uid(), p_session_id, p_lat, p_lon, p_accuracy_m, clock_timestamp())
  on conflict (project_id, user_id) do update set
    session_id = excluded.session_id,
    lat = excluded.lat,
    lon = excluded.lon,
    accuracy_m = excluded.accuracy_m,
    updated_at = excluded.updated_at;
end;
$$;

create or replace function public.fl_stop_location(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.live_locations where project_id = p_project_id and user_id = auth.uid();
end;
$$;

create or replace function public.fl_team_locations(p_project_id uuid)
returns setof jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.fl_is_member(p_project_id) then
    raise exception 'Project access denied' using errcode = '42501';
  end if;
  return query
  select jsonb_build_object(
    'user_id', l.user_id,
    'lat', l.lat,
    'lon', l.lon,
    'accuracy_m', l.accuracy_m,
    'updated_at', l.updated_at,
    'name', coalesce(pm.display_name, pr.display_name, 'Team Member'),
    'avatar_path', coalesce(pm.avatar_path, pr.avatar_path)
  )
  from public.live_locations l
  left join public.project_members pm on pm.project_id = l.project_id and pm.user_id = l.user_id and not pm.revoked
  left join public.profiles pr on pr.id = l.user_id
  where l.project_id = p_project_id
    and l.updated_at > now() - interval '90 seconds';
end;
$$;

-- Grants for authenticated callers
grant execute on function public.fl_publish_survey(uuid) to authenticated;
grant execute on function public.fl_join_project(text, text) to authenticated;
grant execute on function public.fl_stage_submission(uuid, uuid, uuid, uuid, timestamptz, jsonb, uuid[], jsonb) to authenticated;
grant execute on function public.fl_finish_submission(uuid) to authenticated;
grant execute on function public.fl_get_project_records(uuid) to authenticated;
grant execute on function public.fl_deletion_impact(uuid, uuid) to authenticated;
grant execute on function public.fl_delete_permanently(uuid, text, uuid) to authenticated;
grant execute on function public.fl_share_location(uuid, uuid, double precision, double precision, double precision) to authenticated;
grant execute on function public.fl_stop_location(uuid) to authenticated;
grant execute on function public.fl_team_locations(uuid) to authenticated;
