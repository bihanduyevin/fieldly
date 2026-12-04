-- Fieldly Forward Migration: Populate initial HTTPS avatar from OAuth metadata
-- Preserves existing profiles and custom uploaded avatars (ON CONFLICT DO NOTHING).

create or replace function public.fl_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  initial_avatar text;
begin
  initial_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data->>'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data->>'picture'), '')
  );
  if initial_avatar is not null and initial_avatar !~ '^https://' then
    initial_avatar := null;
  end if;

  insert into public.profiles (id, email, display_name, avatar_path)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Fieldly User'
    ),
    initial_avatar
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
