-- Fieldly Independent Database Schema (Migration 0001)
-- Independent from any prior Fieldly/GeoCrew database or deployment.

create extension if not exists pgcrypto;

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  display_name text not null default 'Fieldly User' check (char_length(trim(display_name)) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 240),
  avatar_path text,
  appearance text not null default 'light' check (appearance in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  category text not null default 'general' check (category in ('mobility', 'spaces', 'coastal', 'buildings', 'environment', 'general')),
  status text not null default 'planning' check (status in ('planning', 'collecting', 'in_progress', 'completed', 'archived')),
  target_submissions integer not null default 100 check (target_submissions between 1 and 1000000),
  cover_path text,
  hide_interview_locations boolean not null default true,
  offline_bounds jsonb,
  invite_code text unique,
  trashed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_projects_owner on public.projects(owner_id);
create index if not exists idx_projects_invite on public.projects(invite_code) where invite_code is not null;

-- 3. Project Members & Role-Based Access Control
create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'collector' check (role in ('owner', 'admin', 'manager', 'collector', 'viewer')),
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 240),
  avatar_path text,
  revoked boolean not null default false,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index if not exists idx_project_members_user on public.project_members(user_id) where not revoked;

-- 4. Invite Join Rate-Limit Tracking
create table if not exists public.join_attempts (
  actor_key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 1
);

-- 5. Surveys
create table if not exists public.surveys (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  access_mode text not null default 'team' check (access_mode in ('team', 'invite', 'public')),
  manual_pin boolean not null default false,
  draft_questions jsonb not null default '[]'::jsonb,
  published_version_id uuid,
  trashed_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, id)
);
create index if not exists idx_surveys_project on public.surveys(project_id) where trashed_at is null;

-- 6. Immutable Published Survey Versions
create table if not exists public.survey_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  survey_id uuid not null references public.surveys(id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  questions jsonb not null,
  manual_pin boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (survey_id, version_number),
  unique (project_id, id)
);
create index if not exists idx_survey_versions_survey on public.survey_versions(survey_id, version_number desc);

alter table public.surveys
  drop constraint if exists fk_surveys_published_version;
alter table public.surveys
  add constraint fk_surveys_published_version
  foreign key (published_version_id) references public.survey_versions(id) on delete set null;

-- 7. Submissions (Field Collection & Interviews)
create table if not exists public.submissions (
  id uuid primary key, -- Client-generated stable UUID for offline idempotency
  project_id uuid not null references public.projects(id) on delete cascade,
  survey_id uuid not null references public.surveys(id) on delete cascade,
  version_id uuid not null,
  collector_id uuid not null references auth.users(id) on delete restrict,
  collector_name text not null default 'Collector',
  captured_at timestamptz not null,
  answers jsonb not null default '{}'::jsonb,
  location_lat double precision check (location_lat is null or location_lat between -90 and 90),
  location_lon double precision check (location_lon is null or location_lon between -180 and 180),
  location_accuracy_m double precision check (location_accuracy_m is null or location_accuracy_m >= 0),
  location_method text check (location_method is null or location_method in ('gps', 'manual_pin')),
  geometry jsonb,
  review_status text not null default 'submitted' check (review_status in ('submitted', 'verified', 'flagged', 'needs_review')),
  review_notes text not null default '',
  complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (project_id, version_id) references public.survey_versions(project_id, id) on delete cascade
);
create index if not exists idx_submissions_project_complete on public.submissions(project_id, captured_at desc) where complete;
create index if not exists idx_submissions_survey on public.submissions(survey_id) where complete;
create index if not exists idx_submissions_collector on public.submissions(project_id, collector_id);

-- 8. Submission Attachments (Photos & Private Interview Audio Clips)
create table if not exists public.submission_attachments (
  id uuid primary key,
  submission_id uuid not null references public.submissions(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  collector_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  kind text not null check (kind in ('photo', 'interview_audio')),
  storage_bucket text not null check (storage_bucket in ('fieldly-photos', 'fieldly-interviews')),
  storage_path text not null unique,
  mime_type text not null,
  size_bytes integer,
  created_at timestamptz not null default now(),
  unique (submission_id, question_id, kind)
);
create index if not exists idx_attachments_submission on public.submission_attachments(submission_id);

-- 9. Shared Traffic Count Sessions & Team Assignments
create table if not exists public.traffic_sessions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  survey_id uuid not null references public.surveys(id) on delete cascade,
  version_id uuid not null references public.survey_versions(id) on delete cascade,
  site text not null check (char_length(trim(site)) between 1 and 120),
  gps jsonb,
  categories jsonb not null,
  directions jsonb not null,
  seconds integer not null check (seconds between 60 and 10800),
  comparison boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  starts_at timestamptz,
  ends_at timestamptz
);
create index if not exists idx_traffic_sessions_project on public.traffic_sessions(project_id, created_at desc);

create table if not exists public.traffic_teams (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.traffic_sessions(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  direction text,
  comparison boolean not null default false,
  actor_id uuid references auth.users(id) on delete set null,
  device_id uuid,
  joined_at timestamptz,
  ready boolean not null default false,
  last_seen timestamptz,
  revision integer not null default 0,
  report jsonb,
  reported_at timestamptz,
  unique (session_id, actor_id)
);
create index if not exists idx_traffic_teams_session on public.traffic_teams(session_id);

-- 10. Ephemeral Live Team Map Locations (90s TTL, never exported)
create table if not exists public.live_locations (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null,
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  accuracy_m double precision not null check (accuracy_m between 0 and 100000),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (project_id, user_id)
);
create index if not exists idx_live_locations_expiry on public.live_locations(updated_at);

-- 11. Workspace & Project Activity Feed
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null default 'Team member',
  action text not null,
  detail text not null default '',
  kind text not null default 'project' check (kind in ('survey', 'submission', 'map', 'team', 'project')),
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_project on public.activity_logs(project_id, created_at desc);

-- Auto-create profile row on new user registration
create or replace function public.fl_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Fieldly User'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.fl_handle_new_user();

-- Auto-add project owner into project_members as 'owner'
create or replace function public.fl_add_owner_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_name text;
begin
  select display_name into owner_name from public.profiles where id = new.owner_id;
  insert into public.project_members (project_id, user_id, role, display_name)
  values (new.id, new.owner_id, 'owner', coalesce(owner_name, 'Project Owner'))
  on conflict (project_id, user_id) do update set role = 'owner', revoked = false;
  return new;
end;
$$;

drop trigger if exists on_project_created_add_owner on public.projects;
create trigger on_project_created_add_owner
  after insert on public.projects
  for each row execute function public.fl_add_owner_member();
